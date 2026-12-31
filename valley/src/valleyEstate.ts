import * as THREE from 'three'
import { acrossBridge, BRIDGES, bridgeHeight, BUILDINGS, CONSERVATORY, FOUNTAIN, GATE, groundHeight, HEART, LAKE_OUTLINE, MANSION_STAIR, nearestTrail, nearTravelSurface, OBSERVATORY, onHeartIsland, onLake, PERGOLA, terrainHeight, TRAILS } from './valleyMap'
import { makeDeck } from './valleyDeck'
import { roadDistance, TRAFFIC_ROAD } from './valleyRoadLoop'
import { buildTrees } from './valleyTrees'
import { makeGlowTexture, type SurfaceWeather, type VoxelMaterials } from './voxelMaterials'
import { Blocks, makeSignBoard, randomSource } from './voxelModels'
import { WATERFALL_LOOKOUT } from './valleyAquaticMap'
import { buildPromiseGarden } from './valleyPavilion'

export interface Obstacle { x: number; z: number; width: number; depth: number; height?: number; canopy?: THREE.Box3[] }

const PINK = ['#a94b71', '#d778a0', '#e990b2', '#f0a5bd', '#ffbfd3', '#ffd2da']
const LEAF = ['#506339', '#678440', '#8b934a', '#a98555']
const STONE = ['#95858b', '#a39290', '#ae9d91', '#d0b7a1', '#817681']
const ROSES = ['#b84d66', '#d66583', '#ed8aa3', '#ffc4c0', '#e9a77d', '#f9d6ae']
const WOOD = ['#785244', '#8c6250', '#a47858', '#674837']
const MEMORY_HOUSE = BUILDINGS.find(({ id }) => id === 'memory')!
const STRUCTURES = [...BUILDINGS, CONSERVATORY, { x: MANSION_STAIR.x, z: MANSION_STAIR.front + MANSION_STAIR.depth / 2, width: MANSION_STAIR.width, depth: MANSION_STAIR.depth }]

export function buildEstate(scene: THREE.Scene, materials: VoxelMaterials, obstacles: Obstacle[], treeLedges: { x: number; y: number; z: number; size: number }[], time: { value: number }, weather: SurfaceWeather) {
  const trees = buildTrees(scene, materials, time, weather)
  const stone = new Blocks('stone', 23)
  const wood = new Blocks('wood', 23)
  const leaves = new Blocks('leaves', 22)
  const detail = new Blocks('leaves', 21)
  const trim = new Blocks('plain', 23)
  const glow = new Blocks()
  const gate = new Blocks('wood')
  const random = randomSource(64181)
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)]
  const bulbs: THREE.Vector3[] = []

  function light(x: number, y: number, z: number, size: number) {
    const frame = '#52363a'
    const cap = size * .52
    glow.add(x, y, z, size * .76, size * .85, size * .76, '#ffbe6a')
    glow.add(x, y, z, size * .45, size * .62, size * .80, '#fff1a9')
    wood.add(x, y - cap, z, size * 1.21, size * .17, size * 1.22, frame)
    wood.add(x, y + cap, z, size * 1.27, size * .19, size * 1.27, frame)
    wood.add(x, y + cap * 1.24, z, size * .79, size * .14, size * .79, '#795448')
    for (const dx of [-.48, .48]) for (const dz of [-.48, .48]) wood.add(x + dx * size, y, z + dz * size, size * .11, size, size * .11, frame)
    bulbs.push(new THREE.Vector3(x, y, z))
  }

  function findFixture(x: number, z: number, width: number, depth: number, yaw = 0, maxShift = 4) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    const columns = Math.ceil(width / .36), rows = Math.ceil(depth / .36)
    const halfWidth = (Math.abs(cos) * width + Math.abs(sin) * depth) / 2
    const halfDepth = (Math.abs(sin) * width + Math.abs(cos) * depth) / 2
    const island = onHeartIsland(x, z)
    function fits(cx: number, cz: number) {
      if (STRUCTURES.some((site) => Math.abs(site.x - cx) <= site.width / 2 + halfWidth + .20 && Math.abs(site.z - cz) <= site.depth / 2 + halfDepth + .20)) return false
      if (obstacles.some((site) => Math.abs(site.x - cx) <= site.width / 2 + halfWidth + .16 && Math.abs(site.z - cz) <= site.depth / 2 + halfDepth + .16)) return false
      for (let col = 0; col <= columns; col += 1) for (let row = 0; row <= rows; row += 1) {
        const dx = (col / columns - .5) * width, dz = (row / rows - .5) * depth
        const px = cx + cos * dx + sin * dz, pz = cz - sin * dx + cos * dz
        if (nearTravelSurface(px, pz, .31) || onLake(px, pz) || onHeartIsland(px, pz) !== island) return false
      }
      return true
    }
    if (fits(x, z)) return { x, z, width: halfWidth * 2, depth: halfDepth * 2 }
    for (let reach = .45; reach <= maxShift; reach += .45) {
      const steps = Math.ceil(2 * Math.PI * reach / .44)
      for (let step = 0; step < steps; step += 1) {
        const angle = step * 2 * Math.PI / steps
        const cx = x + Math.cos(angle) * reach, cz = z + Math.sin(angle) * reach
        if (fits(cx, cz)) return { x: cx, z: cz, width: halfWidth * 2, depth: halfDepth * 2 }
      }
    }
    return null
  }

  function mountedLantern(x: number, z: number, height: number, base: number) {
    const post = .35 + height * .08
    stone.add(x, base + .1, z, post * 2, .2, post * 2, '#b6a193')
    stone.add(x, base + height * .44, z, post, height * .86, post, '#ab9385')
    stone.add(x, base + height * .89, z, post * 1.65, .18, post * 1.65, '#d3b9a3')
    light(x, base + height + .24, z, .49)
  }

  function lantern(x: number, z: number, height = 1.48, maxShift = 4.5) {
    const base = 2 * (.35 + height * .08)
    const site = findFixture(x, z, base, base, 0, maxShift)
    if (!site) return
    mountedLantern(site.x, site.z, height, groundHeight(site.x, site.z))
    obstacles.push(site)
  }

  function trailSign(text: string, x: number, z: number, yaw: number) {
    const site = findFixture(x, z, 3.4, .22, yaw)
    if (!site) return
    x = site.x; z = site.z
    const y = terrainHeight(x, z)
    const board = makeSignBoard(text, '#efc9a8', 3.4)
    board.position.set(x, y + 1.62, z)
    board.rotation.y = yaw
    wood.add(x, y + .65, z, .19, 1.30, .19, '#6d4a3f')
    obstacles.push({ x, z, width: .20, depth: .20 })
    scene.add(board)
  }

  function flower(x: number, y: number, z: number, size: number, color: string, rose = false) {
    if (Math.abs(x - MEMORY_HOUSE.x) < MEMORY_HOUSE.width / 2 && Math.abs(z - MEMORY_HOUSE.z) < MEMORY_HOUSE.depth / 2) return
    const spread = size * .48
    leaves.add(x, y + size * .64, z, size * .16, size * 1.28, size * .15, pick(LEAF))
    leaves.add(x + spread * .45, y + size * .53, z, size * .72, size * .20, size * .34, pick(LEAF), .32)
    const bloom = y + size * 1.33
    if (rose) {
      trim.add(x - spread * .46, bloom, z, spread * 1.38, size * .32, spread * 1.35, color, .18)
      trim.add(x + spread * .43, bloom + size * .07, z, spread * 1.32, size * .32, spread * 1.32, color, -.18)
    }
    trim.add(x, bloom + size * .17, z, size * .68, size * .30, size * .68, color, .24)
    detail.add(x, bloom + size * .33, z, size * .27, size * .10, size * .28, rose ? '#ffd3a3' : '#f4dd9b')
  }

  function bed(x: number, z: number, radius: number, count: number, rose = false) {
    for (let i = 0; i < count; i += 1) {
      const angle = i * 2.39996
      const r = Math.sqrt((i + .5) / count) * radius
      const px = x + Math.cos(angle) * r
      const pz = z + Math.sin(angle) * r * .72
      if (onLake(px, pz) || nearTravelSurface(px, pz, .40)) continue
      flower(px, terrainHeight(px, pz) + .025, pz, .23 + random() * (rose ? .34 : .21), pick(rose ? ROSES : PINK), rose)
    }
  }

  function bench(x: number, z: number, azimuth = 0) {
    const site = findFixture(x, z, 1.9, .91, azimuth)
    if (!site) return
    x = site.x; z = site.z
    const y = groundHeight(x, z)
    const place = (dx: number, py: number, dz: number, w: number, h: number, d: number, color: string) => wood.add(x + Math.cos(azimuth) * dx + Math.sin(azimuth) * dz, y + py, z - Math.sin(azimuth) * dx + Math.cos(azimuth) * dz, w, h, d, color, azimuth)
    for (const side of [-1, 1]) {
      place(side * .71, .25, -.16, .16, .5, .16, '#5c4135')
      place(side * .71, .48, .29, .16, .95, .14, '#5c4135')
      place(side * .86, .69, .02, .15, .10, .72, '#a27253')
    }
    for (let i = 0; i < 4; i += 1) place(0, .43, -.36 + .16 * i, 1.84, .11, .15, '#a17250')
    for (let i = 0; i < 3; i += 1) place(0, .62 + i * .13, .28, 1.84, .105, .105, '#986a4d')
    obstacles.push(site)
  }

  function cherry(x: number, z: number, size: number, ivory = false, ancient = false, rockY?: number, perch = false) {
    const trunk = size * (ancient ? .97 : .63)
    if (!treeFits(x, z, trunk * 2.25 + .25, size)) return
    const y = rockY ?? terrainHeight(x, z)
    const { height, canopy, lanternBranches } = trees.cherry(x, y, z, size, trunk, ivory, ancient, perch, rockY !== undefined)
    for (const branch of lanternBranches) {
      wood.beam(branch.toArray(), [branch.x, branch.y - 1.12, branch.z], .045, .045, '#6b483b')
      light(branch.x, branch.y - 1.29, branch.z, .39)
    }
    if (rockY === undefined) obstacles.push({ x, z, width: trunk * 1.18, depth: trunk * 1.18, height, canopy })
  }

  function treeFits(x: number, z: number, roots: number, size: number) {
    return !nearTravelSurface(x, z, roots)
      && roadDistance(x, z) > TRAFFIC_ROAD.halfWidth + Math.max(roots, size * 3)
  }

  for (const trail of TRAILS) {
    if (trail.name === 'Pavilion Promenade') continue
    for (let i = 0; i < trail.samples.length - 1; i += 5) {
      const a = trail.samples[i]
      const b = trail.samples[i + 1]
      const dx = b.x - a.x
      const dz = b.z - a.z
      const length = Math.hypot(dx, dz)
      if (length < .1) continue
      const nx = dz / length
      const nz = -dx / length
      const cx = (a.x + b.x) / 2
      const cz = (a.z + b.z) / 2
      if (!acrossBridge(cx, cz)) {
        for (const side of [-1, 1]) {
          const x = cx + nx * side * (trail.width / 2 + .52)
          const z = cz + nz * side * (trail.width / 2 + .52)
          if (onLake(x, z) || onHeartIsland(x, z) || nearTravelSurface(x, z, .28) || STRUCTURES.some((room) => Math.abs(room.x - x) < room.width / 2 && Math.abs(room.z - z) < room.depth / 2)) continue
          flower(x, terrainHeight(x, z), z, .24 + random() * .18, pick(ROSES))
          if ((i % 15 === 5 && side === -1) || (i % 20 === 10 && side === 1)) {
            const px = x + nx * side * .21, pz = z + nz * side * .21
            lantern(px, pz, 1.22, .90)
          }
        }
      }
    }
  }

  for (const bridge of BRIDGES) {
    const dx = bridge.to.x - bridge.from.x
    const dz = bridge.to.z - bridge.from.z
    const length = Math.hypot(dx, dz)
    const angle = Math.atan2(dx, dz)
    const point = (t: number, side: number, offset: number): THREE.Vector3Tuple => [bridge.from.x + dx * t + dz / length * side, bridgeHeight(bridge, t) + offset, bridge.from.z + dz * t - dx / length * side]
    const deck = makeDeck(materials.wood, '#986e56', Math.ceil(length / .25), (t, side) => point(t, side * bridge.width / 2, .012))
    deck.name = 'Valley bridge deck'
    scene.add(deck)
    for (const side of [-1, 1]) {
      const edge = side * (bridge.width / 2 + .16)
      for (let i = 0; i <= 12; i += 1) {
        const t = i / 12
        const [x, y, z] = point(t, edge, 0)
        if (i === 0 || i === 12) {
          const [lx, , lz] = point(t, edge + side * .65, 0)
          const ground = groundHeight(lx, lz)
          const footing = Math.max(ground, y)
          if (footing > ground + .14) stone.add(lx, (footing + ground) / 2, lz, .88, footing - ground, .88, '#9e8984', angle)
          mountedLantern(lx, lz, 1.12, footing)
        }
        else wood.add(x, y + .58, z, .20, 1.16, .21, '#70483a', angle)
        if (i < 12) {
          const [endX, , endZ] = point((i + 1) / 12, edge, 0)
          obstacles.push({ x: (x + endX) / 2, z: (z + endZ) / 2, width: Math.abs(endX - x) + .20, depth: Math.abs(endZ - z) + .20 })
          wood.beam(point(t, edge, .77), point((i + 1) / 12, edge, .77), .13, .14, '#88604a')
          wood.beam(point(t, edge, 1.13), point((i + 1) / 12, edge, 1.13), .19, .20, '#a37555')
          wood.beam(point(t, edge, -.21), point((i + 1) / 12, edge, -.21), .32, .34, '#694635')
        }
      }
      for (const t of [.065, .935]) {
        const [x, y, z] = point(t, edge, 0)
        stone.add(x, (y - .1) / 2, z, .91, y + .44, 1.2, '#9e8984', angle)
      }
    }
  }

  for (let i = 0; i < LAKE_OUTLINE.length; i += 1) {
    const point = LAKE_OUTLINE[i]
    const w = 1.14 + random() * 1.18
    const height = .67 + random() * .53, depth = .92 + random() * .94
    const color = pick(STONE), yaw = random() * .68
    if (nearTravelSurface(point.x, point.z, Math.hypot(w, depth) / 2 + .14)) continue
    stone.add(point.x, .12, point.z, w, height, depth, color, yaw)
    if (i % 3 === 0) bed(point.x + .74, point.z + .5, .7, 3)
  }

  // Forecourt fountain and matching flower borders.
  const f = findFixture(FOUNTAIN.x, FOUNTAIN.z, 4.74, 4.74)
  if (f) {
    const fy = terrainHeight(f.x, f.z)
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.37, .43, 12), materials.stone)
    basin.name = 'Forecourt fountain'
    basin.position.set(f.x, fy + .16, f.z)
    basin.receiveShadow = true
    scene.add(basin)
    trim.add(f.x, fy + .40, f.z, 3.17, .025, 3.17, '#6eadb3', Math.PI / 4, 'water')
    stone.add(f.x, fy + .87, f.z, .56, 1.08, .58, '#d4baad')
    stone.add(f.x, fy + 1.40, f.z, 1.46, .22, 1.46, '#ead1bb', Math.PI / 4)
    trim.add(f.x, fy + 1.57, f.z, 1.13, .026, 1.13, '#7fbfca', Math.PI / 4, 'water')
    trim.add(f.x, fy + 1.96, f.z, .15, .75, .15, '#bce2e3', 0, 'water')
    obstacles.push(f)
  }
  bench(-15.2, 6, -.45)
  bench(1.8, 6, .55)

  buildPromiseGarden(scene, materials, obstacles, { lantern, bench, flower })

  function floralArch(x: number, z: number, width: number, archHeight: number, blocks = wood) {
    const y = terrainHeight(x, z)
    for (const side of [-1, 1]) {
      const px = x + side * width / 2
      stone.add(px, y + .25, z, .84, .50, .86, '#b69b8d')
      blocks.add(px, y + archHeight * .26, z, .43, archHeight * .53, .47, '#70503d')
      light(px - side * .40, y + archHeight * .49, z + .15, .38)
      obstacles.push({ x: px, z, width: .84, depth: .86 })
    }
    const curve = (angle: number): THREE.Vector3Tuple => [x + Math.cos(angle) * width / 2, y + archHeight * .53 + Math.sin(angle) * archHeight * .47, z]
    for (let section = 0; section < 18; section += 1) {
      const a = curve(section * Math.PI / 18)
      const b = curve((section + 1) * Math.PI / 18)
      blocks.beam(a, b, .42, .49, '#836048')
      leaves.add(a[0], a[1] + .15, z, .64, .45, .66, pick(LEAF), .25)
      flower(a[0], a[1] + .25, z + .21, .24 + random() * .16, pick(ROSES), true)
    }
  }
  floralArch(GATE.x, GATE.z, 6.8, 4.70, gate)
  const gateHeight = terrainHeight(GATE.x, GATE.z)
  const gateSign = makeSignBoard('Cherry Blossom Valley', '#efc9a8', 3.75)
  gateSign.position.set(GATE.x, gateHeight + 3.88, GATE.z + .14)
  scene.add(gateSign)
  for (const side of [-1, 1]) {
    wood.add(GATE.x + side * 1.22, gateHeight + 4.40, GATE.z + .14, .085, .52, .085, '#6d4a3f')
    bench(-8 + side * 4.52, 35.8, side * .60)
    lantern(-8 + side * 3.7, 32.6, 1.72)
    for (let i = 0; i < 7; i += 1) bed(-8 + side * (3.2 + (i % 2) * .56), 33.0 + i * 2.64, 1.15, 12, true)
  }

  // Stargazing inlay, layered garden terrace, and wooden pergola.
  const o = OBSERVATORY
  const oy = terrainHeight(o.x, o.z)
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.54, 3.67, .17, 24), materials.stone)
  ring.position.set(o.x, oy - .018, o.z)
  ring.receiveShadow = true
  scene.add(ring)
  const disc = makeCelestialInlay()
  disc.position.set(o.x, oy + .077, o.z)
  scene.add(disc)
  const telescope = findFixture(o.x + 1.65, o.z - 2.05, 1.96, 1.49)
  if (telescope) {
    const tx = telescope.x - .24, tz = telescope.z + .10, ty = groundHeight(tx, tz)
    for (const a of [0, 2.094, 4.188]) wood.beam([tx + Math.sin(a) * .57, ty + .07, tz + Math.cos(a) * .57], [tx, ty + 1.05, tz], .097, .10, '#7b5c3c')
    wood.beam([tx - .49, ty + 1.12, tz + .29], [tx + .95, ty + 1.94, tz - .59], .29, .32, '#c89c56')
    wood.beam([tx + .67, ty + 1.78, tz - .43], [tx + 1.03, ty + 1.99, tz - .64], .39, .39, '#ddbb78')
    trim.add(tx + 1.02, ty + 1.97, tz - .64, .21, .21, .24, '#66a0a6', .3, 'crystal')
    obstacles.push(telescope)
  }
  bench(o.x - 2.38, o.z + 1.9, .42)
  lantern(o.x + 1.76, o.z + 3.55, 1.18)
  lantern(o.x - 1.4, o.z - 2.6, 1.02)
  cherry(o.x - 5.7, o.z + 5, 1.96, false, true)

  const p = findFixture(PERGOLA.x + 3, PERGOLA.z + .8, 5.06, 4.46, 0, 6)
  if (p) {
    floralArch(p.x, p.z - 1.62, 4.14, 3.68)
    floralArch(p.x, p.z + 1.62, 4.14, 3.68)
    for (let i = 0; i < 5; i += 1) wood.add(p.x - 1.82 + i * .90, terrainHeight(p.x, p.z) + 3.62, p.z, .15, .17, 3.78, '#815644')
    bench(p.x - .72, p.z + .22, .5)
  }
  for (let i = 0; i < 14; i += 1) {
    const angle = i * Math.PI * 2 / 14
    bed(-40 + Math.cos(angle) * 6.2, 9.4 + Math.sin(angle) * 5.0, 1.6, 17, true)
  }
  for (let i = 0; i < 17; i += 1) {
    const x = -53 + i * 1.46
    const z = 21.7 + Math.sin(i * .28) * 1.67
    bed(x, z, 1.06, 12, true)
    if (i % 5 === 0) lantern(x, z - .76, .92)
  }

  // A lake dock sits beside the eastern trail, with room to reach the rail.
  for (let i = 0; i < 21; i += 1) wood.add(59.2 - i * .25, .64, 28.2, .24, .20, 2.48, pick(WOOD))
  for (const x of [54.3, 56.8, 59.2]) for (const z of [27.0, 29.4]) wood.add(x, .56, z, .19, 1.75, .19, '#78513f')
  mountedLantern(54.6, 27.45, .84, .69)

  const overlook = WATERFALL_LOOKOUT
  for (let i = 0; i < 9; i += 1) {
    const angle = -.91 + i * .235
    const x = overlook.x + Math.cos(angle) * 2.1, z = overlook.z + Math.sin(angle) * 3.0
    if (!onLake(x, z) && !nearTravelSurface(x, z, .73)) stone.add(x, terrainHeight(x, z) + .25, z, .91, .57, .81, pick(STONE), -angle)
  }
  bench(overlook.x - 1.53, overlook.z + .22, -Math.PI * .50)
  lantern(overlook.x + 1.1, overlook.z + 2.55, 1.36)
  lantern(overlook.x + 1.04, overlook.z - 2.57, 1.36)
  bed(overlook.x - 1.68, overlook.z + 2.7, 1.25, 17, true)
  bed(overlook.x - 2.05, overlook.z - 2.7, 1.25, 12, true)
  trailSign('Waterfall terrace', overlook.x - 1.8, overlook.z - 2.1, .15)

  const composedTrees = [[-14.5, 39, 1.48], [-2.7, 41.2, 1.43], [-15.5, 32.8, 1.29], [-1.5, 32.5, 1.18], [-21, 3.6, 1.24], [6.6, 9.4, .95], [-30.2, 11, .98], [-58.5, 24, 1.15], [-50, 7, 1.07], [20, 40, 1.45], [50, 40, 1.29], [72, 23, 1.42], [60, 14.2, 1.14], [-18, -43, 1.38], [-9, -32, 1.25], [4, -56, 1.24], [65, -70, 1.38], [-47, -27, 1.31]]
  for (const [x, z, size] of composedTrees) if (!onLake(x, z)) cherry(x, z, size, random() < .22, false, undefined, true)
  for (let i = 0; i < 321; i += 1) {
    const x = -70 + random() * 163
    const z = -92 + random() * 153
    if (z > 52.5) continue
    if (onLake(x, z) || nearestTrail(x, z, 1.0) || acrossBridge(x, z)) continue
    if (Math.hypot(x - 62.4, z - 31.9) < 4.6) continue
    if (Math.hypot(x - HEART.x, z - HEART.z) < 14.4 || Math.hypot(x - o.x, z - o.z) < 9 || Math.hypot(x - (p ?? PERGOLA).x, z - (p ?? PERGOLA).z) < 6.5 || Math.hypot(x + 40, z - 9) < 7.4) continue
    if (z > -9 && z < 34 && Math.abs(x + 8) < 10.2) continue
    if (BUILDINGS.some((room) => Math.abs(x - room.x) < room.width / 2 + 3.6 && Math.abs(z - room.z) < room.depth / 2 + 4.9)) continue
    if (obstacles.some((trunk) => Math.hypot(x - trunk.x, z - trunk.z) < 3.9)) continue
    const size = .66 + random() * .68
    if (i % 9 === 0) {
      if (!treeFits(x, z, size * 1.65 + .12, size)) continue
      trees.fir(x, terrainHeight(x, z), z, size)
      obstacles.push({ x, z, width: .45 * size, depth: .45 * size, height: 4.25 * size })
    } else cherry(x, z, size, random() < .21)
  }
  for (let i = 0; i < 182; i += 1) {
    const x = -56 + random() * 132
    const z = -67 + random() * 120
    if (onLake(x, z) || onHeartIsland(x, z) || BUILDINGS.some((room) => Math.abs(x - room.x) < room.width / 2 + .7 && Math.abs(z - room.z) < room.depth / 2 + .9)) continue
    bed(x, z, 1.15, 4)
  }
  treeLedges.forEach(({ x, y, z, size }, index) => cherry(x, z, size, index % 3 === 2, false, y))

  for (const [text, x, z, yaw] of [['Rose Terrace', -24, 11.4, .44], ['Memory Road', 3, -.6, -.50], ['Heart Garden', 12.6, -8.4, -.78], ['Stargazing', -23, 30.2, .75]] as const) {
    trailSign(text, x, z, yaw)
  }

  const clouds = new Blocks()
  for (let cluster = 0; cluster < 13; cluster += 1) {
    const x = (random() - .5) * 320
    const y = 35 + random() * 31
    const z = -111 - random() * 112
    for (let i = 0; i < 6; i += 1) clouds.add(x + i * 2.85, y + (random() - .5) * 1.7, z + random() * 4.5, 4.3 + random() * 5.5, .12 + random() * .41, 2.6 + random() * 2.2, pick(['#ffc3b3', '#f7b2be', '#efaaa9', '#e6a1b9']))
  }

  // A few drifting blossoms on the still edges of the lake.
  const floating = new THREE.InstancedMesh(new THREE.BoxGeometry(.19, .025, .14), new THREE.MeshBasicMaterial({ color: '#ffc0c2' }), 100)
  const petals = Array.from({ length: 100 }, (_, i) => ({ p: LAKE_OUTLINE[Math.floor(i * LAKE_OUTLINE.length / 100)], phase: random() * 7, offset: random() * .85 }))
  for (const [x, z, size] of [[-69, 76.4, .91], [-52, 77.1, .78], [-37, 76.1, 1.03], [-7, 77.5, .73], [12, 76.3, .89], [29, 77.3, 1.09], [51, 76.1, .93], [71, 76.6, .77]]) {
    cherry(x, z, size)
  }
  const pose = new THREE.Object3D()
  scene.add(floating)
  floating.frustumCulled = false
  function updatePetals(time: number, density: number) {
    floating.count = Math.floor(petals.length * density)
    for (let i = 0; i < floating.count; i += 1) {
      const { p: point, phase, offset } = petals[i]
      pose.position.set(point.x + Math.sin(time * .35 + phase) * .6 + offset, .091, point.z + Math.cos(time * .33 + phase) * .52)
      pose.rotation.y = time * .19 + phase
      pose.updateMatrix()
      floating.setMatrixAt(i, pose.matrix)
    }
    floating.instanceMatrix.needsUpdate = true
  }

  return {
    lantern,
    finish() {
      stone.build(scene, materials)
      wood.build(scene, materials)
      leaves.build(scene, materials, true)
      trim.build(scene, materials, false)
      glow.build(scene, new THREE.MeshBasicMaterial({ toneMapped: false }), false)
      const haloPositions = new THREE.BufferGeometry().setFromPoints(bulbs)
      const lanternGlow = new THREE.PointsMaterial({ map: makeGlowTexture(), color: '#ffba65', size: 2.25, opacity: .63, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
      scene.add(new THREE.Points(haloPositions, lanternGlow))
      const gardenDetail = detail.build(scene, materials, false)
      const treeRender = trees.finish()
      treeRender.treeDetails.add(...gardenDetail.children)
      gardenDetail.removeFromParent()
      return { lanterns: bulbs, lanternGlow, archBeam: gate.build(scene, materials), clouds: clouds.build(scene, materials, false), updatePetals, ...treeRender }
    },
  }
}

function makeCelestialInlay() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.translate(128, 128)
  ctx.fillStyle = '#404560'
  ctx.beginPath(); ctx.arc(0, 0, 122, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#efc986'
  for (const r of [113, 107, 55, 22]) {
    ctx.lineWidth = r === 113 ? 3 : 1
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke()
  }
  for (let i = 0; i < 32; i += 1) {
    const a = i * Math.PI / 16
    const r = i % 4 ? 69 + i % 7 * 4 : 42
    const x = Math.sin(a) * r
    const y = Math.cos(a) * r
    ctx.fillStyle = i % 4 ? '#ebbd81' : '#fff0b6'
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3)
    if (i % 4 === 0) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * 52, Math.cos(a) * 52); ctx.stroke()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 6.7), new THREE.MeshStandardMaterial({ map: texture, transparent: true, depthWrite: false, roughness: .82 }))
  pad.rotation.x = -Math.PI / 2
  return pad
}
