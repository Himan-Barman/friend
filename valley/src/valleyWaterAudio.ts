import { IMPACTS } from './valleyAquaticMap'
import { HEART_OUTLINE, LAKE_OUTLINE, onLake, WATER_LEVEL } from './valleyMap'
import { randomSource } from './voxelModels'

interface Position { x: number; y: number; z: number }
type WaterSound = 'shore' | 'falls'

const SHORE_SEGMENTS = [LAKE_OUTLINE, HEART_OUTLINE].flatMap((outline) => outline.map((point, index) => {
  const end = outline[(index + 1) % outline.length]
  const dx = end.x - point.x, dz = end.z - point.z
  return { ...point, dx, dz, lengthSquared: dx * dx + dz * dz }
}).filter(({ lengthSquared }) => lengthSquared > 0))

function smoothStep(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

function nearestWater(listener: Position, shore: Position) {
  if (onLake(listener.x, listener.z)) {
    shore.x = listener.x
    shore.z = listener.z
    return
  }
  let best = Infinity
  for (const { x, z, dx, dz, lengthSquared } of SHORE_SEGMENTS) {
    const t = Math.max(0, Math.min(1, ((listener.x - x) * dx + (listener.z - z) * dz) / lengthSquared))
    const px = x + dx * t, pz = z + dz * t
    const distance = (listener.x - px) ** 2 + (listener.z - pz) ** 2
    if (distance >= best) continue
    best = distance
    shore.x = px
    shore.z = pz
  }
}

// Filter noise into separate body, turbulence and spray bands. Crossfade the loop seam.
function makeWaterLoop(context: AudioContext, kind: WaterSound) {
  const rate = Math.min(24000, context.sampleRate)
  const length = Math.round(rate * (kind === 'shore' ? 19.6 : 13.7))
  const fade = Math.round(rate * .72)
  const samples = new Float32Array(length + fade)
  const random = randomSource(kind === 'shore' ? 7087 : 91239)
  const coefficient = (frequency: number) => 1 - Math.exp(-2 * Math.PI * frequency / rate)
  const bottom = coefficient(92), lower = coefficient(510), upper = coefficient(2450), spray = coefficient(6400)
  let bass = 0, mid = 0, flow = 0, air = 0
  let lapStart = -.85, lapLength = 1, lapAmount = .5
  let bubbleStart = -.3, bubbleLength = .1, bubblePitch = 355, bubbleAmount = .27
  for (let i = 0; i < samples.length; i += 1) {
    const t = i / rate
    const noise = random() * 2 - 1
    bass += (noise - bass) * bottom
    mid += (noise - mid) * lower
    flow += (noise - flow) * upper
    air += (noise - air) * spray
    if (kind === 'falls') {
      const surge = .81 + .105 * Math.sin(t * 2.15) + .052 * Math.sin(t * 7.49 + bass * .7)
      samples[i] = (bass * 1.35 + (mid - bass) * .70 + (flow - mid) * .57 + (air - flow) * .20) * surge
      continue
    }

    if (t > lapStart + lapLength) {
      lapStart = t
      lapLength = .77 + random() * 1.32
      lapAmount = .39 + random() * .54
    }
    if (t > bubbleStart + bubbleLength) {
      bubbleStart = t + .045 + random() * .20
      bubbleLength = .042 + random() * .085
      bubblePitch = 290 + random() * 630
      bubbleAmount = .055 + random() * .16
    }
    const swell = Math.max(0, Math.sin(Math.PI * (t - lapStart) / lapLength)) ** 1.75 * lapAmount
    const bubbleAge = (t - bubbleStart) / bubbleLength
    const bubble = bubbleAge >= 0 && bubbleAge < 1
      ? Math.sin(2 * Math.PI * (t - bubbleStart) * (bubblePitch + 112 * bubbleAge)) * Math.sin(Math.PI * bubbleAge) ** 2 * bubbleAmount * (.20 + swell)
      : 0
    samples[i] = (bass * .28 + (mid - bass) * .50 + (flow - mid) * .45 + (air - flow) * .22) * (.27 + swell * 1.27) + bubble
  }

  const buffer = context.createBuffer(1, length, rate)
  const pcm = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) {
    const blend = smoothStep(0, fade, i)
    pcm[i] = i < fade ? samples[i + length] * (1 - blend) + samples[i] * blend : samples[i]
  }
  return buffer
}

function ambienceVoice(context: AudioContext, target: AudioNode, buffer: AudioBuffer, offset: number, speed = 1) {
  const source = context.createBufferSource()
  const tone = context.createBiquadFilter()
  const gain = context.createGain()
  const stereo = context.createStereoPanner()
  source.buffer = buffer
  source.loop = true
  source.playbackRate.value = speed
  tone.type = 'lowpass'
  tone.Q.value = .34
  gain.gain.value = 0
  source.connect(tone).connect(gain).connect(stereo).connect(target)
  source.start(0, offset)
  return { gain: gain.gain, cutoff: tone.frequency, pan: stereo.pan }
}

type AmbienceVoice = ReturnType<typeof ambienceVoice>

export function createWaterAudio() {
  let context: AudioContext | null = null
  let master: GainNode | null = null
  let shoreVoice: AmbienceVoice | null = null
  let fallsVoices: AmbienceVoice[] = []
  let level = .72
  let active = !document.hidden
  let disposed = false
  let lastMix = -Infinity
  const shore = { x: 0, y: WATER_LEVEL, z: 0 }

  function setVolume(volume: number) {
    level = Math.max(0, Math.min(1, volume))
    if (master && context) master.gain.setTargetAtTime(level ** 1.4, context.currentTime, .12)
  }

  function resume() {
    if (context?.state === 'suspended' || context?.state === 'interrupted') void context.resume().catch(() => undefined)
  }

  return {
    unlock() {
      if (disposed || !active || typeof AudioContext === 'undefined') return null
      if (context) { resume(); return context }
      try {
        const audio = new AudioContext()
        context = audio
        resume()
        const output = audio.createGain()
        master = output
        output.gain.value = level ** 1.4
        output.connect(audio.destination)
        const shoreLoop = makeWaterLoop(audio, 'shore'), fallsLoop = makeWaterLoop(audio, 'falls')
        shoreVoice = ambienceVoice(audio, output, shoreLoop, 0)
        fallsVoices = IMPACTS.map((_, index) => ambienceVoice(audio, output, fallsLoop, index * 3.76, 1 + index * .095))
        return audio
      } catch {
        void context?.close().catch(() => undefined)
        context = master = shoreVoice = null
        fallsVoices = []
        return null
      }
    },
    setVolume,
    setActive(enabled: boolean) {
      if (disposed) return
      active = enabled
      if (enabled) resume()
      else if (context?.state === 'running') void context.suspend().catch(() => undefined)
    },
    update(listener: Position, rightX: number, rightZ: number) {
      if (!context || context.state !== 'running' || !active || level === 0 || !shoreVoice) return
      const time = context.currentTime
      if (time - lastMix < .055) return
      lastMix = time
      nearestWater(listener, shore)

      function mix(voice: AmbienceVoice, x: number, y: number, z: number, intensity: number, range: number, kind: WaterSound) {
        const dx = x - listener.x, dz = z - listener.z
        const distance = Math.hypot(dx, (y - listener.y) * .84, dz)
        const falls = kind === 'falls'
        const attenuation = (1 - smoothStep(range * .64, range, distance)) / (1 + (distance / (falls ? 24 : 7.3)) ** 1.75)
        const facing = (dx * rightX + dz * rightZ) / Math.max(3.8, Math.hypot(dx, dz))
        voice.gain.setTargetAtTime(intensity * attenuation, time, .16)
        voice.pan.setTargetAtTime(Math.max(-.88, Math.min(.88, facing * (falls ? .83 : .48))), time, .19)
        const cutoff = falls ? 1000 + 6300 / (1 + distance * .078) : 1250 + 4700 / (1 + distance * .17)
        voice.cutoff.setTargetAtTime(cutoff, time, .21)
      }
      mix(shoreVoice, shore.x, shore.y, shore.z, .40, 32, 'shore')
      IMPACTS.forEach(({ x, z, volume }, index) => {
        mix(fallsVoices[index], x, WATER_LEVEL + 1.15, z, .63 * volume ** 1.24, 108, 'falls')
      })
    },
    dispose() {
      const audio = context
      disposed = true
      active = false
      context = master = shoreVoice = null
      fallsVoices = []
      void audio?.close().catch(() => undefined)
    },
  }
}
