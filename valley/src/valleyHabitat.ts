import * as THREE from 'three'
import { type Bathymetry, type SubmergedRock } from './valleyAquaticMap'
import { acrossBridge, LAKE_OUTLINE, nearTravelSurface, onLake, terrainHeight, WATER_LEVEL } from './valleyMap'
import type { VoxelMaterials } from './voxelMaterials'
import { Blocks, randomSource } from './voxelModels'

const SHINGLE = ['#a99d87', '#80948c', '#a3ae9c', '#8a8488', '#beb39e']
const GREEN = ['#86a26a', '#5c8d63', '#436b58', '#77945f', '#8b9e66']
const BLOOMS = ['#ffb4d4', '#fcd1db', '#fff0df', '#ee97bd']

export function buildHabitat(scene: THREE.Scene, basin: Bathymetry, materials: VoxelMaterials) {
  const bottom = new Blocks('stone', 21)
  const vegetation = new Blocks('leaves', 20)
  const waterlilies = new Blocks('plain', 20)
  const rocks: SubmergedRock[] = []
  const random = randomSource(202708)
  const pick = (palette: string[]) => palette[Math.floor(random() * palette.length)]
  const lilies: THREE.Vector3[] = []

  function reed(x: number, z: number, base: number, height: number, dry: boolean) {
    const shape = dry ? '#927959' : '#65855b'
    for (let i = 0; i < 4; i += 1) {
      const angle = i * 2.4 + random(), reach = height * (.12 + random() * .39)
      const top: THREE.Vector3Tuple = [x + Math.cos(angle) * reach, base + height * (.54 + random() * .43), z + Math.sin(angle) * reach]
      vegetation.beam([x, base, z], top, Math.min(.095, height * .24), Math.min(.075, height * .18), pick(GREEN))
      if (dry && i % 2 === 0) vegetation.add(top[0], top[1], top[2], .086, .19, .08, shape, 0, 'bark')
    }
  }

  const patches = [[21, 24, 13], [12.8, 17, 9], [45, 15, 16], [65, 18, 10], [30, -28, 14], [13, -40, 7], [61, -46, 12], [31, -15, 8]]
  for (const [cx, cz, radius] of patches) for (let index = 0; index < 64; index += 1) {
    const x = cx + (random() - .5) * radius * 2, z = cz + (random() - .5) * radius * 2
    const depth = basin.depthAt(x, z)
    if (depth < .35 || !onLake(x, z)) continue
    const y = basin.bedAt(x, z) - .055
    const size = .10 + random() ** 2 * (index % 9 ? .53 : .93)
    const height = Math.min(depth * .66, size * (.49 + random() * .43))
    bottom.add(x, y + height * .34, z, size * 1.2, height, size * (.8 + random() * .65), pick(SHINGLE), random() * Math.PI)
    if (index % 9 === 0 || height > .29) rocks.push({ x, z, radius: size * .70, top: y + height * .86 })
    if (index % 2 === 0 && depth < 2.65) reed(x + size * .67, z + size * .7, y + .07, Math.min(depth - .21, .20 + random() * .46), false)
  }

  for (let i = 0; i < LAKE_OUTLINE.length; i += 3) {
    const anchor = LAKE_OUTLINE[i]
    if (acrossBridge(anchor.x, anchor.z) || anchor.z < -60 || (anchor.x > 53 && anchor.x < 61 && anchor.z > 26 && anchor.z < 31)) continue
    for (let j = 0; j < 5; j += 1) {
      const x = anchor.x + (random() - .5) * 3.0, z = anchor.z + (random() - .5) * 2.6
      const depth = basin.depthAt(x, z)
      if (onLake(x, z) && depth > .41 && depth < 1.23) {
        if (j % 2 === 0 && lilies.length < 75) {
          lilies.push(new THREE.Vector3(x, WATER_LEVEL + .016, z))
          if (j === 2) {
            const color = pick(BLOOMS)
            for (let p = 0; p < 5; p += 1) {
              const a = p * Math.PI * .4
              waterlilies.add(x + Math.cos(a) * .12, WATER_LEVEL + .093, z + Math.sin(a) * .12, .21, .11, .14, color, a)
            }
            waterlilies.add(x, WATER_LEVEL + .143, z, .11, .108, .11, '#f1c16b')
          }
        } else reed(x, z, basin.bedAt(x, z), Math.min(.74, depth - .26), false)
      } else if (!onLake(x, z) && j < 3 && !nearTravelSurface(x, z, .52)) {
        const y = terrainHeight(x, z)
        reed(x, z, y, .31 + random() * .55, true)
        if (j % 2 === 0) {
          const color = pick(BLOOMS)
          waterlilies.add(x + .27, y + .20, z, .07, .42, .096, '#607c56')
          waterlilies.add(x + .27, y + .42, z - .01, .22, .16, .20, color, random() * 1.8)
        }
      }
    }
  }
  for (const [x, z] of [[20.1, 29.7], [22.4, 29.1], [24.2, 29.4], [25.6, 30.0], [20.8, 28.3], [25.2, 27.7]]) {
    if (onLake(x, z)) {
      lilies.push(new THREE.Vector3(x, WATER_LEVEL + .018, z))
      waterlilies.add(x, WATER_LEVEL + .094, z, .33, .14, .29, pick(BLOOMS), random() * 2)
      waterlilies.add(x, WATER_LEVEL + .150, z, .13, .085, .105, '#eac276')
    }
  }

  const pad = new THREE.CircleGeometry(1, 9, .30, Math.PI * 2 - .63)
  pad.rotateX(-Math.PI / 2)
  const pads = new THREE.InstancedMesh(pad, new THREE.MeshStandardMaterial({ roughness: .73 }), lilies.length)
  const pose = new THREE.Object3D()
  const color = new THREE.Color()
  lilies.forEach((p, i) => {
    pose.position.copy(p)
    pose.rotation.y = random() * Math.PI * 2
    pose.scale.setScalar(.30 + random() * .35)
    pose.updateMatrix()
    pads.setMatrixAt(i, pose.matrix)
    pads.setColorAt(i, color.set(pick(GREEN)))
  })
  pads.computeBoundingSphere()
  scene.add(pads)
  bottom.build(scene, materials, false)
  vegetation.build(scene, materials, false)
  waterlilies.build(scene, materials, false)

  const dust = new Float32Array(55 * 3)
  const specks = Array.from({ length: 55 }, () => {
    const x = 18.5 + random() * 14, z = 18.6 + random() * 11.5, depth = basin.depthAt(x, z)
    return { x, z, depth, base: random(), phase: random() * 6.28 }
  })
  const dustGeo = new THREE.BufferGeometry()
  const dustPositions = new THREE.BufferAttribute(dust, 3).setUsage(THREE.DynamicDrawUsage)
  dustGeo.setAttribute('position', dustPositions)
  const motes = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: .057, color: '#8fb7ac' }))
  motes.frustumCulled = false
  scene.add(motes)

  const wingGeometry = new THREE.BufferGeometry()
  wingGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .06, -.11, .015, .02, -.13, 0, -.10, 0, 0, .06, -.13, 0, -.10, 0, 0, -.07, 0, 0, .06, .13, 0, -.10, .11, .015, .02, 0, 0, .06, 0, 0, -.07, .13, 0, -.10], 3))
  const wingMat = new THREE.MeshBasicMaterial({ color: '#f3bacc', side: THREE.DoubleSide })
  const flightTime = { value: 0 }
  wingMat.onBeforeCompile = (shader) => {
    shader.uniforms.flightTime = flightTime
    shader.vertexShader = `uniform float flightTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float flap = sin(flightTime * 18.5 + float(gl_InstanceID) * 1.31);
      transformed.y += abs(transformed.x) * flap * .88;
      transformed.x *= .72 + abs(flap) * .28;
    `)
  }
  const butterflies = new THREE.InstancedMesh(wingGeometry, wingMat, 12)
  const groves = [[6.2, -50.5], [-12.1, 31], [63, 34.2], [34.4, -3.0]]
  butterflies.frustumCulled = false
  butterflies.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  scene.add(butterflies)

  return { rocks, update(time: number, detail: number, eye: THREE.Vector3) {
    motes.visible = detail > 0 && (eye.x - 24) ** 2 + (eye.z - 25) ** 2 < 25 ** 2
    if (motes.visible) {
      for (let i = 0; i < specks.length; i += 1) {
        const mote = specks[i]
        dustPositions.setXYZ(i, mote.x + Math.sin(mote.phase + time * .21) * .23,
          WATER_LEVEL - Math.max(.15, mote.depth * (.36 + mote.base * .51 + Math.sin(mote.phase + time * .27) * .085)), mote.z + Math.cos(mote.phase + time * .53) * .16)
      }
      dustPositions.needsUpdate = true
    }
    flightTime.value = time
    const count = detail === 0 ? 0 : detail === 1 ? 5 : 12
    butterflies.count = count
    for (let i = 0; i < count; i += 1) {
      const [x, z] = groves[i % groves.length]
      const angle = time * (.72 + i % 3 * .18) + i * 2.37
      const px = x + Math.cos(angle) * (1.2 + i % 3 * .49), pz = z + Math.sin(angle * .73) * 1.30
      pose.position.set(px, Math.max(WATER_LEVEL, terrainHeight(px, pz)) + .88 + Math.sin(angle * .82) * .24, pz)
      pose.rotation.set(.12, -angle, .07)
      pose.scale.setScalar(1.12)
      pose.updateMatrix()
      butterflies.setMatrixAt(i, pose.matrix)
    }
    if (count) butterflies.instanceMatrix.needsUpdate = true
  } }
}
