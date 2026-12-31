import { WATERFALL_LOOKOUT } from './valleyAquaticMap'
import { BRIDGES, bridgePosition, BUILDINGS, groundHeight, isRoadside, MANSION_STAIR, nearestTrail, OBSERVATORY, onHeartIsland, PAVILION, PERGOLA, PROMENADE, promenadeWidth, promenadeZ, roomInteractionPoint, ROOMS, TRAFFIC_STOP, type GroundPoint, type RoomId } from './valleyMap'
import { STEP, type PlayerBody } from './valleyPlayer'

function roomStop(id: RoomId) {
  const room = ROOMS.find((site) => site.id === id)!
  return { id, title: room.title, description: room.description, point: roomInteractionPoint(room) }
}

export const GUIDED_STOPS = [
  roomStop('memory'),
  { id: 'waterfall', title: 'Waterfall terrace', description: 'Take a moment to look across the lake.', point: WATERFALL_LOOKOUT },
  roomStop('garden'),
  roomStop('home'),
  roomStop('pass'),
  roomStop('letter'),
  roomStop('terms'),
  { id: 'rose-terrace', title: 'Rose Terrace', description: 'Walk among the roses by the pergola.', point: PERGOLA },
  { id: 'stargazing', title: 'Stargazing terrace', description: 'Look out over the valley from the terrace.', point: OBSERVATORY },
  { id: 'bus-stop', title: 'Bus stand', description: 'The motorcycle is ready whenever you are.', point: TRAFFIC_STOP },
] as const

export type TourState = { index: number; phase: 'walking' | 'arrived' | 'paused' | 'complete'; returnToPath?: boolean }

export function onTourSurface(x: number, z: number, inset = .20) {
  if (isRoadside(x, z)) return true
  for (const bridge of BRIDGES) {
    const progress = bridgePosition(bridge, x, z)
    if (progress === null) continue
    const centerX = bridge.from.x + (bridge.to.x - bridge.from.x) * progress
    const centerZ = bridge.from.z + (bridge.to.z - bridge.from.z) * progress
    const available = bridge.width / 2 - inset
    const landing = Math.max(0, 1 - Math.min(progress, 1 - progress) * 10)
    return Math.hypot(x - centerX, z - centerZ) <= Math.min(available, .85 + (available - .85) * landing)
  }
  if (BUILDINGS.some((room) => Math.abs(x - room.x) < room.width / 2 && Math.abs(z - room.z) < room.depth / 2 + .10)) return true
  if (Math.abs(x - MANSION_STAIR.x) <= MANSION_STAIR.width / 2 - .25 && z >= MANSION_STAIR.front && z <= MANSION_STAIR.front + MANSION_STAIR.depth) return true
  if (Math.hypot(x - OBSERVATORY.x, z - OBSERVATORY.z) <= 3.30) return true
  if (onHeartIsland(x, z)) {
    const onPromenade = x >= PROMENADE.west.x && x <= PROMENADE.east.x && Math.abs(z - promenadeZ(x)) <= promenadeWidth(x) / 2 - inset
    return onPromenade || (Math.abs(x - PAVILION.x) < 1.9 && z >= -5.3 && z <= -4.34)
  }
  return Boolean(nearestTrail(x, z, -inset))
}

export function guideWaitingPoint(point: GroundPoint, canWalk: (x: number, z: number) => boolean) {
  for (const [dx, dz] of [[1.35, 0], [-1.35, 0], [0, -1.35], [0, 1.35]]) {
    if ([.25, .5, .75, 1].every((t) => canWalk(point.x + dx * t, point.z + dz * t))) {
      return { x: point.x + dx, z: point.z + dz }
    }
  }
  return point
}

export function walkTourRoute(body: PlayerBody, path: GroundPoint[], speed: number, canWalk: (x: number, z: number) => boolean) {
  const { x, z } = body
  let budget = speed * STEP
  while (budget > 0 && path.length) {
    const target = path[0]
    const dx = target.x - body.x, dz = target.z - body.z
    const distance = Math.hypot(dx, dz)
    if (distance <= .0001) { path.shift(); continue }
    const advance = Math.min(budget, distance)
    const nextX = body.x + dx * (advance / distance), nextZ = body.z + dz * (advance / distance)
    if (!canWalk(nextX, nextZ)) return false
    body.x = nextX
    body.z = nextZ
    budget -= advance
    if (advance === distance) path.shift()
  }
  body.vx = (body.x - x) / STEP
  body.vz = (body.z - z) / STEP
  body.y = groundHeight(body.x, body.z)
  body.grounded = true
  body.vy = body.landing = 0
  return true
}
