import { acrossBridge, groundHeight, onLake, WORLD_BOUNDS, type GroundPoint } from './valleyMap'
import { MAX_STEP_UP } from './valleyPlayer'
import type { Obstacle } from './valleyScenery'

const CELL = .9
const PLAYER_RADIUS = .35
const COLUMNS = Math.floor((WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) / CELL) + 1
const ROWS = Math.floor((WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ) / CELL) + 1
const STEPS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]

export function makeNavigation(obstacles: Obstacle[]) {
  function canWalk(x: number, z: number) {
    return x >= WORLD_BOUNDS.minX && x <= WORLD_BOUNDS.maxX && z >= WORLD_BOUNDS.minZ && z <= WORLD_BOUNDS.maxZ && (!onLake(x, z) || acrossBridge(x, z)) && !obstacles.some((box) =>
      Math.abs(box.x - x) < box.width / 2 + PLAYER_RADIUS && Math.abs(box.z - z) < box.depth / 2 + PLAYER_RADIUS,
    )
  }

  const cells = new Uint8Array(COLUMNS * ROWS)
  const heights = new Float32Array(cells.length)
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLUMNS; col += 1) {
      const x = WORLD_BOUNDS.minX + col * CELL
      const z = WORLD_BOUNDS.minZ + row * CELL
      cells[row * COLUMNS + col] = Number(canWalk(x, z))
      heights[row * COLUMNS + col] = groundHeight(x, z)
    }
  }

  function nearestCell(point: GroundPoint) {
    const col = Math.max(0, Math.min(COLUMNS - 1, Math.round((point.x - WORLD_BOUNDS.minX) / CELL)))
    const row = Math.max(0, Math.min(ROWS - 1, Math.round((point.z - WORLD_BOUNDS.minZ) / CELL)))
    for (let radius = 0; radius <= 5; radius += 1) {
      for (let dz = -radius; dz <= radius; dz += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const x = col + dx
          const z = row + dz
          if (x >= 0 && x < COLUMNS && z >= 0 && z < ROWS && cells[z * COLUMNS + x]) return z * COLUMNS + x
        }
      }
    }
    return -1
  }

  function findPath(start: GroundPoint, destination: GroundPoint) {
    const source = nearestCell(start)
    const goal = nearestCell(destination)
    if (source < 0 || goal < 0) return []
    const previous = new Int32Array(cells.length).fill(-1)
    const queue = new Int32Array(cells.length)
    queue[0] = source
    previous[source] = source
    let tail = 1

    for (let head = 0; head < tail && previous[goal] < 0; head += 1) {
      const current = queue[head]
      const x = current % COLUMNS
      const z = Math.floor(current / COLUMNS)
      for (const [dx, dz] of STEPS) {
        const nx = x + dx
        const nz = z + dz
        if (nx < 0 || nx >= COLUMNS || nz < 0 || nz >= ROWS) continue
        const next = nz * COLUMNS + nx
        if (!cells[next] || previous[next] >= 0) continue
        if (Math.abs(heights[next] - heights[current]) > MAX_STEP_UP) continue
        if (dx && dz) {
          const sides = [z * COLUMNS + nx, nz * COLUMNS + x]
          if (sides.some((side) => !cells[side] || Math.abs(heights[side] - heights[current]) > MAX_STEP_UP || Math.abs(heights[next] - heights[side]) > MAX_STEP_UP)) continue
        }
        previous[next] = current
        queue[tail] = next
        tail += 1
      }
    }
    if (previous[goal] < 0) return []

    const route: GroundPoint[] = []
    for (let point = goal; point !== source; point = previous[point]) {
      route.push({ x: WORLD_BOUNDS.minX + (point % COLUMNS) * CELL, z: WORLD_BOUNDS.minZ + Math.floor(point / COLUMNS) * CELL })
    }
    route.reverse()
    if (canWalk(destination.x, destination.z)) route.push(destination)
    return route
  }

  return { canWalk, findPath }
}
