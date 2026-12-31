import { acrossBridge, groundHeight, onLake, WORLD_BOUNDS, type GroundPoint } from './valleyMap'
import { MAX_STEP_UP } from './valleyPlayer'
import type { Obstacle } from './valleyScenery'

const PLAYER_RADIUS = .35
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]

export function makeNavigation(obstacles: Obstacle[], surface?: (x: number, z: number) => boolean) {
  const cell = surface ? .60 : .9
  const columns = Math.floor((WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) / cell) + 1
  const rows = Math.floor((WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ) / cell) + 1
  function canWalk(x: number, z: number) {
    return x >= WORLD_BOUNDS.minX && x <= WORLD_BOUNDS.maxX && z >= WORLD_BOUNDS.minZ && z <= WORLD_BOUNDS.maxZ && (!surface || surface(x, z)) && (!onLake(x, z) || acrossBridge(x, z)) && !obstacles.some((box) =>
      Math.abs(box.x - x) < box.width / 2 + PLAYER_RADIUS && Math.abs(box.z - z) < box.depth / 2 + PLAYER_RADIUS,
    )
  }

  const cells = new Uint8Array(columns * rows)
  const heights = new Float32Array(cells.length)
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const x = WORLD_BOUNDS.minX + col * cell
      const z = WORLD_BOUNDS.minZ + row * cell
      const index = row * columns + col
      if (canWalk(x, z)) {
        cells[index] = 1
        heights[index] = groundHeight(x, z)
      }
    }
  }

  const position = (index: number): GroundPoint => ({ x: WORLD_BOUNDS.minX + (index % columns) * cell, z: WORLD_BOUNDS.minZ + Math.floor(index / columns) * cell })

  function direct(from: GroundPoint, to: GroundPoint) {
    const dx = to.x - from.x, dz = to.z - from.z
    if (obstacles.some(({ x, z, width, depth }) => {
      const left = x - width / 2 - PLAYER_RADIUS, right = x + width / 2 + PLAYER_RADIUS
      const near = z - depth / 2 - PLAYER_RADIUS, far = z + depth / 2 + PLAYER_RADIUS
      if (Math.max(from.x, to.x) <= left || Math.min(from.x, to.x) >= right || Math.max(from.z, to.z) <= near || Math.min(from.z, to.z) >= far) return false
      const xEntry = dx > 0 ? (left - from.x) / dx : dx < 0 ? (right - from.x) / dx : -Infinity
      const xExit = dx > 0 ? (right - from.x) / dx : dx < 0 ? (left - from.x) / dx : Infinity
      const zEntry = dz > 0 ? (near - from.z) / dz : dz < 0 ? (far - from.z) / dz : -Infinity
      const zExit = dz > 0 ? (far - from.z) / dz : dz < 0 ? (near - from.z) / dz : Infinity
      return Math.max(0, xEntry, zEntry) < Math.min(1, xExit, zExit)
    })) return false
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .09))
    let previousHeight = groundHeight(from.x, from.z)
    for (let step = 1; step <= steps; step += 1) {
      const x = from.x + dx * step / steps, z = from.z + dz * step / steps
      if ((surface && !surface(x, z)) || (onLake(x, z) && !acrossBridge(x, z))) return false
      const height = groundHeight(x, z)
      if (Math.abs(height - previousHeight) > MAX_STEP_UP) return false
      previousHeight = height
    }
    return true
  }

  function nearestCell(point: GroundPoint, clearApproach: boolean) {
    const col = Math.max(0, Math.min(columns - 1, Math.round((point.x - WORLD_BOUNDS.minX) / cell)))
    const row = Math.max(0, Math.min(rows - 1, Math.round((point.z - WORLD_BOUNDS.minZ) / cell)))
    for (let radius = 0; radius <= 5; radius += 1) {
      for (let dz = -radius; dz <= radius; dz += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const x = col + dx
          const z = row + dz
          const node = z * columns + x
          if (x >= 0 && x < columns && z >= 0 && z < rows && cells[node] && (!clearApproach || direct(point, position(node)))) return node
        }
      }
    }
    return -1
  }

  function findPath(start: GroundPoint, destination: GroundPoint | ((point: GroundPoint) => boolean)) {
    const accept = typeof destination === 'function' ? destination : undefined
    const target = typeof destination === 'function' ? undefined : destination
    const constrained = Boolean(surface || accept)
    if (constrained && (!canWalk(start.x, start.z) || (target && !canWalk(target.x, target.z)))) return []
    const source = nearestCell(start, constrained)
    const goal = target ? nearestCell(target, constrained) : -1
    if (source < 0 || (target && goal < 0)) return []
    const previous = new Int32Array(cells.length).fill(-1)
    const queue = new Int32Array(cells.length)
    queue[0] = source
    previous[source] = source
    let tail = 1

    let reached = -1
    for (let head = 0; head < tail; head += 1) {
      const current = queue[head]
      if (target ? current === goal : accept?.(position(current))) {
        reached = current
        break
      }
      const x = current % columns
      const z = Math.floor(current / columns)
      for (const [dx, dz] of STEPS) {
        const nx = x + dx
        const nz = z + dz
        if (nx < 0 || nx >= columns || nz < 0 || nz >= rows) continue
        const next = nz * columns + nx
        if (!cells[next] || previous[next] >= 0) continue
        if (Math.abs(heights[next] - heights[current]) > MAX_STEP_UP) continue
        if (dx && dz) {
          const sides = [z * columns + nx, nz * columns + x]
          if (sides.some((side) => !cells[side] || Math.abs(heights[side] - heights[current]) > MAX_STEP_UP || Math.abs(heights[next] - heights[side]) > MAX_STEP_UP)) continue
        }
        if (constrained && !direct(position(current), position(next))) continue
        previous[next] = current
        queue[tail] = next
        tail += 1
      }
    }
    if (reached < 0) return []

    const route: GroundPoint[] = []
    for (let point = reached; point !== source; point = previous[point]) {
      route.push(position(point))
    }
    if (constrained) route.push(position(source))
    route.reverse()
    if (target && canWalk(target.x, target.z)) route.push(target)
    if (!constrained) return route

    const smoothed: GroundPoint[] = []
    let from = start
    for (let index = 0; index < route.length; index += 1) {
      let next = Math.min(index + 5, route.length - 1)
      while (next > index && !direct(from, route[next])) next -= 1
      if (!direct(from, route[next])) return []
      from = route[next]
      smoothed.push(from)
      index = next
    }
    return smoothed
  }

  return { canWalk, findPath }
}
