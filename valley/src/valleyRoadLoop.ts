export const TRAFFIC_ROAD = {
  name: 'Blossom Road', west: -80, east: 101, north: -119, south: 66.9,
  radius: 18, y: 1.48, halfWidth: 8.2, sidewalkZ: 56.94, sidewalkWest: -61, sidewalkEast: 74,
} as const

export const PASSING_LANE_EDGE = 3.1
export const EDGE_LINE = TRAFFIC_ROAD.halfWidth - .42

const { west, east, north, south, radius } = TRAFFIC_ROAD
const horizontal = east - west - 2 * radius
const vertical = south - north - 2 * radius
const corner = Math.PI * radius / 2
const segments = [
  [west + radius, south, Math.PI / 2, horizontal, false],
  [east - radius, south, Math.PI / 2, corner, true],
  [east, south - radius, Math.PI, vertical, false],
  [east, north + radius, Math.PI, corner, true],
  [east - radius, north, 3 * Math.PI / 2, horizontal, false],
  [west + radius, north, 3 * Math.PI / 2, corner, true],
  [west, north + radius, 0, vertical, false],
  [west, south - radius, 0, corner, true],
] as const

export const ROAD_LENGTH = 2 * (horizontal + vertical) + 4 * corner
export const TRAFFIC_STOP = { x: -7.65, z: 56.37 }
export const BUS_SHELTER = { x: 1.9, z: 54.74 }
export const BIKE_PARK = { x: -5.65, z: TRAFFIC_ROAD.sidewalkZ }
export const BIKE_START = BIKE_PARK.x - (west + radius)
export const BIKE_START_LANE = TRAFFIC_ROAD.halfWidth - 1.35
export const BIKE_OUTER_EDGE = TRAFFIC_ROAD.halfWidth - .62
export const BIKE_INNER_EDGE = .75

// Positive offsets are to the left when traveling forward along the loop.
export const leftTrafficLane = (direction: 1 | -1) => direction * (PASSING_LANE_EDGE + EDGE_LINE) / 2

export const wrapRoad = (distance: number) => ((distance % ROAD_LENGTH) + ROAD_LENGTH) % ROAD_LENGTH

export function atBikeStop(x: number, z: number) {
  return x >= TRAFFIC_STOP.x - 2.45 && x <= BUS_SHELTER.x + 4.6
    && z >= BUS_SHELTER.z - 2.5 && z < TRAFFIC_ROAD.south - TRAFFIC_ROAD.halfWidth - .15
}

export function roadPose(distance: number, lateral = 0) {
  let along = wrapRoad(distance)
  for (const [x, z, heading, length, curved] of segments) {
    if (along < length) {
      const yaw = heading + (curved ? along / radius : 0)
      const alongX = curved ? radius * (Math.cos(heading) - Math.cos(yaw)) : Math.sin(heading) * along
      const alongZ = curved ? radius * (Math.sin(yaw) - Math.sin(heading)) : Math.cos(heading) * along
      return { x: x + alongX + Math.cos(yaw) * lateral, z: z + alongZ - Math.sin(yaw) * lateral, yaw }
    }
    along -= length
  }
  return { x: west + radius, z: south - lateral, yaw: Math.PI / 2 }
}

export function roadDistance(x: number, z: number) {
  const dx = Math.abs(x - (west + east) / 2) - horizontal / 2
  const dz = Math.abs(z - (north + south) / 2) - vertical / 2
  return Math.abs(Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - radius)
}
