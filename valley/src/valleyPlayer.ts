import { groundHeight, SPAWN, type GroundPoint } from './valleyMap'

export const STEP = 1 / 90
export const MAX_STEP_UP = .24
export const WALK_SPEED = 5.8
export const RUN_SPEED = 9.2
export type MovePace = 'walk' | 'run'
const GRAVITY = 19.6
const JUMP_SPEED = 6.2

export interface PlayerBody extends GroundPoint {
  y: number
  vx: number
  vz: number
  vy: number
  grounded: boolean
  landing: number
}

export function spawnPlayer(): PlayerBody {
  return { ...SPAWN, y: groundHeight(SPAWN.x, SPAWN.z), vx: 0, vz: 0, vy: 0, grounded: true, landing: 0 }
}

export function recoverPlayer(body: PlayerBody, safe: GroundPoint, floor: (x: number, z: number) => number) {
  Object.assign(body, spawnPlayer(), safe, { y: floor(safe.x, safe.z) })
}

export function stepPlayer(body: PlayerBody, targetX: number, targetZ: number, jump: boolean, canWalk: (x: number, z: number) => boolean, floor: (x: number, z: number) => number) {
  const oldFloor = floor(body.x, body.z)
  const easing = 1 - Math.exp(-(targetX || targetZ ? 18 : 24) * STEP)
  body.vx += (targetX - body.vx) * easing
  body.vz += (targetZ - body.vz) * easing
  const x = body.x + body.vx * STEP
  const z = body.z + body.vz * STEP
  const canStep = (nextX: number, nextZ: number) => canWalk(nextX, nextZ) && floor(nextX, nextZ) <= body.y + MAX_STEP_UP
  if (canStep(x, body.z)) body.x = x
  else body.vx = 0
  if (canStep(body.x, z)) body.z = z
  else body.vz = 0

  const ground = floor(body.x, body.z)
  body.landing = Math.max(0, body.landing - STEP)
  if (jump && body.grounded) {
    body.vy = JUMP_SPEED
    body.grounded = false
  }
  if (body.grounded && Math.abs(ground - oldFloor) <= MAX_STEP_UP) {
    body.y = ground
  } else {
    body.grounded = false
    body.vy -= GRAVITY * STEP
    body.y += body.vy * STEP
    if (body.y <= ground && body.vy <= 0) {
      if (body.vy < -3) body.landing = .19
      body.y = ground
      body.vy = 0
      body.grounded = true
    }
  }
}
