import { HEART_OUTLINE, LAKE_OUTLINE, onLake, WATER_LEVEL, type GroundPoint } from './valleyMap'

// Water stations are [x, surface height, z, width], following the direction of flow.
export type WaterStation = readonly [number, number, number, number]
export const HEADWATERS: readonly (readonly WaterStation[])[] = [
  [[36.95, 16.94, -86.1, .36], [39.4, 16.82, -84, 4.5], [43.5, 16.72, -81, 6.4], [46.9, 16.63, -78.8, 7.1], [48.6, 16.54, -76.3, 4.7], [48.2, 16.20, -73.65, 4.0], [47.7, 15.98, -71.4, 5.6]],
  [[49.2, 16.58, -78.1, 3.1], [53.7, 15.57, -76.7, 2.5], [55.6, 13.57, -75, 2.8], [56.9, 12.8, -71.1, 3.6], [58.8, 12.52, -66.5, 3.65]],
  [[56.9, 12.8, -72.1, 2.2], [61.3, 11.92, -70.6, 2.55], [64.6, 10.46, -68.3, 2.0], [66.1, 8.92, -64.6, 2.2], [66.7, 8.70, -61.8, 2.6]],
]

export const CASCADES = [
  { flow: [[47.7, 15.98, -71.4, 5.6], [47.6, 15.56, -70.35, 6.4], [47.4, 13.8, -69.5, 6.3], [47.8, 10.65, -69.0, 5.9], [48.05, 8.9, -68.45, 7.1], [47.8, 8.45, -67.65, 7.8], [47.95, 4.25, -66.65, 6.25], [48.3, .20, -65.65, 9.2], [48.4, -.09, -65.05, 9.8]], phase: .2, volume: 1 },
  { flow: [[58.8, 12.52, -66.5, 3.65], [59.0, 12.13, -65.45, 4.4], [59.0, 9.05, -64.72, 4.1], [59.38, 6.58, -63.95, 3.4], [59.66, 5.92, -63.3, 4.6], [59.75, 3.68, -62.75, 4.7], [60.05, -.10, -61.5, 6.4]], phase: .68, volume: .68 },
  { flow: [[66.7, 8.70, -61.8, 2.6], [66.65, 8.45, -60.8, 3.18], [66.80, 6.15, -60.08, 2.45], [67.07, 4.75, -59.15, 3.15], [67.40, 4.41, -58.36, 3.38], [67.40, 2.00, -57.8, 2.82], [67.74, -.10, -56.87, 4.52]], phase: .41, volume: .48 },
] as const satisfies readonly { flow: readonly WaterStation[]; phase: number; volume: number }[]

export const WATERFALL_LOOKOUT = { x: 6.7, z: -51.65 }
export const SPRING_POOL = { x: 43.8, z: -80.8, angle: .59, length: 4.8, width: 2.36, depth: .71, level: 16.72 }
export const BASIN = { x: -16, z: -79, width: 98, depth: 121, maxDepth: 5.8, shoreRange: 10 }
export const IMPACTS = CASCADES.map(({ flow, volume }) => {
  const [x, , z, width] = flow[flow.length - 1]
  return { x, z, width, volume }
})

export function springDepth(x: number, z: number) {
  const dx = x - SPRING_POOL.x, dz = z - SPRING_POOL.z
  const c = Math.cos(SPRING_POOL.angle), s = Math.sin(SPRING_POOL.angle)
  const radius = ((dx * c + dz * s) / SPRING_POOL.length) ** 2 + ((dz * c - dx * s) / SPRING_POOL.width) ** 2
  return radius < 1 ? SPRING_POOL.depth - radius * .17 : 0
}

function nearestBank(x: number, z: number) {
  let closest = Infinity
  for (const outline of [LAKE_OUTLINE, HEART_OUTLINE]) {
    for (let j = outline.length - 1, i = 0; i < outline.length; j = i++) {
      const a = outline[j], b = outline[i]
      const dx = b.x - a.x, dz = b.z - a.z
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)))
      closest = Math.min(closest, (x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2)
    }
  }
  return Math.sqrt(closest)
}

function ease(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

// Authored shelf at the south cove, narrow shelves along the cliff, and a deeper central basin.
export function createBathymetry() {
  const columns = 154, rows = 190
  const pixels = new Uint8Array(columns * rows * 4)
  const depths = new Float32Array(columns * rows)
  for (let i = 0; i < depths.length; i += 1) {
    const x = BASIN.x + (i % columns + .5) * BASIN.width / columns
    const z = BASIN.z + (Math.floor(i / columns) + .5) * BASIN.depth / rows
    const wet = onLake(x, z)
    const shore = wet ? nearestBank(x, z) : 0
    const cove = Math.exp(-(((x - 21) / 11) ** 2 + ((z - 24) / 9) ** 2))
    const substrate = .54 + .18 * Math.sin(x * .31 + z * .17) + .16 * Math.cos(x * .88 - z * .53)
    const depth = wet ? .20 + 1.33 * ease(shore / (4.7 + cove * 7.0)) + (3.78 + substrate * .48) * ease((shore - 3.15) / (10.4 + cove * 15.9)) : 0
    depths[i] = depth
    pixels.set([Math.round(depth / BASIN.maxDepth * 255), Math.round(Math.min(1, shore / BASIN.shoreRange) * 255), Math.round(substrate * 255), 255], i * 4)
  }

  function depthAt(x: number, z: number) {
    const u = Math.max(0, Math.min(columns - 1.001, (x - BASIN.x) * columns / BASIN.width - .5))
    const v = Math.max(0, Math.min(rows - 1.001, (z - BASIN.z) * rows / BASIN.depth - .5))
    const left = Math.floor(u), top = Math.floor(v), i = top * columns + left
    const a = depths[i] + (depths[i + 1] - depths[i]) * (u - left)
    const b = depths[i + columns] + (depths[i + columns + 1] - depths[i + columns]) * (u - left)
    return a + (b - a) * (v - top)
  }

  return { columns, rows, pixels, depthAt, bedAt: (x: number, z: number) => WATER_LEVEL - Math.max(.10, depthAt(x, z)) }
}

export type Bathymetry = ReturnType<typeof createBathymetry>
export interface SubmergedRock extends GroundPoint { radius: number; top: number }
