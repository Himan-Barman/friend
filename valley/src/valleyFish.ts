import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { SPRING_POOL, springDepth, type Bathymetry, type SubmergedRock } from './valleyAquaticMap'
import { onLake, WATER_LEVEL } from './valleyMap'
import { randomSource } from './voxelModels'
import { applyWaterRefraction } from './waterRefraction'

const FISH = [
  { length: .77, height: .19, width: .13, speed: 1.25, turn: 2.96, depth: .59, size: .52, tail: 12.6, scales: ['#e6e8d7', '#f1ca7d', '#c5cce1', '#f2acd0'] },
  { length: 1.46, height: .39, width: .29, speed: .87, turn: 1.94, depth: 1.18, size: .68, tail: 7.1, scales: ['#fff3d7', '#ffc782', '#ffe3e7', '#ffede3'] },
  { length: 2.10, height: .55, width: .38, speed: .60, turn: 1.26, depth: 1.62, size: .84, tail: 4.8, scales: ['#fff1d9', '#ffce86', '#f9e4ee'] },
] as const

const POPULATION = [
  { x: 21.2, z: 24.45, type: 0, count: 10, range: 5.1 }, { x: 18.55, z: 26.3, type: 1, count: 6, range: 4.1 },
  { x: 11, z: 17, type: 0, count: 8, range: 5.3 }, { x: 49, z: 22, type: 0, count: 8, range: 7.4 },
  { x: 60, z: 12, type: 1, count: 6, range: 6.0 }, { x: 34, z: 7, type: 0, count: 7, range: 7.9 },
  { x: 21, z: -22, type: 0, count: 7, range: 6.7 }, { x: 54, z: -18, type: 1, count: 5, range: 7.2 },
  { x: 34, z: -52, type: 0, count: 7, range: 7.5 }, { x: 62, z: -52, type: 1, count: 4, range: 5.4 },
  { x: 27.4, z: 24.0, type: 2, count: 2, range: 8.0 }, { x: 34, z: -31, type: 2, count: 3, range: 11.0 },
  { x: SPRING_POOL.x, z: SPRING_POOL.z, type: 0, count: 5, range: 2.18, river: true },
]

interface SwimPose { x: number; y: number; z: number; heading: number }
export interface FishBody extends SwimPose {
  phase: number
  scale: number
  speed: number
  escape?: { heading: number; until: number }
}
export const fishClearance = (type: number, scale: number) => FISH[type].height * scale * 1.25
const SWIM_STEP = 1 / 16

function headingDifference(target: number, current: number) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current))
}

function makeSchool(site: typeof POPULATION[number], basin: Bathymetry, rocks: SubmergedRock[]) {
  const { type, x, z, count, range } = site
  const sense = FISH[type]
  const surface = site.river ? SPRING_POOL.level : WATER_LEVEL
  const getDepth = site.river ? springDepth : basin.depthAt
  const contains = site.river ? (px: number, pz: number) => springDepth(px, pz) > 0 : onLake
  const random = randomSource(Math.round(2027 + x * 39 + z * 117))
  const fish: FishBody[] = []
  const nearbyRocks = rocks.filter((rock) => Math.hypot(rock.x - x, rock.z - z) < range + 4.5)
  const clearance = type === 0 ? .14 : type === 1 ? .23 : .34
  function safe(px: number, pz: number, minimum = site.river ? .65 : sense.depth as number) {
    return getDepth(px, pz) > minimum && contains(px, pz) && !nearbyRocks.some((rock) => (rock.x - px) ** 2 + (rock.z - pz) ** 2 < (rock.radius + clearance) ** 2)
  }
  function safePose(px: number, pz: number, heading: number) {
    if (!safe(px, pz)) return false
    const dx = Math.cos(heading) * sense.length, dz = Math.sin(heading) * sense.length
    return safe(px + dx * .57, pz + dz * .57, sense.depth * .85) && safe(px - dx * .74, pz - dz * .74, sense.depth * .82)
  }
  const bearing = type === 2 ? Math.PI * .27 : z > 16 ? -1.75 : random() * 6.28
  for (let i = 0; i < count; i += 1) {
    for (let trial = 0; trial < 90; trial += 1) {
      const angle = 2.39996 * (i + trial), r = (.65 + Math.sqrt(i + 1) * .55) * (type + 1) ** .41 + trial * .05
      const px = x + Math.cos(angle) * r, pz = z + Math.sin(angle) * r
      const heading = bearing + (random() - .5) * (type ? 1.5 : .65) + Math.floor(trial / 8) * .55
      if (!safePose(px, pz, heading)) continue
      const depth = getDepth(px, pz)
      const scale = .82 + random() * .30
      fish.push({ x: px, z: pz, y: surface - Math.max(fishClearance(type, scale) + (site.river ? .11 : .067), Math.min(depth * .49, .48 + type * .45)), heading, phase: random() * 6.28, scale, speed: sense.speed * (.82 + random() * .31) })
      break
    }
  }

  function advance(animal: FishBody, course: number, heading: number, distance: number, keepHeading = false) {
    const nx = animal.x + Math.cos(course) * distance, nz = animal.z + Math.sin(course) * distance
    if (safePose(nx, nz, heading)) animal.heading = heading
    else if (!keepHeading || !safePose(nx, nz, animal.heading)) return false
    animal.x = nx
    animal.z = nz
    return true
  }

  function swimClear(animal: FishBody, time: number, dt: number) {
    const distance = animal.speed * dt * .76
    const escape = animal.escape
    if (escape && time < escape.until) {
      const turn = headingDifference(escape.heading, animal.heading)
      const heading = animal.heading + THREE.MathUtils.clamp(turn, -sense.turn * dt, sense.turn * dt)
      if (advance(animal, escape.heading, heading, distance, true)) return
    }

    // Find room to turn before trying to swim nose-first toward the school again.
    let best = -Infinity, course = animal.heading
    for (let i = 0; i < 12; i += 1) {
      const direction = animal.heading + Math.PI + i * Math.PI / 6
      const dx = Math.cos(direction), dz = Math.sin(direction)
      if (!safePose(animal.x + dx * distance, animal.z + dz * distance, animal.heading)) continue
      const near = safePose(animal.x + dx * .30, animal.z + dz * .30, animal.heading)
      const far = near && safePose(animal.x + dx * .72, animal.z + dz * .72, animal.heading)
      const score = Number(near) + Number(far) * 2 - i * .014
      if (score > best) { best = score; course = direction }
    }
    if (best === -Infinity) {
      const right = animal.heading + sense.turn * dt
      const left = animal.heading - sense.turn * dt
      if (safePose(animal.x, animal.z, right)) animal.heading = right
      else if (safePose(animal.x, animal.z, left)) animal.heading = left
      return
    }
    animal.escape = { heading: course, until: time + (best > 1 ? 1.05 : .42) }
    const turn = headingDifference(course, animal.heading)
    advance(animal, course, animal.heading + THREE.MathUtils.clamp(turn, -sense.turn * dt, sense.turn * dt), distance, true)
  }

  function step(time: number, dt: number) {
    const orbit = time * (.139 - type * .030) + x * .112
    const leadX = x + Math.cos(orbit) * range * .58 + Math.sin(orbit * .41) * range * .19
    const leadZ = z + Math.sin(orbit * .86) * range * .48 + Math.sin(orbit * 1.92) * range * .27
    for (const animal of fish) {
      const turn = time * (.43 + type * .034) + animal.phase
      let cx = 0, cz = 0, ax = 0, az = 0, sx = 0, sz = 0, group = 0
      for (const peer of fish) {
        if (peer === animal) continue
        const dx = peer.x - animal.x, dz = peer.z - animal.z, d = dx * dx + dz * dz
        if (d < .01 || d > (type ? 4.9 ** 2 : 3.55 ** 2)) continue
        cx += dx; cz += dz; ax += Math.cos(peer.heading); az += Math.sin(peer.heading); group += 1
        if (d < (type === 0 ? 1.04 : type === 1 ? 2.38 : 3.04) ** 2) { sx -= dx / d; sz -= dz / d }
      }
      const hx = Math.cos(animal.heading), hz = Math.sin(animal.heading)
      const spread = (type ? 1.44 : .63) * (1 + .49 * Math.sin(orbit * .68))
      const targetX = leadX + Math.cos(animal.phase) * spread
      const targetZ = leadZ + Math.sin(animal.phase * 1.7) * spread
      const rx = targetX - animal.x, rz = targetZ - animal.z
      const distance = Math.max(1.6, Math.hypot(rx, rz))
      const n = Math.max(1, group)
      let moveX = hx * .37 + rx / distance * .78 + sx * .84 + (ax * .39 + cx * .17) / n + Math.sin(turn) * .25
      let moveZ = hz * .37 + rz / distance * .78 + sz * .84 + (az * .39 + cz * .17) / n + Math.cos(turn * .91) * .25
      const lookAhead = sense.size + animal.speed * .68
      if (!safePose(animal.x + hx * lookAhead, animal.z + hz * lookAhead, animal.heading)) {
        const left = safePose(animal.x - hz * lookAhead, animal.z + hx * lookAhead, animal.heading + Math.PI * .5)
        const right = safePose(animal.x + hz * lookAhead, animal.z - hx * lookAhead, animal.heading - Math.PI * .5)
        const side = left && right ? Math.sign(moveZ * hx - moveX * hz) || 1 : left ? 1 : right ? -1 : 0
        moveX = -hz * side - hx * .18 + moveX * .16
        moveZ = hx * side - hz * .18 + moveZ * .16
      }
      const aim = Math.atan2(moveZ, moveX)
      const delta = headingDifference(aim, animal.heading)
      const heading = animal.heading + THREE.MathUtils.clamp(delta, -sense.turn * dt, sense.turn * dt)
      const speed = animal.speed * (.88 + Math.sin(turn * .71) * .15) * Math.max(.26, 1 - Math.abs(delta) * .23)
      if ((animal.escape && time < animal.escape.until) || !advance(animal, heading, heading, speed * dt)) swimClear(animal, time, dt)
      const depth = getDepth(animal.x, animal.z)
      const ideal = .35 + type * .44 + Math.sin(turn * .58) * (.12 + type * .068)
      const bodyHeight = fishClearance(type, animal.scale)
      const minY = surface - depth + bodyHeight
      const maxY = surface - bodyHeight - (site.river ? .10 : .032)
      const wanted = THREE.MathUtils.clamp(surface - ideal, minY, maxY)
      animal.y = THREE.MathUtils.clamp(THREE.MathUtils.lerp(animal.y, wanted, Math.min(.9, dt * 1.7)), minY, maxY)
    }
  }
  return { fish, type, x, z, surface, getDepth, step, safePose }
}

export function makeFishSchools(basin: Bathymetry, rocks: SubmergedRock[]) {
  return POPULATION.map((site) => makeSchool(site, basin, rocks))
}

function fishGeometry(type: number) {
  const body = FISH[type]
  const pattern = new THREE.Color(), geometry: THREE.BufferGeometry[] = []
  function add(shape: THREE.BufferGeometry, color: string) {
    shape.deleteAttribute('uv')
    const size = shape.getAttribute('position').count
    const rgb = new Float32Array(size * 3)
    pattern.set(color)
    for (let i = 0; i < size; i += 1) pattern.toArray(rgb, i * 3)
    shape.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
    geometry.push(shape.index ? shape.toNonIndexed() : shape)
    if (shape.index) shape.dispose()
  }
  const rings = [[-.63, .24], [-.37, .48], [-.13, .86], [.11, 1], [.32, .83], [.46, .65], [.57, .35]]
  const cross = [[1, 0], [.62, .80], [-.34, 1], [-1, .49], [-1, -.49], [-.34, -1], [.62, -.80]]
  function point(row: number, column: number) {
    const [x, size] = rings[row], [y, z] = cross[column % cross.length]
    return [x * body.length, size * y * body.height, size * z * body.width]
  }
  for (let row = 0; row < rings.length - 1; row += 1) for (let column = 0; column < cross.length; column += 1) {
    const a = point(row, column), b = point(row, column + 1), c = point(row + 1, column), d = point(row + 1, column + 1)
    const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b, ...b, ...c, ...d], 3))
    shape.computeVertexNormals()
    const patches = ['#dc6637', '#f2aa58', '#ffce9c']
    const colored = type > 0 && ((row === 1 && column % 4 !== 3) || (row === 4 && column % 3 !== 1) || (row === 3 && column % 4 === 0))
    add(shape, colored ? patches[(row + column) % patches.length] : column === 3 ? '#f3e6ce' : column === 0 ? '#d5d9cb' : '#f5efe3')
  }
  function fin(points: number[], color: string) {
    const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    shape.computeVertexNormals()
    add(shape, color)
  }
  const length = body.length, h = body.height, w = body.width
  fin([-.56 * length, 0, 0, -1.03 * length, h * 1.16, .026, -.86 * length, 0, 0,
    -.56 * length, 0, 0, -.86 * length, 0, 0, -1.04 * length, -h * 1.21, .026], type ? '#eaa263' : '#afbbbd')
  fin([.23 * length, .46 * h, 0, -.12 * length, h * 1.23, 0, -.39 * length, .32 * h, 0], type ? '#e8b084' : '#c5c8c9')
  for (const side of [-1, 1]) {
    fin([.17 * length, -.18 * h, side * w * .75, -.17 * length, -.66 * h, side * w * 1.56, -.25 * length, -.37 * h, side * w * .74], '#dbb592')
    const eye = new THREE.BoxGeometry(length * .066, h * .21, w * .15).translate(length * .414, h * .26, side * w * .70)
    add(eye, '#262a36')
    const shine = new THREE.BoxGeometry(length * .028, h * .088, w * .08).translate(length * .420, h * .30, side * w * .79)
    add(shine, '#fbf7dd')
  }
  add(new THREE.BoxGeometry(.14 * length, .43 * h, .42 * w).translate(.535 * length, -.02, 0), '#e6d9c9')
  const result = mergeGeometries(geometry)
  geometry.forEach((part) => part.dispose())
  return result
}

export function buildFish(scene: THREE.Scene, basin: Bathymetry, rocks: SubmergedRock[]) {
  const time = { value: 0 }, geometries = FISH.map((_, type) => fishGeometry(type))
  const geometriesBySchool: THREE.BufferGeometry[] = []
  const shades = new THREE.Color(), pose = new THREE.Object3D()
  const materials = FISH.map(({ tail }) => {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .63, metalness: .008 })
    material.customProgramCacheKey = () => 'valley-fish-wag'
    material.onBeforeCompile = (shader) => {
      shader.uniforms.swimTime = time
      shader.uniforms.tailSpeed = { value: tail }
      shader.vertexShader = `uniform float swimTime; uniform float tailSpeed; attribute float swimPhase;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float amplitude = pow(max(0.0, -position.x + .025), 1.37) * .179;
        transformed.z += sin(swimTime * tailSpeed + swimPhase + position.x * 5.3) * amplitude;
        transformed.y += sin(swimTime * tailSpeed * .71 + swimPhase) * max(0.0, abs(position.z) - .085) * .16;
      `)
      applyWaterRefraction(shader, time)
    }
    return material
  })
  const schools = makeFishSchools(basin, rocks).map((school) => {
    const geometry = geometries[school.type].clone()
    geometry.setAttribute('swimPhase', new THREE.InstancedBufferAttribute(new Float32Array(school.fish.map(({ phase }) => phase)), 1))
    geometriesBySchool.push(geometry)
    const mesh = new THREE.InstancedMesh(geometry, materials[school.type], school.fish.length)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.count = 0
    mesh.frustumCulled = false
    school.fish.forEach((_, i) => mesh.setColorAt(i, shades.set(FISH[school.type].scales[i % FISH[school.type].scales.length])))
    scene.add(mesh)
    const previous = school.fish.map(({ x, y, z, heading }) => ({ x, y, z, heading }))
    return { ...school, mesh, previous }
  })
  geometries.forEach((geometry) => geometry.dispose())

  let seconds = 0, accumulator = 0
  return { update(elapsed: number, density: number, eye: THREE.Vector3) {
    accumulator += elapsed
    while (accumulator >= SWIM_STEP) {
      for (const { fish, previous, step } of schools) {
        for (let i = 0; i < fish.length; i += 1) {
          const { x, y, z, heading } = fish[i], pose = previous[i]
          pose.x = x; pose.y = y; pose.z = z; pose.heading = heading
        }
        step(seconds, SWIM_STEP)
      }
      seconds += SWIM_STEP
      accumulator -= SWIM_STEP
    }
    const blend = accumulator / SWIM_STEP
    time.value = seconds + accumulator
    let visible = false
    const reach = density < .5 ? 25 : density < .9 ? 40 : 55
    for (const school of schools) {
      const { x, z, fish, mesh, surface, previous } = school
      const distance = (x - eye.x) ** 2 + (z - eye.z) ** 2 + (eye.y - surface) ** 2 * .70
      if (distance > reach ** 2) { mesh.count = 0; continue }
      const near = distance < 20 ** 2
      const count = Math.ceil(fish.length * density * (near ? 1 : .57))
      mesh.count = count
      visible ||= count > 0
      for (let i = 0; i < count; i += 1) {
        const animal = fish[i], old = previous[i]
        pose.position.set(THREE.MathUtils.lerp(old.x, animal.x, blend), THREE.MathUtils.lerp(old.y, animal.y, blend), THREE.MathUtils.lerp(old.z, animal.z, blend))
        pose.rotation.set(0, -THREE.MathUtils.lerp(old.heading, animal.heading, blend), .027 * Math.sin(time.value * .81 + animal.phase), 'YXZ')
        pose.scale.setScalar(animal.scale)
        pose.updateMatrix()
        mesh.setMatrixAt(i, pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    return visible
  }, dispose() { for (const geometry of geometriesBySchool) geometry.dispose() } }
}
