import * as THREE from 'three'
import { makeDeck } from './valleyDeck'
import type { Obstacle } from './valleyEstate'
import { acrossBridge, HEART, HEART_OUTLINE, onHeartIsland, PROMENADE, promenadeRise, promenadeWidth, promenadeZ, roomCeilingHeight, roomElevation, terrainHeight, WATER_LEVEL, type RoomSite } from './valleyMap'
import type { VoxelMaterials } from './voxelMaterials'
import { Blocks, makeSignBoard, randomSource } from './voxelModels'

const IVORY = '#e5c9af'
const LIMESTONE = ['#d8b59f', '#dfc5aa', '#e7ceba', '#c9a098', '#f0d9ba']
const ROSE_STONE = '#a86d76'
const COPPER = '#d79b75'
const WALNUT = '#71473e'
const HEDGES = ['#566b4d', '#627b50', '#769053', '#829659']
const ROSES = ['#ef9eb4', '#f8bccb', '#cf718e', '#ffdfd3', '#d05d7b', '#f9b6ac']

interface GardenFixtures {
  lantern: (x: number, z: number, height?: number) => void
  bench: (x: number, z: number, angle?: number, y?: number) => void
  flower: (x: number, y: number, z: number, size: number, color: string, rose?: boolean) => void
}

export function buildPromiseGarden(scene: THREE.Scene, materials: VoxelMaterials, obstacles: Obstacle[], fixtures: GardenFixtures) {
  const ground = terrainHeight(HEART.x, HEART.z)
  const stone = new Blocks('stone')
  const shrubs = new Blocks('leaves')
  const accents = new Blocks()
  const random = randomSource(82329)
  const { flower } = fixtures
  const paved = new Set<string>()

  for (let i = 0; i < HEART_OUTLINE.length; i += 1) {
    const a = HEART_OUTLINE[i], b = HEART_OUTLINE[(i + 1) % HEART_OUTLINE.length]
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2
    if (length < .08 || acrossBridge(x, z) || (Math.abs(z - promenadeZ(x)) < 2.66 && Math.abs(x - HEART.x) > 9)) continue
    const angle = Math.atan2(-dz, dx)
    stone.add(x, WATER_LEVEL + .20, z, length + .12, .51, .48, i % 3 === 0 ? '#9d8180' : '#a99185', angle)
    stone.add(x, ground - .235, z, length + .10, .28, .61, i % 3 === 0 ? '#c19b8c' : '#cfaa94', angle)
    if (i % 5 !== 0 || Math.abs(z - promenadeZ(x)) < 3.18) continue
    const px = HEART.x + (x - HEART.x) * .90, pz = HEART.z + (z - HEART.z) * .90
    if (!onHeartIsland(px, pz) || acrossBridge(px, pz) || (Math.abs(px - HEART.x) < 4.25 && pz > -5.68 && pz < .60)) continue
    shrubs.add(px, ground + .16, pz, .50, .31, .42, HEDGES[i % 4], angle)
    flower(px, ground + .22, pz, .23 + random() * .15, ROSES[i % ROSES.length], true)
  }

  const promenade = makeDeck(materials.stone, '#d8b3a0', 72, (t, side) => {
    const x = PROMENADE.west.x + t * (PROMENADE.east.x - PROMENADE.west.x)
    const slope = (promenadeZ(x + .06) - promenadeZ(x - .06)) / .12
    const offset = side * promenadeWidth(x) / (2 * Math.hypot(1, slope))
    return [x + slope * offset, ground + promenadeRise(x) + .012, promenadeZ(x) - offset]
  })
  promenade.name = 'Pavilion promenade deck'
  scene.add(promenade)
  const steps = 24, length = (PROMENADE.east.x - PROMENADE.west.x) / steps
  for (let i = 0; i < steps; i += 1) {
    const x = PROMENADE.west.x + (i + .5) * length, z = promenadeZ(x)
    const width = promenadeWidth(x)
    const y = ground + promenadeRise(x)
    const tilt = Math.atan2(promenadeZ(x - .1) - promenadeZ(x + .1), .2)
    for (const side of [-1, 1]) {
      stone.add(x, y + .016, z + side * (width / 2 - .105), length - .013, .046, .17, ROSE_STONE, tilt)
      if (i % 4 === 1) accents.add(x, y + .019, z + side * (width / 2 - .34), .13, .018, .13, '#ac7964', Math.PI / 4)
    }
  }

  function layTile(x: number, z: number, size: number, color: string) {
    const key = `${x}:${z}`
    if (paved.has(key) || !onHeartIsland(x, z) || acrossBridge(x, z)) return
    if (x > PROMENADE.west.x && x < PROMENADE.east.x && Math.abs(z - promenadeZ(x)) < 2.32) return
    stone.add(x, ground + .040, z, size - .022, .051, size - .022, color)
    paved.add(key)
  }

  // The fountain court and two side paths meet the promenade without intruding on its clear width.
  for (let iz = -31; iz <= 7; iz += 1) for (let ix = 51; ix <= 101; ix += 1) {
    const x = ix * .5, z = iz * .5, dx = Math.abs(x - HEART.x)
    const fountainCourt = (dx / 3.15) ** 2 + ((z + 9.7) / 2.35) ** 2 <= 1
    const pavilionEntrance = dx < 2.15 && z >= -5.3 && z <= -4.34
    const sidePath = z <= -8.5 && z >= -13.75 && Math.abs(dx - (8.25 + Math.min(2.28, (-z - 8.5) * .79))) < 1.0
    const alcove = ((dx - 10.25) / 1.85) ** 2 + ((z + 12.5) / 1.65) ** 2 < 1
    const tipPath = z >= .45 && z <= 3.4 && dx <= .59
    const rearLanding = z >= .28 && z <= 1.2 && dx <= 3.25
    const pavilionSide = z >= -3.72 && z <= .66 && Math.abs(dx - (4.29 - .46 * Math.max(0, z + .76))) < .58
    if (fountainCourt || pavilionEntrance || sidePath || alcove || tipPath || rearLanding || pavilionSide) layTile(x, z, .5, LIMESTONE[(ix + iz * 3 + 105) % LIMESTONE.length])
  }

  function mosaic(x: number, z: number, radius: number) {
    const size = .14
    for (let row = -9; row <= 9; row += 1) for (let column = -10; column <= 10; column += 1) {
      const px = column / 10, pz = row / 9
      const px2 = px * px, pz2 = pz * pz
      if ((px2 + pz2 - .79) ** 3 - px2 * -pz * pz2 > 0) continue
      accents.add(x + column * radius * .093, ground + .070, z + (row + 1) * radius * .093, size * radius * .69, .018, size * radius * .69, (column + row) % 4 === 0 ? '#bb8183' : '#9c6375')
    }
  }
  mosaic(HEART.x, promenadeZ(HEART.x), 1.02)

  for (const side of [-1, 1]) {
    const x = HEART.x + side * 6.55, z = -12.40, rx = 2.45, rz = 2.89
    const angle = side * .22
    const cosine = Math.cos(angle), sine = Math.sin(angle)
    const ellipse = (a: number, r: number) => ({ x: x + r * (rx * Math.cos(a) * cosine + rz * Math.sin(a) * sine), z: z + r * (rz * Math.sin(a) * cosine - rx * Math.cos(a) * sine) })
    for (let i = 0; i < 24; i += 1) {
      const a = ellipse(i / 24 * Math.PI * 2, 1)
      const b = ellipse((i + 1) / 24 * Math.PI * 2, 1)
      const length = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(a.z - b.z, b.x - a.x)
      stone.add((a.x + b.x) / 2, ground + .085, (a.z + b.z) / 2, length + .055, .19, .24, '#c49e8d', yaw)
      stone.add((a.x + b.x) / 2, ground + .215, (a.z + b.z) / 2, length + .057, .09, .32, IVORY, yaw)
      const hedge = ellipse(i / 24 * Math.PI * 2, .86)
      shrubs.add(hedge.x, ground + .20, hedge.z, .57, .41, .56, HEDGES[i % HEDGES.length], yaw)
    }
    const earth = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .11, 28), new THREE.MeshLambertMaterial({ color: '#747950' }))
    earth.position.set(x, ground + .098, z)
    earth.rotation.y = angle
    earth.scale.set(rx * .95, 1, rz * .95)
    earth.receiveShadow = true
    scene.add(earth)
    for (let i = 0; i < 49; i += 1) {
      const bloom = ellipse(i * 2.39996, Math.sqrt((i + .45) / 49) * .80)
      const shade = i < 15 ? '#ffe0d0' : ROSES[(i * 3 + Math.floor(i / 5)) % ROSES.length]
      flower(bloom.x, ground + .17, bloom.z, .29 + (i % 6) * .026, shade, true)
    }
    // The low kerb is walkable at its edge. Keep the raised planting mass solid.
    obstacles.push({ x, z, width: 3.35, depth: 4.05 })
    fixtures.bench(HEART.x + side * 10.45, -12.63, side * .55 + Math.PI, ground + .068)
    obstacles.push({ x: HEART.x + side * 10.45, z: -12.63, width: 1.52, depth: .67 })
    fixtures.lantern(HEART.x + side * 11.95, -11.56, 1.19)
    fixtures.lantern(HEART.x + side * 2.91, -10.22, .93)
    obstacles.push({ x: HEART.x + side * 11.95, z: -11.56, width: .45, depth: .45 })
    obstacles.push({ x: HEART.x + side * 2.91, z: -10.22, width: .45, depth: .45 })
    for (let i = 0; i < 8; i += 1) {
      const px = HEART.x + side * (4.65 + .27 * i), pz = -3.77 - .07 * i
      if (!onHeartIsland(px, pz) || Math.abs(pz - promenadeZ(px)) < 2.55) continue
      shrubs.add(px, ground + .11, pz, .37, .24, .47, HEDGES[i % 4], .21)
      flower(px, ground + .17, pz, .29 + random() * .10, ROSES[(i + 2) % ROSES.length], true)
    }
    for (let i = 0; i < 8; i += 1) {
      const pz = 1.29 + i * .45, px = HEART.x + side * (2.96 - i * .322)
      if (!onHeartIsland(px, pz)) continue
      const tilt = side * Math.atan2(.45, -.322)
      stone.add(px, ground + .071, pz, .42, .15, .63, '#c8a08b', tilt)
      shrubs.add(px, ground + .185, pz, .41, .26, .47, HEDGES[i % 4], tilt)
      flower(px, ground + .23, pz, .23 + (i % 3) * .033, ROSES[(i + 1) % ROSES.length], true)
    }
  }

  const fountain = { x: HEART.x, z: -10.66 }
  const fountainRim = materials.stone.clone()
  fountainRim.color.set('#e9c8ae')
  const pool = materials.water.clone()
  pool.color.set('#6ac6cb')
  pool.onBeforeCompile = materials.water.onBeforeCompile
  pool.customProgramCacheKey = materials.water.customProgramCacheKey
  const tiers = [
    [1.10, 1.16, .22, .17, fountainRim], [1.01, 1.03, .055, .31, pool],
    [.21, .34, .39, .45, fountainRim], [.62, .40, .19, .68, fountainRim], [.46, .46, .040, .79, pool], [.075, .095, .30, .91, pool],
  ] as const
  for (const [top, bottom, height, y, material] of tiers) {
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 12), material)
    tier.position.set(fountain.x, ground + y, fountain.z)
    tier.castShadow = tier.receiveShadow = true
    scene.add(tier)
  }
  obstacles.push({ ...fountain, width: 2.02, depth: 1.91 })
  stone.build(scene, materials)
  shrubs.build(scene, materials)
  accents.build(scene, materials, false)
}

export function createPromisePavilion(scene: THREE.Scene, room: RoomSite, materials: VoxelMaterials, obstacles: Obstacle[]) {
  const { x, z, width, depth } = room
  const y = roomElevation(room)
  const timber = new Blocks('wood')
  const stone = new Blocks('stone')
  const living = new Blocks('leaves')
  const lanterns = new Blocks()
  const roof = new THREE.Group()
  const front = new THREE.Group()
  scene.add(roof, front)
  const random = randomSource(837)
  const entry = z - depth / 2
  const edge = z + depth / 2

  stone.add(x, y + .071, z, width + .32, .15, depth + .14, '#c19f8e')
  for (let row = 0; row < 7; row += 1) for (let col = -5; col <= 5; col += 1) {
    stone.add(x + col * .65, y + .147, entry + (row + .49) * (depth / 7), .63, .035, depth / 7 - .017, LIMESTONE[(row * 3 + col + 5) % LIMESTONE.length])
  }
  stone.add(x, y + .045, entry - .20, 4.1, .08, .51, IVORY)
  stone.add(x, y + .103, entry + .042, 4.08, .10, .40, '#cfaa9a')

  for (const side of [-1, 1]) {
    const px = x + side * 3.10
    for (const pz of [entry + 1.12, z + .18, edge - .32]) {
      stone.add(px, y + .28, pz, .75, .32, .75, IVORY)
      timber.add(px, y + 1.89, pz, .44, 3.06, .44, WALNUT)
      for (const h of [.60, 3.14, 3.41]) timber.add(px, y + h, pz, .60, .18, .59, h === 3.14 ? COPPER : '#98634e')
      obstacles.push({ x: px, z: pz, width: .72, depth: .72, height: 3.53 })
    }
    timber.beam([px, y + 3.52, entry + .25], [px, y + 3.52, edge - .17], .29, .31, WALNUT)
    timber.beam([px, y + 1.94, entry + 1.12], [px, y + 3.30, entry + 1.90], .18, .18, '#925e4e')
    timber.beam([px, y + 1.94, edge - .35], [px, y + 3.30, edge - 1.25], .18, .18, '#925e4e')
    stone.add(x + side * 2.28, y + .43, edge - .25, 1.12, .47, .26, '#bc9788')
    timber.add(x + side * 2.16, y + .67, edge - .25, 1.87, .12, .63, '#9b644f')
    obstacles.push({ x: x + side * 2.17, z: edge - .25, width: 1.65, depth: .58 })

    const planterX = x + side * 2.58, planterZ = entry + 1.51
    stone.add(planterX, y + .20, planterZ, .78, .39, .75, '#cc9b92')
    stone.add(planterX, y + .39, planterZ, .90, .13, .83, '#e6b8a2')
    for (let i = 0; i < 12; i += 1) {
      const a = i * 2.4, px = planterX + Math.cos(a) * (.1 + i * .024), pz = planterZ + Math.sin(a) * (.12 + i * .016)
      living.add(px, y + .53 + i % 3 * .08, pz, .28, .24, .25, HEDGES[i % 4], a)
      living.add(px, y + .66 + i % 3 * .08, pz, .20, .15, .21, ROSES[i % ROSES.length], a)
    }
    obstacles.push({ x: planterX, z: planterZ, width: .84, depth: .70 })
  }

  function arch(pz: number, w: number) {
    const cross = (a: number): THREE.Vector3Tuple => [x + Math.cos(a) * w, y + 2.21 + Math.sin(a) * 1.02, pz]
    timber.beam([x - 3.26, y + 3.56, pz], [x + 3.26, y + 3.56, pz], .29, .26, WALNUT)
    for (let i = 0; i < 15; i += 1) {
      const a = cross(i * Math.PI / 15), b = cross((i + 1) * Math.PI / 15)
      timber.beam(a, b, .24, .27, i % 3 === 0 ? '#b77e5f' : '#98624d')
      if (i % 4 !== 1) continue
      for (let petal = 0; petal < 3; petal += 1) {
        const px = a[0] + (random() - .5) * .27, py = a[1] + (random() - .19) * .31
        living.add(px, py, pz - .16, .27, .24, .26, HEDGES[(i + petal) % 4], petal * .71)
        living.add(px, py + .13, pz - .31, .16, .12, .17, ROSES[(i + petal) % ROSES.length], .37)
      }
    }
  }
  arch(entry + 1.12, 2.94)
  arch(edge - .32, 2.94)

  for (const side of [-1, 1]) {
    const px = x + side * 1.82, pz = entry + 1.13
    timber.add(px, y + 2.99, pz, .065, .54, .065, WALNUT)
    lanterns.add(px, y + 2.53, pz, .27, .33, .28, '#ffd29b')
    timber.add(px, y + 2.75, pz, .43, .10, .43, '#693f3a')
    timber.add(px, y + 2.32, pz, .40, .10, .41, '#693f3a')
    for (const dx of [-.149, .149]) for (const dz of [-.149, .149]) timber.add(px + dx, y + 2.53, pz + dz, .045, .37, .045, WALNUT)
  }

  const deskZ = edge - .71
  timber.add(x, y + .52, deskZ, 1.79, .70, .52, WALNUT)
  stone.add(x, y + .92, deskZ, 1.97, .15, .66, '#c28e80')
  stone.add(x, y + 1.013, deskZ - .06, .53, .040, .34, '#fff0d7', .14)
  lanterns.add(x + .054, y + 1.045, deskZ - .05, .13, .023, .11, '#eeb2bd', .14)
  obstacles.push({ x, z: deskZ, width: 1.87, depth: .64 })
  for (let i = -15; i <= 15; i += 1) {
    const ax = x + i * .109
    stone.add(ax, y + .174, z + .46, .106, .015, 2.72 - (Math.abs(i) % 3) * .02, i % 13 === 0 ? '#dbb18d' : i % 2 ? '#ae7081' : '#b57a8a')
  }

  const rings = [
    [4.50, roomCeilingHeight(room)], [4.38, 3.83], [4.07, 4.02], [3.73, 4.20], [3.13, 4.51], [2.43, 4.84], [1.68, 5.10], [1.06, 5.29],
  ] as const
  const clay = materials.roof.clone()
  clay.color.set('#aa5872')
  clay.flatShading = true
  clay.side = THREE.DoubleSide
  clay.onBeforeCompile = materials.roof.onBeforeCompile
  clay.customProgramCacheKey = materials.roof.customProgramCacheKey
  const roofTrim = new Blocks('wood')
  const compression = .748
  function eavePoint(x: number, z: number) {
    const spread = 1 + .75 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 3.1, 4.5)
    // Widen the bevels at the eaves while keeping the round profile at the cupola.
    return Math.abs(x) < Math.abs(z) ? [x * spread, z] : [x, z * spread]
  }
  function roofPoint(radius: number, height: number, angle: number): THREE.Vector3Tuple {
    const [dx, dz] = eavePoint(Math.sin(angle) * radius, Math.cos(angle) * radius)
    return [x + dx, y + height, z + dz * compression]
  }
  const shellGeometry = new THREE.LatheGeometry(rings.map(([radius, height]) => new THREE.Vector2(radius, height)), 8, Math.PI / 8)
  const positions = shellGeometry.attributes.position
  for (let i = 0; i < positions.count; i += 1) {
    const [dx, dz] = eavePoint(positions.getX(i), positions.getZ(i))
    positions.setXYZ(i, dx, positions.getY(i), dz * compression)
  }
  shellGeometry.computeVertexNormals()
  const shell = new THREE.Mesh(shellGeometry, clay)
  shell.position.set(x, y, z)
  shell.castShadow = shell.receiveShadow = true
  roof.add(shell)
  for (let i = 1; i < rings.length; i += 1) {
    const [r0, h0] = rings[i - 1], [r1, h1] = rings[i]
    for (let face = 0; face < 8; face += 1) {
      const a = Math.PI / 8 + face * Math.PI / 4
      const first = roofPoint(r0, h0, a)
      const second = roofPoint(r0, h0, a + Math.PI / 4)
      if (i === 1 || i === 4) roofTrim.beam(first, second, i === 1 ? .20 : .075, i === 1 ? .23 : .090, i === 1 ? '#85544c' : '#bf8574')
      roofTrim.beam(first, roofPoint(r1, h1, a), .073, .098, '#cc9278')
    }
  }
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(.81, 1.11, .39, 8), clay)
  cupola.position.set(x, y + 5.46, z)
  cupola.rotation.y = Math.PI / 8
  roof.add(cupola)
  const cupolaGlow = new Blocks()
  for (let i = 0; i < 8; i += 1) {
    const a = i * Math.PI / 4
    const px = x + Math.sin(a) * .63, pz = z + Math.cos(a) * .63
    cupolaGlow.add(px, y + 5.82, pz, .12, .39, .34, '#f6cf97', a + Math.PI / 2)
    roofTrim.add(x + Math.sin(a + .37) * .68, y + 5.82, z + Math.cos(a + .37) * .68, .127, .54, .127, WALNUT)
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.12, .86, .53, 8), clay)
  cap.position.set(x, y + 6.24, z)
  cap.rotation.y = Math.PI / 8
  cap.castShadow = true
  roof.add(cap)
  roofTrim.add(x, y + 6.62, z, .20, .40, .20, COPPER)
  roofTrim.add(x, y + 6.83, z, .23, .23, .22, COPPER, Math.PI / 4)
  roofTrim.build(roof, materials)
  const lit = new THREE.MeshBasicMaterial({ toneMapped: false })
  cupolaGlow.build(roof, lit, false)
  lanterns.build(scene, lit, false)
  timber.build(scene, materials)
  stone.build(scene, materials)
  living.build(scene, materials)

  const sign = makeSignBoard(room.title, room.glow, 3.7)
  sign.position.set(x, y + 3.52, entry + .93)
  front.add(sign)
  return { room, roof, front, leaves: [] as THREE.Group[] }
}
