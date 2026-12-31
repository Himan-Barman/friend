import { roadDistance, TRAFFIC_ROAD } from './valleyRoadLoop'

export type RoomId = 'home' | 'letter' | 'memory' | 'terms' | 'garden' | 'pass'
export type WorldSpot = RoomId | 'himan'
export interface GroundPoint { x: number; z: number }
export interface RoomSite extends GroundPoint {
  id: RoomId
  title: string
  district: string
  description: string
  width: number
  depth: number
  wall: string
  roof: string
  glow: string
}

export const SPAWN = { x: -8, z: 48 }
export const GUIDE = { x: -7.16, z: 45.48 }
export const CHARACTER_PORTRAIT = { x: -8.04, z: 40.05 }
export const ROOM_ENTRY_BUFFER = 1.65
export const WORLD_BOUNDS = { minX: -61, maxX: 83, minZ: -87, maxZ: 61 }
export { TRAFFIC_ROAD, TRAFFIC_STOP } from './valleyRoadLoop'
const MAP_ROAD_MARGIN = TRAFFIC_ROAD.halfWidth + 3
export const MAP_BOUNDS = { minX: TRAFFIC_ROAD.west - MAP_ROAD_MARGIN, maxX: TRAFFIC_ROAD.east + MAP_ROAD_MARGIN, minZ: TRAFFIC_ROAD.north - MAP_ROAD_MARGIN, maxZ: TRAFFIC_ROAD.south + MAP_ROAD_MARGIN }
export const WATER_LEVEL = .04
export const GATE = { x: -8, z: 36 }
export const OBSERVATORY = { x: -33, z: 26 }
export const PERGOLA = { x: -50, z: 13 }
export const HEART = { x: 38, z: -8 }
export const PAVILION = { x: HEART.x, z: -2.56, width: 7.5, depth: 4.65 }
export const PROMENADE = { west: { x: 29.7, z: -6 }, east: { x: 46.2, z: -7 }, width: 4.85 }
export const promenadeZ = (x: number) => {
  const progress = Math.max(0, Math.min(1, (x - PROMENADE.west.x) / (PROMENADE.east.x - PROMENADE.west.x)))
  return PROMENADE.west.z + (PROMENADE.east.z - PROMENADE.west.z) * progress + .19 * Math.sin(Math.PI * progress)
}
export const FOUNTAIN = { x: -13.8, z: .2 }
export const FRIENDSHIP_HALL: RoomSite = { id: 'pass', title: 'Friendship Hall', district: 'Our Little Home', description: 'Choose a friendship plan at the mansion reception.', x: .6, z: -16, width: 3.6, depth: 3.6, wall: '#e0c6a0', roof: '#668d74', glow: '#ffe1a5' }
export const LETTER_ROOM: RoomSite = { id: 'letter', title: 'Letter Cottage', district: 'Lantern Lane', description: 'A letter from Himan, waiting by the fireplace.', x: -33, z: -5, width: 11, depth: 9, wall: '#ebc8a6', roof: '#8d4152', glow: '#ffd4a2' }
export const RULEBOOK_ROOM: RoomSite = { id: 'terms', title: 'The Rulebook', district: 'Oakleaf Lane', description: 'The very unofficial rules of this friendship.', x: -36, z: -28, width: 12, depth: 10, wall: '#dac097', roof: '#72524d', glow: '#ffd5a0' }
export const STORY_WALLS = { letter: LETTER_ROOM, terms: RULEBOOK_ROOM }
export type StoryRoom = keyof typeof STORY_WALLS

export const DESTINATIONS: RoomSite[] = [
  LETTER_ROOM,
  { id: 'memory', title: 'Memory House', district: 'Memory Road', description: 'A gallery of Brishti and Himan’s favourite memories.', x: -2, z: -43, width: 13, depth: 11, wall: '#efcfb5', roof: '#86596d', glow: '#ffe1ab' },
  RULEBOOK_ROOM,
  { id: 'garden', title: 'Promise Pavilion', district: 'Petal Garden', description: 'A rose garden and lantern-lit pavilion on the heart island.', ...PAVILION, wall: '#f0d6b8', roof: '#aa5969', glow: '#ffdb9e' },
  FRIENDSHIP_HALL,
]
export const HOME: RoomSite = { id: 'home', title: 'Our Little Home', district: 'Blossom Court', description: 'The lakeside mansion and its furnished great room.', x: -7, z: -14, width: 25, depth: 18, wall: '#eed1ad', roof: '#9f5362', glow: '#ffd99a' }
export const FRIENDSHIP_WALL_CENTER = { x: FRIENDSHIP_HALL.x, z: HOME.z - HOME.depth / 2 }
export const MANSION_STAIR = { x: HOME.x, front: HOME.z + HOME.depth / 2, width: 6.1, depth: 3.5, foot: .96 }
export const CONSERVATORY = { x: HOME.x - 15.4, z: HOME.z + 1.2, width: 8.4, depth: 11.1 }
export const ROOMS = [HOME, ...DESTINATIONS]
export const BUILDINGS = ROOMS.filter(({ id }) => id !== 'pass')
const FLOORS = [...BUILDINGS, { ...CONSERVATORY, id: HOME.id }]
const TRAIL_ENTRANCES = BUILDINGS.filter(({ id }) => id === 'letter' || id === 'memory' || id === 'terms')

export function roomEntrance(room: RoomSite): GroundPoint {
  return { x: room.x, z: room.z + room.depth / 2 + 2 }
}

export function roomInteractionPoint(room: RoomSite): GroundPoint {
  return { x: room.x, z: room.z - (room.id === 'garden' ? .02 : 1.15) }
}

export function roomAction(room: RoomId | null) {
  if (room === 'home') return 'pass'
  if (room === 'terms' || room === 'letter') return room
  return null
}

const TRAIL_LAYOUT = [
  ['Blossom Court', 5.1, '#dbb7a2', [[-7, 56], [-8, 43], [-8, 31], [-8, 19], [-8, 9], [-6, 4], [-7, -5]]],
  ['Lantern Lane', 3.9, '#d9b29b', [[-7, 5], [-17, 7], [-25, 6], [-31, 3.5], [-33, 1.1], [-33, -.5]]],
  ['Memory Road', 3.9, '#d9b7a6', [[-5, 5], [5, 3.8], [10, -4], [10, -17], [8, -28], [3, -33.7], [-2, -35.7], [-2, -37.5]]],
  ['Oakleaf Lane', 3.6, '#c6ae96', [[-30, 4], [-40, 0], [-45, -10], [-43, -18.7], [-36, -21.2], [-36, -23]]],
  ['Rose Terrace', 3.4, '#d5b09d', [[-30, 4], [-40, 8], [-50, 13], [-46, 22], [-33, 26], [-23, 32], [-8, 35]]],
  ['Pavilion Promenade', PROMENADE.width, '#ebbaad', [[PROMENADE.west.x, PROMENADE.west.z], [PAVILION.x, promenadeZ(PAVILION.x)], [PROMENADE.east.x, PROMENADE.east.z]]],
  ['Lakeshore Walk', 3.5, '#d8b8a5', [[9, -3], [14, -6], [28, -6], [38, promenadeZ(38)], [49, -6.8], [74, -5], [77, 7], [74, 21], [65, 33], [52, 44], [28, 46], [11, 44], [-8, 42]]],
  ['Waterfall Walk', 2.74, '#bba49a', [[8, -27], [7, -36], [6.3, -42], [5.9, -47], [6.7, -51.65]]],
] as const

function sampleTrail(points: readonly (readonly [number, number])[], spacing = .95) {
  const samples: GroundPoint[] = []
  for (let index = 0; index < points.length - 1; index += 1) {
    const a = points[Math.max(0, index - 1)]
    const b = points[index]
    const c = points[index + 1]
    const d = points[Math.min(points.length - 1, index + 2)]
    const count = Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1]) / spacing)
    for (let step = 0; step < count; step += 1) {
      const t = step / count
      const axis = (i: 0 | 1) => .5 * ((2 * b[i]) + (-a[i] + c[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (-a[i] + 3 * b[i] - 3 * c[i] + d[i]) * t * t * t)
      samples.push({ x: axis(0), z: axis(1) })
    }
  }
  const [x, z] = points[points.length - 1]
  return [...samples, { x, z }]
}

export const TRAILS = TRAIL_LAYOUT.map(([name, width, color, points]) => ({ name, width, color, samples: sampleTrail(points, .72) }))
export function nearestTrail(x: number, z: number, margin = 0) {
  const segments = margin > TRAIL_INDEX_MARGIN ? trailSegments : trailCells.get(trailCell(x, z))
  return segments?.find((segment) => {
    const width = segment.trail.width / 2 + margin
    return width >= 0 && trailDistanceSquared(segment, x, z, trailProgress(segment, x, z)) <= width * width
  })?.trail
}

const banks = [[9, -57], [12, -69], [26, -75], [43, -74], [58, -68], [70, -58], [76, -44], [78, -29], [73, -15], [68, -7], [66, 3], [69, 13], [62, 27], [50, 35], [36, 38], [24, 34], [17, 29], [5, 27], [-4, 27], [-12, 23], [-13, 18], [-9, 13], [0, 12], [9, 8], [14, 0], [16, -12], [15, -22], [12, -32], [9, -45]] as const
export const LAKE_OUTLINE = sampleTrail([...banks, banks[0]], 2.45)
export const HEART_OUTLINE = Array.from({ length: 96 }, (_, index) => {
  const t = index * Math.PI * 2 / 96
  return { x: HEART.x + .93 * 16 * Math.sin(t) ** 3, z: HEART.z - .83 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) }
})

function insideOutline(x: number, z: number, points: GroundPoint[]) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i]
    const b = points[j]
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside
  }
  return inside
}

export function onHeartIsland(x: number, z: number) {
  return Math.abs(x - HEART.x) < 15 && Math.abs(z - HEART.z) < 15 && insideOutline(x, z, HEART_OUTLINE)
}

export function onLake(x: number, z: number) {
  return x > -15 && x < 80 && z > -78 && z < 40 && !onHeartIsland(x, z) && insideOutline(x, z, LAKE_OUTLINE)
}

export interface Bridge {
  from: GroundPoint
  to: GroundPoint
  width: number
  rise: number
}

export const BRIDGES: Bridge[] = [
  { from: { x: -8, z: 30.8 }, to: { x: -8, z: 10.7 }, width: 5.35, rise: 1.72 },
  { from: { x: 12.7, z: -6 }, to: { x: 29.7, z: -6 }, width: 3.85, rise: 1.16 },
  { from: { x: 46.2, z: -7 }, to: { x: 73, z: -5 }, width: 4.05, rise: 1.67 },
]

export function bridgePosition(bridge: Bridge, x: number, z: number, margin = 0) {
  const dx = bridge.to.x - bridge.from.x
  const dz = bridge.to.z - bridge.from.z
  const length = Math.hypot(dx, dz)
  const t = ((x - bridge.from.x) * dx + (z - bridge.from.z) * dz) / (length * length)
  const side = ((x - bridge.from.x) * dz - (z - bridge.from.z) * dx) / length
  return Math.abs(side) <= bridge.width / 2 + margin && t > -.0001 - margin / length && t < 1.0001 + margin / length ? t : null
}

export function bridgeHeight(bridge: Bridge, t: number) {
  const [start, stop] = bridgeEnds.get(bridge)!
  return start + (stop - start) * smoothRatio(t) + bridge.rise * Math.sin(Math.PI * t) ** 2
}

function smoothRatio(amount: number) {
  const t = Math.max(0, Math.min(1, amount))
  return t * t * (3 - 2 * t)
}

export function promenadeRise(x: number) {
  return .051 * smoothRatio(Math.min(x - PROMENADE.west.x, PROMENADE.east.x - x) / 1.75)
}

export function promenadeWidth(x: number) {
  const taper = smoothRatio(Math.min(x - PROMENADE.west.x, PROMENADE.east.x - x) / 1.75)
  return 3.65 + (PROMENADE.width - 3.65) * taper
}

const ROOM_ELEVATION: Record<RoomId, number> = { home: 1.64, letter: 1.75, terms: 2.25, memory: 1.72, garden: .78, pass: 1.64 }
export const roomElevation = (room: Pick<RoomSite, 'id'>) => ROOM_ELEVATION[room.id]
export const roomCeilingHeight = (room: RoomSite) => room.id === 'home' ? 6.55 : room.id === 'garden' ? 3.64 : 4.32
export function mansionStairHeight(z: number) {
  const progress = Math.max(0, Math.min(1, (z - MANSION_STAIR.front) / MANSION_STAIR.depth))
  return roomElevation(HOME) + .16 + (MANSION_STAIR.foot - roomElevation(HOME) - .16) * progress
}

function atMansionStair(x: number, z: number) {
  return Math.abs(x - MANSION_STAIR.x) <= MANSION_STAIR.width / 2 && z >= MANSION_STAIR.front && z <= MANSION_STAIR.front + MANSION_STAIR.depth
}

function naturalTerrainHeight(x: number, z: number) {
  if (onHeartIsland(x, z)) return .78
  if (onLake(x, z)) return -.92
  const bluff = Math.max(0, 1 - Math.hypot((x - OBSERVATORY.x) / 26, (z - OBSERVATORY.z) / 23))
  const western = Math.max(0, 1 - Math.hypot((x - PERGOLA.x) / 25, (z - PERGOLA.z) / 26))
  const north = smoothRatio((-z - 44) / 43) * 3.5
  let y = 1.02 + .44 * Math.sin(x * .064 + z * .036) + .39 * Math.sin(z * .095) + .24 * Math.sin(x * .12 - z * .10)
  y += smoothRatio(bluff * 1.35) * 3.65 + smoothRatio(western * 1.25) * 4.55 + north
  y += (4.96 - y) * smoothRatio((9.8 - Math.hypot(x - OBSERVATORY.x, z - OBSERVATORY.z)) / 4.4)
  for (const room of BUILDINGS) {
    const distance = Math.max(Math.abs(x - room.x) - room.width / 2, Math.abs(z - room.z) - room.depth / 2)
    if (distance < 6) y += (roomElevation(room) - y) * (1 - smoothRatio((distance - .9) / 5.1))
  }
  const glassEdge = Math.max(Math.abs(x - CONSERVATORY.x) - CONSERVATORY.width / 2, Math.abs(z - CONSERVATORY.z) - CONSERVATORY.depth / 2)
  if (glassEdge < 3.8) y += (roomElevation(HOME) - y) * (1 - smoothRatio((glassEdge - .28) / 3.5))
  const stairSide = Math.abs(x - MANSION_STAIR.x) - MANSION_STAIR.width / 2
  const stairEnd = Math.max(MANSION_STAIR.front - z, z - MANSION_STAIR.front - MANSION_STAIR.depth)
  if (stairSide < 1.85 && stairEnd < 1.65) {
    y -= Math.max(0, y - mansionStairHeight(z) + .09) * smoothRatio(1 - stairSide / 1.85) * smoothRatio(1 - stairEnd / 1.65)
  }
  const distanceToRoad = roadDistance(x, z)
  const roadShoulder = TRAFFIC_ROAD.halfWidth + 1.7
  if (distanceToRoad < roadShoulder + 4) {
    const roadGrade = 1 - smoothRatio((distanceToRoad - roadShoulder) / 4)
    y += (TRAFFIC_ROAD.y - .12 - y) * roadGrade
  }
  return Math.max(.32, y)
}

const TRAIL_CELL = 8
const TRAIL_INDEX_MARGIN = 5.25
const TRAIL_VERGE = 2.7
const trailCell = (x: number, z: number) => `${Math.floor(x / TRAIL_CELL)}:${Math.floor(z / TRAIL_CELL)}`

const trailSegments = TRAILS.flatMap((trail) => {
  const raw = trail.samples.map(({ x, z }) => naturalTerrainHeight(x, z))
  const heights = raw.map((base, index) => {
    if (base < 0) return base
    let total = 0, weight = 0
    for (let step = -5; step <= 5; step += 1) {
      const sample = raw[index + step]
      if (sample === undefined || sample < 0) continue
      const influence = 6 - Math.abs(step)
      total += sample * influence
      weight += influence
    }
    return total / weight
  })
  return trail.samples.slice(1).map((end, index) => {
    const start = trail.samples[index]
    const dx = end.x - start.x, dz = end.z - start.z
    return { trail, start, end, dx, dz, lengthSquared: dx * dx + dz * dz, from: heights[index], to: heights[index + 1] }
  })
})
type TrailSegment = typeof trailSegments[number]

const trailCells = new Map<string, TrailSegment[]>()
for (const segment of trailSegments) {
  const { start, end, trail } = segment
  const margin = trail.width / 2 + TRAIL_INDEX_MARGIN
  const minX = Math.floor((Math.min(start.x, end.x) - margin) / TRAIL_CELL)
  const maxX = Math.floor((Math.max(start.x, end.x) + margin) / TRAIL_CELL)
  const minZ = Math.floor((Math.min(start.z, end.z) - margin) / TRAIL_CELL)
  const maxZ = Math.floor((Math.max(start.z, end.z) + margin) / TRAIL_CELL)
  for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
    const key = `${x}:${z}`
    const cell = trailCells.get(key)
    if (cell) cell.push(segment)
    else trailCells.set(key, [segment])
  }
}

function trailProgress(segment: TrailSegment, x: number, z: number) {
  return Math.max(0, Math.min(1, ((x - segment.start.x) * segment.dx + (z - segment.start.z) * segment.dz) / segment.lengthSquared))
}

function trailDistanceSquared(segment: TrailSegment, x: number, z: number, t: number) {
  return (x - segment.start.x - segment.dx * t) ** 2 + (z - segment.start.z - segment.dz * t) ** 2
}

function gradedTerrain(x: number, z: number) {
  const base = naturalTerrainHeight(x, z)
  const segments = trailCells.get(trailCell(x, z))
  if (!segments || base < 0 || onHeartIsland(x, z) || atMansionStair(x, z)) return base

  // Blend the whole trail corridor into the terrain, including where trails meet.
  let grade = 0, weight = 0, coverage = 0
  for (const segment of segments) {
    if (segment.from < 0 || segment.to < 0) continue
    const t = trailProgress(segment, x, z)
    const distance = Math.sqrt(trailDistanceSquared(segment, x, z, t))
    const halfWidth = segment.trail.width / 2
    if (distance >= halfWidth + TRAIL_VERGE) continue
    const fit = 1 - smoothRatio(distance / (halfWidth + TRAIL_VERGE))
    const influence = fit ** 5 * Math.sqrt(segment.lengthSquared)
    grade += (segment.from + (segment.to - segment.from) * t) * influence
    weight += influence
    coverage = Math.max(coverage, 1 - smoothRatio((distance - halfWidth * .8) / TRAIL_VERGE))
  }
  if (!weight) return base
  // Keep the terrain at the original height where it meets a building foundation.
  for (const room of FLOORS) {
    const edge = Math.max(Math.abs(x - room.x) - room.width / 2, Math.abs(z - room.z) - room.depth / 2)
    coverage *= smoothRatio(edge / 1.8)
  }
  const plaza = Math.hypot(x - OBSERVATORY.x, z - OBSERVATORY.z)
  coverage *= smoothRatio((plaza - 3.7) / 2.2)
  return base + (grade / weight - base) * coverage
}

const bridgeEnds = new Map(BRIDGES.map((bridge) => [bridge, [gradedTerrain(bridge.from.x, bridge.from.z), gradedTerrain(bridge.to.x, bridge.to.z)]]))

export function terrainHeight(x: number, z: number) {
  let height = gradedTerrain(x, z)
  if (height < 0 || atMansionStair(x, z)) return height
  for (const bridge of BRIDGES) {
    const progress = bridgePosition(bridge, x, z, 2.6)
    if (progress === null) continue
    const dx = bridge.to.x - bridge.from.x, dz = bridge.to.z - bridge.from.z
    const length = Math.hypot(dx, dz)
    const side = Math.abs((x - bridge.from.x) * dz - (z - bridge.from.z) * dx) / length
    const verge = 1 - smoothRatio((side - bridge.width / 2) / 1.4)
    const distance = Math.max(-progress, progress - 1, 0) * length
    const landing = bridgeHeight(bridge, progress < .5 ? 0 : 1)
    const endBlend = 1 - smoothRatio(distance / 2.6)
    if (progress < 0 || progress > 1) height += (landing - height) * verge * endBlend
    else {
      // Keep the land under the deck near each end without raising the lake bed.
      const edgeBlend = 1 - smoothRatio(Math.min(progress, 1 - progress) * length / 1.2)
      height += (landing - height) * verge * edgeBlend
    }
  }
  for (const room of TRAIL_ENTRANCES) {
    const depth = z - room.z - room.depth / 2
    const side = Math.abs(x - room.x)
    if (Math.abs(depth) > 1.6 || side > ROOM_ENTRY_BUFFER + .45) continue
    const slope = 1 - smoothRatio((Math.abs(depth) - .16) / 1.44)
    const edge = 1 - smoothRatio((side - ROOM_ENTRY_BUFFER) / .45)
    height += Math.max(0, roomElevation(room) + .16 - height) * slope * edge
  }
  const sidewalk = Math.max(TRAFFIC_ROAD.sidewalkWest - x, x - TRAFFIC_ROAD.sidewalkEast, Math.abs(z - TRAFFIC_ROAD.sidewalkZ) - 1.57)
  if (sidewalk >= 0 && sidewalk < 1.2) {
    height += (TRAFFIC_ROAD.y + .065 - height) * (1 - smoothRatio(sidewalk / 1.2))
  }
  return height
}

export function acrossBridge(x: number, z: number) {
  return BRIDGES.some((bridge) => bridgePosition(bridge, x, z) !== null)
}

export function nearTravelSurface(x: number, z: number, clearance: number) {
  return Boolean(nearestTrail(x, z, clearance))
    || BRIDGES.some((bridge) => bridgePosition(bridge, x, z, clearance) !== null)
    || roadDistance(x, z) <= TRAFFIC_ROAD.halfWidth + .32 + clearance
    || (x >= TRAFFIC_ROAD.sidewalkWest - clearance && x <= TRAFFIC_ROAD.sidewalkEast + clearance
      && Math.abs(z - TRAFFIC_ROAD.sidewalkZ) <= 1.57 + clearance)
}

export function groundHeight(x: number, z: number) {
  if (isRoadside(x, z)) return TRAFFIC_ROAD.y + .07
  if (atMansionStair(x, z)) return mansionStairHeight(z)
  for (const bridge of BRIDGES) {
    const t = bridgePosition(bridge, x, z)
    if (t !== null) return bridgeHeight(bridge, t)
  }
  const height = terrainHeight(x, z)
  const room = FLOORS.find((site) => Math.abs(x - site.x) < site.width / 2 && Math.abs(z - site.z) < site.depth / 2 + .12)
  if (room) return Math.max(height, roomElevation(room) + .16)
  if (x > PROMENADE.west.x && x < PROMENADE.east.x && Math.abs(z - promenadeZ(x)) <= promenadeWidth(x) / 2 && onHeartIsland(x, z)) {
    return height + promenadeRise(x)
  }
  return height
}

export function isRoadside(x: number, z: number) {
  return x >= TRAFFIC_ROAD.sidewalkWest && x <= TRAFFIC_ROAD.sidewalkEast && Math.abs(z - TRAFFIC_ROAD.sidewalkZ) <= 1.57
}

export const SCENIC_VIEWS = [
  { id: 'valley', label: 'Valley aerial', position: [-22, 61, 105], target: [16, 7.5, -23], fov: 50 },
  { id: 'entrance', label: 'Arrival bridge', position: [-8.2, 5.0, 34.15], target: [8, 4.8, -35], fov: 54 },
  { id: 'stargazing', label: 'Stargazing terrace', position: [-33.5, 12.8, 36.3], target: [13.1, 1.1, -24], fov: 55 },
  { id: 'garden', label: 'Rose garden overlook', position: [-53.5, 14.0, 20.5], target: [8.4, 2.0, -18.5], fov: 54 },
  { id: 'waterfall', label: 'Waterfall terrace', position: [32, 6.1, -53], target: [55, 7.2, -66.8], fov: 51 },
  { id: 'headwaters', label: 'Mountain headwaters', position: [23, 26, -83.5], target: [48, 9.6, -64], fov: 52 },
  { id: 'lakeside', label: 'Lakeside dock', position: [57.8, 4.1, 32.0], target: [48, 3, -26], fov: 53 },
  { id: 'shallows', label: 'Koi shallows', position: [20.8, 6.8, 32.1], target: [21.0, -.3, 24.7], fov: 55 },
  { id: 'pavilion', label: 'Promise Pavilion island', position: [39, 25, 13.5], target: [38, 0, -7.7], fov: 48 },
  { id: 'promenade', label: 'Pavilion promenade', position: [25, 3.66, -6.05], target: [42, 1.25, -5.25], fov: 54 },
  { id: 'blossom-road', label: TRAFFIC_ROAD.name, position: [-22, 7.4, 75.5], target: [2, 2.1, 57], fov: 55 },
  { id: 'road-loop', label: 'Blossom Road loop', position: [10.5, 277, -11], target: [10.5, 0, -27.5], fov: 47 },
  { id: 'portraits', label: 'Brishti & Himan portraits', position: [CHARACTER_PORTRAIT.x + .20, 2.87, CHARACTER_PORTRAIT.z + 4.90], target: [CHARACTER_PORTRAIT.x, 2.46, CHARACTER_PORTRAIT.z], fov: 42 },
] as const
export type ScenicView = typeof SCENIC_VIEWS[number]['id']

export function mapPosition({ x, z }: GroundPoint) {
  return {
    left: `${(x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX) * 100}%`,
    top: `${(z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ) * 100}%`,
  }
}
