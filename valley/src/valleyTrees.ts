import * as THREE from 'three'
import { onLake, terrainHeight, WATER_LEVEL } from './valleyMap'
import type { BirdPerch } from './valleyBirds'
import type { SurfaceWeather, VoxelMaterials } from './voxelMaterials'
import { Blocks, randomSource } from './voxelModels'

const TURN = Math.PI * 2
const SPIRAL = Math.PI * (3 - Math.sqrt(5))
const UP = new THREE.Vector3(0, 1, 0)
const SAKURA = ['#9a416a', '#b96185', '#e18eac', '#f6aec9', '#ffcede']
const IVORY = ['#92728a', '#c29aa9', '#e5c8d0', '#ffe4e2', '#fff1e5']
const FIR = ['#354f3b', '#456043', '#56764b', '#6b8752', '#789057']

type WoodVertex = [x: number, y: number, z: number, radius: number]
type WoodBatch = { positions: number[]; colors: number[]; uvs: number[]; faces: number[] }
interface SpringPetal { point: THREE.Vector3; floor: number; phase: number; speed: number; size: number; color: THREE.Color }

function addWood(batch: WoodBatch, path: WoodVertex[], tint: THREE.Color, sides: number) {
  const start = batch.positions.length / 3
  const points = path.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const axis = new THREE.Vector3(), right = new THREE.Vector3(), front = new THREE.Vector3()
  const ref = Math.abs(points.at(-1)!.clone().sub(points[0]).normalize().y) < .75 ? UP : new THREE.Vector3(0, 0, 1)
  const facet = new THREE.Color()
  const last = path.length - 1
  for (let joint = 0; joint <= last; joint += 1) {
    const [x, y, z, radius] = path[joint]
    axis.subVectors(points[Math.min(last, joint + 1)], points[Math.max(0, joint - 1)]).normalize()
    right.crossVectors(ref, axis).normalize()
    front.crossVectors(axis, right)
    for (let side = 0; side < sides; side += 1) {
      const angle = side * TURN / sides
      const ridge = radius * (1 + .11 * Math.sin(side * 4.32) + .065 * Math.cos(joint + side * 2.52))
      const u = Math.cos(angle) * ridge, v = Math.sin(angle) * ridge
      batch.positions.push(x + u * right.x + v * front.x, y + u * right.y + v * front.y, z + u * right.z + v * front.z)
      facet.copy(tint).multiplyScalar(.89 + .11 * joint / last + .13 * Math.sin(side * 3.12 + 1))
      batch.colors.push(facet.r, facet.g, facet.b)
      batch.uvs.push(.15 + .7 * side / sides, .15 + .7 * joint / last)
      const next = (side + 1) % sides
      const a = start + joint * sides + side
      const b = start + joint * sides + next
      if (joint < last) batch.faces.push(a, b, a + sides, b, b + sides, a + sides)
      if (joint === last && side >= 1 && side < sides - 1) batch.faces.push(start + joint * sides, a, b)
    }
  }
}

function blossomGeometry() {
  const positions = [0, .13, 0]
  const colors = [1, .67, .32]
  const uv = [.5, .5]
  const faces: number[] = []
  for (let petal = 0; petal < 5; petal += 1) {
    const origin = petal * TURN / 5
    for (const [angle, radius, lift] of [[-.63, .24, .02], [-.42, .83, .04], [-.18, 1, .14], [.18, 1, .14], [.42, .83, .04]]) {
      const x = Math.cos(origin + angle) * radius
      const z = Math.sin(origin + angle) * radius
      positions.push(x, lift, z)
      uv.push(.5 + x * .42, .5 + z * .42)
      colors.push(1, .82 + radius * .15, .79 + radius * .17)
    }
  }
  for (let side = 1; side <= 25; side += 1) faces.push(0, side % 25 + 1, side)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

function movingLeaves(base: THREE.MeshStandardMaterial, time: { value: number }, weather: SurfaceWeather, bloom = false) {
  const material = base.clone()
  material.vertexColors = bloom
  material.side = bloom ? THREE.DoubleSide : THREE.FrontSide
  material.customProgramCacheKey = () => 'valley-tree-wind'
  material.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer)
    shader.uniforms.crownClock = time
    shader.uniforms.crownRain = weather.wet
    shader.vertexShader = `uniform float crownClock; uniform float crownRain;\n${shader.vertexShader}`.replace('#include <project_vertex>', `
      #include <project_vertex>
      vec3 crownPoint = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      float gust = sin(crownClock * 1.28 + dot(crownPoint.xz, vec2(.14, .109)));
      float flutter = sin(crownClock * 2.9 + crownPoint.y * 1.65 + crownPoint.z * .43);
      float wind = (.072 + crownRain * .16) * smoothstep(0.0, .55, crownClock);
      vec3 sway = wind * vec3(gust + .20 * flutter, .27 * flutter, .51 * gust);
      mvPosition += viewMatrix * vec4(sway, 0.0);
      gl_Position = projectionMatrix * mvPosition;
    `)
  }
  return material
}

export function buildTrees(scene: THREE.Scene, materials: VoxelMaterials, time: { value: number }, weather: SurfaceWeather) {
  const crowns = new Blocks('leaves', 24, new THREE.DodecahedronGeometry(.72))
  const needles = new Blocks('leaves', 24, new THREE.CylinderGeometry(.22, .76, 1, 7))
  const blossoms = new Blocks('leaves', 18, blossomGeometry())
  const wood = new Map<string, WoodBatch>()
  const perches: BirdPerch[] = []
  const springPetals: SpringPetal[] = []

  function woodAt(x: number, z: number) {
    const key = `${Math.floor(x / 24)}:${Math.floor(z / 24)}`
    let batch = wood.get(key)
    if (!batch) {
      batch = { positions: [], colors: [], uvs: [], faces: [] }
      wood.set(key, batch)
    }
    return batch
  }

  function cherry(x: number, y: number, z: number, size: number, trunk: number, ivory: boolean, ancient: boolean, perched: boolean, ledge: boolean) {
    const random = randomSource(Math.imul(Math.round(x * 81), 28109) ^ Math.imul(Math.round(z * 97), 59399))
    const palette = (ivory ? IVORY : SAKURA).map((color) => new THREE.Color(color))
    const bark = new THREE.Color(ancient ? '#715047' : '#805b53').offsetHSL((random() - .5) * .042, 0, (random() - .5) * .075)
    const batch = woodAt(x, z)
    const height = size * (4.16 + random() * 1.36)
    const reach = size * (1.82 + random() * .84) * (ancient ? 1.24 : 1)
    const yaw = random() * TURN
    const lean = (random() - .28) * size
    const leanX = Math.cos(yaw) * lean, leanZ = Math.sin(yaw) * lean
    const stem = (t: number) => new THREE.Vector3(x + leanX * t ** 1.5, y + height * t, z + leanZ * t ** 1.5)
    const radius = trunk * .47
    addWood(batch, [[x, y - .28 * size, z, radius * 1.28], [x, y + .30 * size, z, radius * 1.02],
      [x + leanX * .19, y + height * .36, z + leanZ * .19, radius * .79],
      [x + leanX * .51, y + height * .63, z + leanZ * .51, radius * .55],
      [x + leanX, y + height * .97, z + leanZ, .04 * size]], bark, 8)

    const rootCount = ancient ? 7 : 4
    for (let index = 0; index < rootCount; index += 1) {
      const angle = yaw + index * TURN / rootCount + random() * .39
      const spread = trunk * (1.25 + random() * .74)
      const dx = Math.cos(angle) * spread, dz = Math.sin(angle) * spread
      const soil = (t: number) => ledge ? y : terrainHeight(x + dx * t, z + dz * t)
      const rootTint = bark.clone().lerp(new THREE.Color('#6d684c'), .19 + random() * .20)
      addWood(batch, [[x, y + radius * .86, z, radius * .65], [x + dx * .47, soil(.47) + radius * .28, z + dz * .47, radius * .36],
        [x + dx, soil(1) - .04, z + dz, .033 * size]], rootTint, 5)
    }

    const canopy: THREE.Box3[] = []
    const lanternBranches: THREE.Vector3[] = []
    const branches = ancient ? 9 : 6
    for (let index = 0; index < branches; index += 1) {
      const angle = yaw + index * SPIRAL + (random() - .5) * .49
      const direction = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
      const spread = reach * (.56 + random() * .66)
      const start = stem(.34 + index / branches * .30)
      const rise = height * (.79 + random() * .36)
      const tip = new THREE.Vector3(x + leanX + direction.x * spread, y + rise, z + leanZ + direction.z * spread)
      const elbow = start.clone().lerp(tip, .49)
      elbow.y -= size * (.22 + random() * .35)
      const fork = elbow.clone().lerp(tip, .61)
      const bend = (random() > .5 ? 1 : -1) * size
      const twig = tip.clone().lerp(fork, .27).add(new THREE.Vector3(-direction.z * bend * .73, .23 * size, direction.x * bend * .73))
      const limb = radius * (.52 + random() * .14)
      addWood(batch, [[...start.toArray(), limb], [...elbow.toArray(), limb * .66], [...fork.toArray(), limb * .39], [...tip.toArray(), size * .035]], bark, 6)
      addWood(batch, [[...elbow.toArray(), limb * .41], [...fork.clone().lerp(twig, .53).toArray(), limb * .22], [...twig.toArray(), size * .026]], bark, 5)

      if ((perched || ancient) && (index === 1 || (ancient && index === 4))) {
        perches.push({ x: elbow.x, y: elbow.y + limb * .64, z: elbow.z, heading: Math.PI / 2 - angle })
      }
      if (ancient && index % 2 === 0) lanternBranches.push(elbow.clone().lerp(fork, .67))

      const puff = size * (.66 + random() * .47)
      const box = new THREE.Box3()
      const clumps = ancient ? 9 : 7
      for (let clump = 0; clump < clumps; clump += 1) {
        const a = angle + clump * SPIRAL
        const distance = puff * Math.sqrt(clump / clumps) * (1.05 + random() * .42)
        const center = (clump % 3 === 2 ? twig : tip).clone().add(new THREE.Vector3(Math.cos(a) * distance,
          puff * (.15 + random() * .54 - (clump % 3 === 2 ? .34 : 0)), Math.sin(a) * distance))
        const width = puff * (.73 + random() * .66)
        const depth = width * (.79 + random() * .29)
        const thickness = width * (.48 + random() * .31)
        const color = palette[clump % 3 === 2 ? 1 : 2 + clump % 3].clone().lerp(palette[random() < .4 ? 0 : 4], random() * .31)
        crowns.add(center.x, center.y, center.z, width, thickness, depth, color, a)
        const envelope = new THREE.Vector3(Math.max(width, depth) * .73, thickness * .72, Math.max(width, depth) * .73)
        box.expandByPoint(center.clone().sub(envelope)).expandByPoint(center.clone().add(envelope))

        if (clump === 4 || clump === 5) {
          const bud = center.clone().add(new THREE.Vector3(Math.cos(a) * width * .56, thickness * (clump === 4 ? .30 : -.24), Math.sin(a) * depth * .56))
          crowns.add(bud.x, bud.y, bud.z, width * .54, thickness * .66, depth * .51, palette[clump === 4 ? 3 : 2], a + .41)
          const edge = new THREE.Vector3(width * .43, thickness * .48, depth * .43)
          box.expandByPoint(bud.clone().sub(edge)).expandByPoint(bud.clone().add(edge))
        }

        for (let bloom = 0; bloom < (ancient ? 5 : 3); bloom += 1) {
          const heading = a + bloom * SPIRAL + random() * .85
          const lift = -.25 + random() * 1.15
          const normal = new THREE.Vector3(Math.cos(heading), lift, Math.sin(heading)).normalize()
          const bloomPoint = center.clone().add(new THREE.Vector3(normal.x * width * .65, normal.y * thickness * .65, normal.z * depth * .65))
          const rotation = new THREE.Quaternion().setFromUnitVectors(UP, normal)
          rotation.multiply(new THREE.Quaternion().setFromAxisAngle(UP, random() * TURN))
          const flower = puff * (.088 + random() * .109)
          blossoms.add(bloomPoint.x, bloomPoint.y, bloomPoint.z, flower, flower, flower, palette[bloom % 3 === 0 ? 3 : 4], rotation)
        }
      }
      if (ancient && index % 2 === 1) {
        const drape = tip.clone().addScaledVector(direction, .30 * size)
        drape.y -= .73 * size
        addWood(batch, [[...tip.toArray(), size * .043], [...tip.clone().lerp(drape, .4).toArray(), size * .027], [...drape.toArray(), size * .018]], bark, 5)
        for (let bud = 0; bud < 4; bud += 1) {
          const point = tip.clone().lerp(drape, .4 + bud * .22)
          const extent = size * (.35 - bud * .042)
          const across = Math.sin(bud * SPIRAL) * extent
          point.add(new THREE.Vector3(-direction.z * across, 0, direction.x * across))
          crowns.add(point.x, point.y, point.z, extent * 1.25, extent, extent * 1.33, palette[bud % 2 + 2], angle + bud)
          box.expandByPoint(point.clone().addScalar(extent)).expandByPoint(point.clone().addScalar(-extent))
        }
      }
      canopy.push(box)

      if (index % (ancient ? 1 : 2) === 0) {
        springPetals.push({ point: tip.clone().lerp(elbow, .22), floor: onLake(tip.x, tip.z) ? WATER_LEVEL : terrainHeight(tip.x, tip.z),
          color: palette[index % 2 + 3], phase: random(), speed: .32 + random() * .39, size: .09 + random() * .085 })
      }
    }
    return { height, canopy, lanternBranches }
  }

  function fir(x: number, y: number, z: number, size: number) {
    const random = randomSource(Math.imul(Math.round(x * 101), 27109) ^ Math.imul(Math.round(z * 57), 41099))
    const height = size * (4.25 + random() * .7)
    const lean = (random() - .5) * size * .65
    addWood(woodAt(x, z), [[x, y - .16, z, size * .217], [x, y + size * .75, z, size * .175],
      [x + lean * .4, y + height * .53, z, size * .115], [x + lean, y + height * .94, z, size * .022]], new THREE.Color('#745748'), 7)
    const yaw = random() * TURN
    for (let layer = 0; layer < 6; layer += 1) {
      const t = layer / 5
      const spread = size * (1.63 - 1.23 * t)
      const top = y + height * (.31 + .58 * t)
      needles.add(x + lean * t, top, z, spread, size * (1.29 - .22 * t), spread, FIR[Math.min(4, layer)], yaw + t * 3.1)
      if (layer >= 4) continue
      for (let bough = 0; bough < 4; bough += 1) {
        const angle = yaw + bough * TURN / 4 + t * 4.8
        needles.add(x + lean * t + Math.cos(angle) * spread * .43, top - .26 * size, z + Math.sin(angle) * spread * .43,
          spread * .66, size * .64, spread * .62, FIR[layer], angle)
      }
    }
  }

  function finish() {
    const bark = materials.bark.clone()
    bark.vertexColors = true
    bark.onBeforeCompile = materials.bark.onBeforeCompile
    bark.customProgramCacheKey = materials.bark.customProgramCacheKey
    for (const { positions, colors, faces, uvs } of wood.values()) {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
      geometry.setIndex(faces)
      geometry.computeVertexNormals()
      const mesh = new THREE.Mesh(geometry, bark)
      mesh.name = 'Tree trunks and limbs'
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
    wood.clear()
    const foliage = movingLeaves(materials.leaves, time, weather)
    crowns.build(scene, foliage).name = 'Cherry blossom canopies'
    needles.build(scene, foliage).name = 'Evergreen boughs'
    const detail = blossoms.build(scene, movingLeaves(materials.leaves, time, weather, true), false)
    detail.name = 'Individual cherry blossoms'
    return { treeDetails: detail, birdPerches: perches, fallingBlossoms: fallingBlossoms(scene, springPetals) }
  }

  return { cherry, fir, finish }
}

function fallingBlossoms(scene: THREE.Scene, petals: SpringPetal[]) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, .12, 0, 0, 0, -.7, -.54, 0, .24, -.3, .14, .67, .3, .14, .67, .54, 0, .24], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 1])
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), petals.length)
  mesh.name = 'Falling cherry petals'
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  const pose = new THREE.Object3D()
  return (time: number, density: number, eye: THREE.Vector3, wind: number) => {
    let active = 0
    for (const { point, floor, phase, speed, size, color } of petals) {
      if (phase > density || point.distanceToSquared(eye) > 46 ** 2) continue
      const drop = Math.max(.55, point.y - floor)
      const progress = (phase + time * speed / drop) % 1
      const flutter = time * 1.4 + phase * TURN
      const scale = size * Math.min(1, progress * 13, (1 - progress) * 11)
      pose.position.set(point.x + progress * (1.75 + wind) + Math.cos(flutter) * .45,
        point.y - progress * drop, point.z + Math.sin(flutter * .61) * .57 + progress * .9)
      pose.rotation.set(flutter * .81, flutter * .37, Math.sin(flutter * .91) * 1.16)
      pose.scale.setScalar(scale)
      pose.updateMatrix()
      mesh.setColorAt(active, color)
      mesh.setMatrixAt(active++, pose.matrix)
    }
    mesh.count = active
    if (active) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
  }
}
