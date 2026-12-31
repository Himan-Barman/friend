import * as THREE from 'three'
import { terrainHeight } from './valleyMap'
import { BIKE_PARK, BUS_SHELTER, EDGE_LINE, leftTrafficLane, PASSING_LANE_EDGE, ROAD_LENGTH, roadPose, TRAFFIC_ROAD as ROAD } from './valleyRoadLoop'
import type { Obstacle } from './valleyEstate'
import { makeGlowTexture, type SurfaceWeather, type VoxelMaterials } from './voxelMaterials'
import { Blocks, randomSource } from './voxelModels'

function makeAsphalt(weather: SurfaceWeather) {
  const material = new THREE.MeshStandardMaterial({ color: '#4a484e', roughness: .91 })
  material.customProgramCacheKey = () => 'blossom-road-asphalt'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.roadSnow = weather.snow
    shader.uniforms.roadWet = weather.wet
    shader.vertexShader = `varying vec3 roadPoint; varying vec2 roadUv;\n${shader.vertexShader}`.replace('#include <project_vertex>', `
      #include <project_vertex>
      roadPoint = (modelMatrix * vec4(transformed, 1.0)).xyz;
      roadUv = uv;
    `)
    shader.fragmentShader = `uniform float roadSnow; uniform float roadWet; varying vec3 roadPoint; varying vec2 roadUv;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 texel = floor(roadPoint.xz * 13.0);
      float grain = fract(sin(dot(texel, vec2(54.3, 81.7))) * 4537.9);
      float seam = smoothstep(.96, 1.0, cos(roadPoint.x * .65 + floor(roadPoint.z * 2.0) * .14));
      float shoulder = abs(roadUv.x);
      float track = min(abs(abs(shoulder - ${leftTrafficLane(1).toFixed(2)}) - .78), abs(abs(shoulder - ${(PASSING_LANE_EDGE / 2).toFixed(2)}) - .55));
      float slush = smoothstep(.15, .84, track + grain * .14) * .34 + smoothstep(${(EDGE_LINE - .7).toFixed(2)}, ${ROAD.halfWidth.toFixed(2)}, shoulder + grain * .19) * .54;
      float damp = .69 + .07 * sin(roadPoint.x * .44 + roadPoint.z * 2.1) + grain * .06;
      diffuseColor.rgb *= (.82 + grain * .32 - seam * .10) * mix(1.0, damp, roadWet);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.71, .78, .87) * (.88 + grain * .23), slush * roadSnow);
    `).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .32, roadWet);')
  }
  return material
}

function roadStrip(from: number, to: number, height: number, material: THREE.Material) {
  const segments = Math.ceil(ROAD_LENGTH / 1.25)
  const vertices: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  for (let step = 0; step <= segments; step += 1) {
    const distance = step * ROAD_LENGTH / segments
    for (const offset of [from, to]) {
      const { x, z } = roadPose(distance, offset)
      vertices.push(x, height, z)
      uv.push(offset, distance)
    }
    if (step < segments) {
      const a = step * 2
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  return mesh
}

function shelterSign(parent: THREE.Object3D, x: number, y: number, z: number, rotation: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 496
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#243f42'
  ctx.fillRect(0, 0, 496, 128)
  ctx.fillStyle = '#a9c6b0'
  ctx.fillRect(0, 0, 496, 6)
  ctx.fillRect(0, 122, 496, 6)
  ctx.fillStyle = '#edbf91'
  ctx.fillRect(18, 21, 82, 86)
  ctx.fillStyle = '#34494a'
  ctx.fillRect(31, 39, 56, 44)
  ctx.fillRect(36, 79, 12, 12)
  ctx.fillRect(70, 79, 12, 12)
  ctx.fillStyle = '#f5dcc2'
  ctx.fillRect(37, 45, 44, 18)
  ctx.fillRect(38, 72, 8, 6)
  ctx.fillRect(71, 72, 8, 6)
  ctx.fillStyle = '#fff0d6'
  ctx.font = 'bold 48px monospace'
  ctx.fillText('BLOSSOM ROAD', 119, 63)
  ctx.fillStyle = '#e5baa1'
  ctx.font = 'bold 21px monospace'
  ctx.fillText('VALLEY SHUTTLE', 121, 97)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = THREE.NearestFilter
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.87, 1.26), new THREE.MeshBasicMaterial({ map: texture, color: '#dfd9c7', toneMapped: false }))
  sign.position.set(x, y, z)
  sign.rotation.y = rotation
  parent.add(sign)
}

export function buildRoad(scene: THREE.Scene, materials: VoxelMaterials, weather: SurfaceWeather, obstacles: Obstacle[]) {
  const group = new THREE.Group()
  group.name = 'blossom-road'
  scene.add(group)
  const stone = new Blocks('stone', 32)
  const paint = new Blocks('plain', 32)
  const roof = new Blocks('roof', 32)
  const shrubs = new Blocks('leaves', 32)
  const lamps = new Blocks()
  const listenerLights: THREE.Vector3[] = []
  const random = randomSource(8046)
  const edge = ROAD.south - ROAD.halfWidth
  const floor = ROAD.y

  const curbMaterial = new THREE.MeshStandardMaterial({ color: '#a39085', roughness: .85 })
  const stripeMaterial = new THREE.MeshStandardMaterial({ color: '#ded8cf', roughness: .85 })
  group.add(roadStrip(-ROAD.halfWidth, ROAD.halfWidth, floor, makeAsphalt(weather)))
  for (const side of [-1, 1]) {
    const curb = side * (ROAD.halfWidth + .10)
    const stripe = side * EDGE_LINE
    group.add(roadStrip(curb - .22, curb + .22, floor + .06, curbMaterial))
    group.add(roadStrip(stripe - .055, stripe + .055, floor + .014, stripeMaterial))
  }
  const dashes = Math.round(ROAD_LENGTH / 5.6)
  for (let i = 0; i < dashes; i += 1) {
    const distance = (i + .5) * ROAD_LENGTH / dashes
    const { x, z, yaw } = roadPose(distance)
    paint.add(x, floor + .015, z, .135, .018, 2.62, '#e9bd62', yaw)
    for (const side of [-1, 1]) {
      const lane = roadPose(distance, side * PASSING_LANE_EDGE)
      paint.add(lane.x, floor + .015, lane.z, .105, .018, 1.92, '#ded8cf', lane.yaw)
    }
  }

  stone.add((ROAD.sidewalkWest + ROAD.sidewalkEast) / 2, floor - .055, ROAD.sidewalkZ, ROAD.sidewalkEast - ROAD.sidewalkWest, .25, 3.14, '#b9aaa1', 0, 'plaster')
  for (let x = ROAD.sidewalkWest + .6; x < ROAD.sidewalkEast - .59; x += 1.17) {
    const color = x % 3.51 > 1.15 ? '#ae9992' : '#c5b3a4'
    stone.add(x, floor + .054, ROAD.sidewalkZ - 1.44, 1.13, .045, .27, color)
    stone.add(x, floor + .054, ROAD.sidewalkZ + 1.44, 1.13, .045, .27, color)
  }
  const railZ = edge - .15
  const railEnd = ROAD.east - ROAD.radius
  const railLength = railEnd - ROAD.sidewalkWest
  const railCenter = (railEnd + ROAD.sidewalkWest) / 2
  for (let x = ROAD.sidewalkWest; x <= railEnd; x += 3.9) {
    paint.add(x, floor + .51, railZ, .11, .92, .15, '#453b41')
    stone.add(x, floor + .10, railZ, .31, .21, .28, '#a98c79')
  }
  for (const y of [.34, .83]) paint.add(railCenter, floor + y, railZ, railLength, .081, .13, '#5b4a4a')
  obstacles.push({ x: railCenter, z: (railZ + 61.4) / 2, width: railLength, depth: 61.4 - railZ })

  const lampCaps: [x: number, z: number][] = []
  const lampCount = Math.round(ROAD_LENGTH / 15)
  for (let i = 0; i < lampCount; i += 1) {
    const distance = (i + .5) * ROAD_LENGTH / lampCount
    const post = roadPose(distance, -ROAD.halfWidth - 1.02)
    const tip = roadPose(distance, -ROAD.halfWidth + .16)
    stone.add(post.x, floor + .15, post.z, .50, .45, .50, '#9d897f')
    paint.add(post.x, floor + 2.08, post.z, .15, 4.03, .15, '#483e42')
    paint.beam([post.x, floor + 4.03, post.z], [tip.x, floor + 4.03, tip.z], .15, .14, '#51464c')
    paint.add(tip.x, floor + 3.98, tip.z, .65, .18, .53, '#51464c', tip.yaw)
    lamps.add(tip.x, floor + 3.86, tip.z, .49, .09, .39, '#ffce92', tip.yaw)
    lampCaps.push([tip.x, tip.z])
    listenerLights.push(new THREE.Vector3(tip.x, floor + 3.62, tip.z))
  }

  const { x: shelterX, z: shelterZ } = BUS_SHELTER
  stone.add(shelterX, floor - .025, shelterZ + .13, 6.40, .18, 2.55, '#b9a79d')
  stone.add(shelterX, floor + .46, shelterZ - .85, 5.22, .81, .25, '#a38978')
  for (const x of [shelterX - 2.48, shelterX + 2.48]) {
    for (const z of [shelterZ - .8, shelterZ + .80]) paint.add(x, floor + 1.46, z, .16, 2.82, .17, '#435352')
    stone.add(x, floor + .27, shelterZ - .38, .28, .51, .40, '#88726c')
  }
  paint.add(shelterX, floor + .58, shelterZ - .37, 4.62, .13, .46, '#8b695a')
  paint.add(shelterX, floor + .93, shelterZ - .75, 4.66, .25, .13, '#a57c68')
  for (let i = 0; i < 9; i += 1) {
    const width = 5.94 - i * .12
    roof.add(shelterX, floor + 2.88 + .24 * Math.sin(i / 8 * Math.PI), shelterZ - 1.24 + i * .31, width, .21, .33, i % 2 ? '#7b9c88' : '#8ca58c')
  }
  paint.add(shelterX, floor + 2.47, shelterZ + .81, 5.21, .64, .17, '#3d5755')
  shelterSign(group, shelterX, floor + 2.49, shelterZ + .905, 0)
  paint.add(shelterX, floor + 2.47, shelterZ - .86, 5.21, .64, .17, '#3d5755')
  shelterSign(group, shelterX, floor + 2.49, shelterZ - .951, Math.PI)
  lamps.add(shelterX, floor + 2.53, shelterZ, 2.3, .07, .23, '#ffd3a2')
  obstacles.push({ x: shelterX, z: shelterZ - .80, width: 5.33, depth: .65 })
  stone.add(BIKE_PARK.x, floor + .078, BIKE_PARK.z, 3.75, .035, 2.30, '#72928c', 0, 'plaster')
  for (const side of [-1, 1]) paint.add(BIKE_PARK.x, floor + .10, BIKE_PARK.z + side * 1.03, 3.5, .022, .065, '#f0d29d')

  for (const px of [-26, -16, 7.6, 17.5, 28, 43, 58]) {
    const z = ROAD.sidewalkZ - 2.44
    stone.add(px, floor + .14, z, 2.86, .46, 1.28, '#ac9086')
    stone.add(px, floor + .39, z, 3.01, .12, 1.40, '#c8ab9b')
    for (let i = 0; i < 13; i += 1) {
      const x = px + (random() - .5) * 2.61
      const pz = z + (random() - .5) * 1.17
      const rose = ['#f5a7bd', '#d26c91', '#e99c8d', '#ffcca3'][i % 4]
      shrubs.add(x, floor + .51, pz, .42, .25 + random() * .14, .42, '#687e52', random() * .5)
      paint.add(x, floor + .70, pz, .18, .12, .17, rose)
    }
    obstacles.push({ x: px, z, width: 2.9, depth: 1.26 })
  }

  for (let x = -68; x < 88; x += 5.8) {
    const z = ROAD.south + ROAD.halfWidth + 2.7 + random() * 2.1
    const y = terrainHeight(x, z)
    const width = 1.45 + random() * 1.31
    const stoneColor = random() < .45 ? '#a08c91' : '#89828a'
    if (random() < .62) stone.add(x, y + .08, z, width, .57, 1.01, stoneColor, random() * .55)
    for (let i = 0; i < 7; i += 1) {
      const px = x + (random() - .5) * (width + 1.7)
      const pz = z + (random() - .5) * 1.7
      const size = .16 + random() * .37
      const py = terrainHeight(px, pz)
      shrubs.add(px, py + size * .52, pz, size * .24, size * 1.16, size * .24, '#78894e')
      paint.add(px, py + size * 1.17, pz, size * .52, size * .31, size * .48, ['#eea7b7', '#e6cfac', '#ada0ce'][i % 3])
    }
  }

  stone.build(group, materials)
  paint.build(group, materials, false)
  roof.build(group, materials)
  shrubs.build(group, materials)
  const lampMaterial = new THREE.MeshBasicMaterial({ color: '#ffe0bb', toneMapped: false })
  lamps.build(group, lampMaterial, false)

  const poolMaterial = new THREE.MeshBasicMaterial({ color: '#ffd698', map: makeGlowTexture(), opacity: .12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(8, 5.6).rotateX(-Math.PI / 2), poolMaterial, lampCaps.length)
  const pose = new THREE.Matrix4()
  lampCaps.forEach(([x, z], index) => pools.setMatrixAt(index, pose.makeTranslation(x, floor + .022, z)))
  pools.renderOrder = 2
  group.add(pools)

  return {
    listenerLights,
    setLighting(night: boolean, wet: boolean) {
      poolMaterial.opacity = night ? (wet ? .67 : .58) : (wet ? .26 : .10)
      lampMaterial.color.set(night ? '#fff0cb' : '#dfbc96')
    },
  }
}
