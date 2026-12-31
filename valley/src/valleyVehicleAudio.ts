export type VehicleKind = 'motorbike' | 'car' | 'bus' | 'truck'

interface MovingSound {
  x: number
  y: number
  z: number
  vx: number
  vz: number
}

export interface TrafficSound extends MovingSound {
  kind: VehicleKind
  speed: number
  load: number
}

export interface BikeSound extends MovingSound {
  speed: number
  load: number
  braking: number
  steering: number
  boosting: boolean
}

const ENGINES = {
  motorbike: { idle: 1120, cruise: 7500, pulses: 1, roughness: .37, volume: .18, range: 44 },
  car: { idle: 770, cruise: 3650, pulses: 2, roughness: .19, volume: .19, range: 49 },
  bus: { idle: 590, cruise: 1950, pulses: 3, roughness: .48, volume: .22, range: 55 },
  truck: { idle: 620, cruise: 2150, pulses: 3, roughness: .54, volume: .25, range: 55 },
}
const BASE_PULSES = 40
const AIR_SPEED = 343
const GEARS = [
  { shiftAt: 7.5, ratio: 32 },
  { shiftAt: 13.5, ratio: 22 },
  { shiftAt: 21, ratio: 15 },
  { shiftAt: Infinity, ratio: 11 },
]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function bikeEngineRpm(speed: number, load: number, boosting: boolean) {
  const pace = Math.abs(speed)
  const gear = GEARS.find(({ shiftAt }) => pace < shiftAt) ?? GEARS[GEARS.length - 1]
  const wheelRpm = pace / (2 * Math.PI * .41) * 60
  const drivenRpm = wheelRpm * (speed < 0 ? 24 : gear.ratio)
  return clamp(Math.max(ENGINES.motorbike.idle + load * 640, drivenRpm + load * 550) + (boosting ? 520 : 0), 1050, 9650)
}

export function trafficSoundMix(source: TrafficSound, listener: MovingSound, rightX: number, rightZ: number) {
  const profile = ENGINES[source.kind]
  const dx = source.x - listener.x, dz = source.z - listener.z
  const distance = Math.hypot(dx, (source.y - listener.y) * .8, dz)
  const horizontal = Math.max(1, Math.hypot(dx, dz))
  const sourceVelocity = (source.vx * dx + source.vz * dz) / horizontal
  const listenerVelocity = (listener.vx * dx + listener.vz * dz) / horizontal
  const doppler = clamp((AIR_SPEED + listenerVelocity) / (AIR_SPEED + sourceVelocity), .8, 1.24)
  const fade = clamp((profile.range - distance) / (profile.range * .45), 0, 1)
  return {
    volume: profile.volume * fade * fade / (1 + (distance / 10) ** 1.65),
    pan: clamp((dx * rightX + dz * rightZ) / Math.max(horizontal, 5), -.92, .92),
    rate: (profile.idle + (profile.cruise - profile.idle) * clamp(source.speed / 15, 0, 1) + source.load * 120) * profile.pulses / (60 * BASE_PULSES) * doppler,
    cutoff: 300 + (1650 + source.load * 900) / (1 + distance * .085),
  }
}

function engineLoop(context: AudioContext, kind: VehicleKind) {
  const rate = Math.min(context.sampleRate, 24000)
  const buffer = context.createBuffer(1, rate, rate)
  const data = buffer.getChannelData(0)
  const { roughness } = ENGINES[kind]
  for (let i = 0; i < data.length; i += 1) {
    const angle = i / rate * Math.PI * 2 * BASE_PULSES
    const uneven = (1 - roughness * .26) + roughness * .26 * Math.cos(angle / 2)
    let pulse = 0
    for (let harmonic = 1; harmonic <= 13; harmonic += 1) {
      pulse += Math.sin(angle * harmonic + harmonic * .08) / harmonic ** (1.15 - roughness * .30)
    }
    data[i] = (pulse * uneven * .60 + Math.sin(angle / 2 - .35) * roughness) * .62
  }
  return buffer
}

function noiseLoop(context: AudioContext) {
  const rate = Math.min(context.sampleRate, 24000)
  const buffer = context.createBuffer(1, rate * 2, rate)
  const data = buffer.getChannelData(0)
  let seed = 1481
  for (let index = 0; index < data.length; index += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[index] = (seed / 0x100000000 * 2 - 1) * .7
  }
  return buffer
}

function loopVoice(context: AudioContext, output: AudioNode, buffer: AudioBuffer, type: BiquadFilterType, panned = false) {
  const source = context.createBufferSource()
  const tone = context.createBiquadFilter()
  const gain = context.createGain()
  const panner = panned ? context.createStereoPanner() : null
  source.buffer = buffer
  source.loop = true
  tone.type = type
  tone.Q.value = .58
  gain.gain.value = 0
  source.connect(tone).connect(gain)
  if (panner) gain.connect(panner).connect(output)
  else gain.connect(output)
  source.start()
  return { source, tone, gain, panner }
}

type Voice = ReturnType<typeof loopVoice>

export function createVehicleAudio() {
  let context: AudioContext | null = null
  let master: GainNode | null = null
  let level = .58
  let lastMix = -Infinity
  let bike: Voice | null = null
  let road: Voice | null = null
  let scrub: Voice | null = null
  let intake: Voice | null = null
  const buffers = new Map<VehicleKind, AudioBuffer>()
  const traffic = new Map<TrafficSound, { voice: Voice; lastHeard: number }>()

  function getEngine(audio: AudioContext, kind: VehicleKind) {
    const existing = buffers.get(kind)
    if (existing) return existing
    const buffer = engineLoop(audio, kind)
    buffers.set(kind, buffer)
    return buffer
  }

  function muteVoices() {
    if (!context) return
    const now = context.currentTime
    for (const voice of [bike, road, scrub, intake]) voice?.gain.gain.setTargetAtTime(0, now, .05)
    for (const { voice } of traffic.values()) voice.gain.gain.setTargetAtTime(0, now, .06)
    lastMix = -Infinity
  }

  return {
    connect(audio: AudioContext) {
      if (context === audio) return
      context = audio
      master = audio.createGain()
      master.gain.value = level ** 1.3
      master.connect(audio.destination)
    },
    setVolume(volume: number) {
      level = clamp(volume, 0, 1)
      if (master && context) master.gain.setTargetAtTime(level ** 1.3, context.currentTime, .10)
      if (!level) muteVoices()
    },
    silence: muteVoices,
    update(listener: MovingSound, rightX: number, rightZ: number, fleet: readonly TrafficSound[], rider: BikeSound | null, wet: boolean, indoors: boolean) {
      const audio = context
      const output = master
      if (!audio || !output || audio.state !== 'running' || !level) return
      const now = audio.currentTime
      if (now - lastMix < .045) return
      lastMix = now

      if (rider) {
        if (!bike || !road || !scrub || !intake) {
          const noise = noiseLoop(audio)
          bike = loopVoice(audio, output, getEngine(audio, 'motorbike'), 'lowpass')
          road = loopVoice(audio, output, noise, 'lowpass')
          scrub = loopVoice(audio, output, noise, 'bandpass')
          intake = loopVoice(audio, output, noise, 'highpass')
        }
        const pace = Math.abs(rider.speed)
        const rpm = bikeEngineRpm(rider.speed, rider.load, rider.boosting)
        bike.source.playbackRate.setTargetAtTime(rpm / (60 * BASE_PULSES), now, .092)
        bike.tone.frequency.setTargetAtTime(470 + 990 * rider.load + rpm * .14, now, .09)
        bike.gain.gain.setTargetAtTime(.20 + rider.load * .24, now, .07)
        road.tone.frequency.setTargetAtTime(270 + pace * 52, now, .12)
        road.source.playbackRate.setTargetAtTime(.72 + pace * .032, now, .15)
        road.gain.gain.setTargetAtTime(Math.min(.16, pace * .0038) * (wet ? 1.45 : 1), now, .11)
        scrub.tone.frequency.setTargetAtTime(740 + pace * 37, now, .09)
        const slip = rider.braking * .85 + rider.steering * Math.min(.35, pace / 75)
        scrub.gain.gain.setTargetAtTime(Math.min(1, pace / 10) * slip * (wet ? .21 : .26), now, .06)
        intake.tone.frequency.setTargetAtTime(540 + pace * 39, now, .08)
        intake.gain.gain.setTargetAtTime(pace * .0017 + (rider.boosting ? .06 : 0), now, .10)
      } else {
        for (const voice of [bike, road, scrub, intake]) voice?.gain.gain.setTargetAtTime(0, now, .065)
      }

      for (const source of fleet) {
        const mix = trafficSoundMix(source, listener, rightX, rightZ)
        let entry = traffic.get(source)
        if (mix.volume > .0015) {
          if (!entry) {
            const voice = loopVoice(audio, output, getEngine(audio, source.kind), 'lowpass', true)
            voice.source.playbackRate.value = mix.rate
            entry = { voice, lastHeard: now }
            traffic.set(source, entry)
          }
          entry.lastHeard = now
          entry.voice.gain.gain.setTargetAtTime(mix.volume * (indoors ? .28 : 1), now, .10)
          entry.voice.source.playbackRate.setTargetAtTime(mix.rate, now, .10)
          entry.voice.panner?.pan.setTargetAtTime(mix.pan, now, .09)
          entry.voice.tone.frequency.setTargetAtTime(mix.cutoff * (indoors ? .47 : 1), now, .13)
        } else if (entry && now - entry.lastHeard > .65) {
          entry.voice.source.stop()
          entry.voice.panner?.disconnect()
          traffic.delete(source)
        } else if (entry) {
          entry.voice.gain.gain.setTargetAtTime(0, now, .10)
        }
      }
    },
    dispose() {
      traffic.clear()
      buffers.clear()
      context = master = bike = road = scrub = intake = null
    },
  }
}
