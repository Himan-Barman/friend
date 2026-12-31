export type FireworkShape = 'willow' | 'chrysanthemum' | 'peony' | 'rose' | 'crackle' | 'staged' | 'heart'
export type Position = [number, number, number]

export interface FireworkCue {
  at: number
  flight: number
  center: Position
  color: string
  accent: string
  shape: FireworkShape
  size: number
  site: number
}

export const SHOW_SECONDS = 16.8
const LOOP_START = 3.15
export const LOOP_SECONDS = SHOW_SECONDS - LOOP_START

export function showCycleAt(elapsed: number) {
  return Math.max(0, Math.floor((elapsed - LOOP_START) / LOOP_SECONDS))
}

export function showTimeAt(elapsed: number) {
  return elapsed - showCycleAt(elapsed) * LOOP_SECONDS
}

const GOLD = '#ffb85e', PEARL = '#fff0ba', ROSE = '#ff649c', LILAC = '#b199ff', ICE = '#70dfdb'
const shots: readonly [number, number, number, number, FireworkShape, number, string, string][] = [
  [5.48, -19, 24, -66, 'chrysanthemum', 11.4, GOLD, PEARL],
  [6.16, 22, 25, -76, 'peony', 12.9, LILAC, PEARL],
  [7.05, -5, 30, -87, 'willow', 15.3, GOLD, PEARL],
  [7.84, 9, 17, -53, 'rose', 8.9, ROSE, LILAC],
  [8.42, -28, 18, -82, 'crackle', 10.9, PEARL, GOLD],
  [8.96, 27, 25, -96, 'staged', 15.4, ICE, PEARL],
  [9.67, -13, 28, -69, 'peony', 12.4, ROSE, PEARL],
  [10.44, 7, 30, -82, 'chrysanthemum', 15.1, LILAC, ICE],
  [11.35, -31, 26, -100, 'rose', 14.1, ROSE, GOLD],
  [11.86, 30, 21, -73, 'staged', 12.9, PEARL, LILAC],
  [12.57, -18, 23, -67, 'willow', 13.8, GOLD, PEARL],
  [12.66, 20, 24, -72, 'willow', 13.8, GOLD, PEARL],
  [13.02, -26, 38, -104, 'chrysanthemum', 14.8, LILAC, ROSE],
  [13.18, 24, 36, -101, 'peony', 14.6, LILAC, PEARL],
  [13.30, 1, 30, -65, 'heart', 15.5, ROSE, '#ffd8cd'],
  [13.95, -16, 17, -58, 'crackle', 9.6, GOLD, PEARL],
  [14.18, 17, 17, -63, 'crackle', 10.5, PEARL, GOLD],
  [14.52, 1, 40, -97, 'staged', 12.5, '#c59bff', PEARL],
  [14.67, -30, 29, -87, 'willow', 11.6, PEARL, GOLD],
  [14.79, 29, 30, -86, 'willow', 12.6, GOLD, ROSE],
]

export const SHOW_CUES: FireworkCue[] = shots.map(([at, x, y, z, shape, size, color, accent], index) => ({
  at, center: [x, y, z], flight: 1.55 + y * .022 + (index % 4) * .095, shape, size, color, accent, site: index % 3 - 1,
}))

export function launchPoint(cue: FireworkCue, progress: number): Position {
  const [x, y, z] = cue.center
  const rise = progress * progress * (2.52 - 1.52 * progress)
  const arc = Math.sin(Math.PI * progress)
  return [x + (cue.site * 7.0 - x * .33) * (1 - rise) + arc * cue.site * 1.6,
    1.5 + (y - 1.5) * rise, z + (3 + 7 * cue.site) * (1 - rise) + arc * 1.9]
}
