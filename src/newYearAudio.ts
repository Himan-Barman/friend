import { LOOP_SECONDS, SHOW_CUES, showCycleAt, type FireworkCue, type Position } from './newYearScore'

// Real firework field recordings, published under CC0.
const burstFiles = [
  'burst-echo.mp3', // https://freesound.org/s/422079/
  'burst-sharp.mp3', // https://freesound.org/s/336005/
  'burst-spark.mp3', // https://freesound.org/s/336010/
] as const

type BurstFile = typeof burstFiles[number]

function position([x, y, z]: Position, spread: number) {
  const side = x * spread - .5
  const distance = Math.hypot(side, y - 4.8, z - 18)
  return {
    pan: Math.max(-.88, Math.min(.88, side / (27 + Math.abs(z) * .30))),
    delay: distance / 343,
    weight: 1 / (1 + (distance - 51) * .018),
  }
}

async function loadBursts(context: AudioContext, signal: AbortSignal) {
  const results = await Promise.allSettled(burstFiles.map(async (file) => {
    const response = await fetch(`${import.meta.env.BASE_URL}new-year/${file}`, { signal })
    if (!response.ok) throw new Error(`Could not load ${file}`)
    return [file, await context.decodeAudioData(await response.arrayBuffer())] as const
  }))
  return new Map(results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []))
}

export function createNewYearAudio(readTime: () => number, spread: number) {
  const context = new AudioContext()
  const downloads = new AbortController()
  const master = context.createGain()
  const dynamics = context.createDynamicsCompressor()
  dynamics.threshold.value = -17
  dynamics.knee.value = 14
  dynamics.ratio.value = 4
  dynamics.attack.value = .004
  dynamics.release.value = .2
  master.gain.value = 0
  master.connect(dynamics).connect(context.destination)
  let clips: ReturnType<typeof loadBursts> | undefined
  let scheduledCycle = -1
  let scheduleTimer: number | undefined
  let closed = false

  function schedule(bursts: Map<BurstFile, AudioBuffer>, fallback: AudioBuffer) {
    const elapsed = readTime()
    const first = Math.max(scheduledCycle + 1, showCycleAt(elapsed))
    const last = showCycleAt(elapsed + 2)
    if (first > last) return
    const clock = context.currentTime + .03 - elapsed

    function blast(cue: FireworkCue, file: BurstFile, index: number, offset = 0, scale = 1) {
      const space = position(cue.center, spread)
      const when = clock + cue.at + offset + space.delay
      if (when < context.currentTime) return

      const source = context.createBufferSource()
      const tone = context.createBiquadFilter()
      const level = context.createGain()
      const pan = context.createStereoPanner()
      source.buffer = bursts.get(file) ?? fallback
      source.playbackRate.value = .97 + (index % 5) * .015
      level.gain.value = Math.min(.48, .41 * space.weight * cue.size / 12) * scale
      pan.pan.value = space.pan
      tone.type = 'lowpass'
      tone.frequency.value = 2400 + 7800 * space.weight ** 2
      tone.Q.value = .42
      source.connect(tone).connect(level).connect(pan).connect(master)
      source.onended = () => { source.disconnect(); tone.disconnect(); level.disconnect(); pan.disconnect() }
      source.start(when)
    }

    for (let cycle = first; cycle <= last; cycle += 1) {
      const offset = cycle * LOOP_SECONDS
      for (const [index, cue] of SHOW_CUES.entries()) {
        switch (cue.shape) {
          case 'willow':
          case 'heart':
            blast(cue, 'burst-echo.mp3', index, offset)
            break
          case 'crackle':
          case 'staged':
            blast(cue, 'burst-spark.mp3', index, offset)
            blast(cue, 'burst-sharp.mp3', index + 1, offset + .37, .48)
            break
          default:
            blast(cue, index % 2 === 0 ? 'burst-sharp.mp3' : 'burst-spark.mp3', index, offset)
        }
      }
    }
    scheduledCycle = last
  }

  return {
    async start() {
      if (closed) return false
      const resumed = context.resume()
      clips ??= loadBursts(context, downloads.signal)
      const [, bursts] = await Promise.all([resumed, clips])
      if (closed) return false
      const fallback = bursts.values().next().value
      if (!fallback) throw new Error('Could not decode any firework recordings')
      schedule(bursts, fallback)
      scheduleTimer ??= window.setInterval(() => schedule(bursts, fallback), 350)
      return true
    },
    setMuted(muted: boolean) {
      if (!closed) master.gain.setTargetAtTime(muted ? 0 : .88, context.currentTime, .035)
    },
    dispose() {
      if (closed) return
      closed = true
      window.clearInterval(scheduleTimer)
      downloads.abort()
      master.gain.setTargetAtTime(0, context.currentTime, .033)
      window.setTimeout(() => { if (context.state !== 'closed') void context.close().catch(() => undefined) }, 145)
    },
  }
}
