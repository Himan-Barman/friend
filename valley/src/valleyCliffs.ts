import * as THREE from 'three'
import { CASCADES, HEADWATERS, IMPACTS, SPRING_POOL, springDepth, type WaterStation } from './valleyAquaticMap'
import type { Obstacle } from './valleyEstate'
import { onLake } from './valleyMap'
import type { VoxelMaterials } from './voxelMaterials'
import { Blocks, randomSource } from './voxelModels'

const STRATA = ['#827f88', '#6e6778', '#94818a', '#625d6f', '#a08d8e', '#817283', '#5e6574']
const WET = ['#455467', '#586477', '#52586a', '#495a65']
const MOSS = ['#68794c', '#71824e', '#4d684a', '#829058', '#51614a']

function stationDistance(x: number, z: number, a: WaterStation, b: WaterStation) {
  const dx = b[0] - a[0], dz = b[2] - a[2]
  const t = THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz), 0, 1)
  return { distance: Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t), width: THREE.MathUtils.lerp(a[3], b[3], t), y: THREE.MathUtils.lerp(a[1], b[1], t) }
}

function cliffMaterial(materials: VoxelMaterials, detail: { value: number }) {
  const material = materials.stone.clone()
  material.roughness = .81
  const random = randomSource(98847)
  const data = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 4096; i += 1) {
    const x = i % 64, y = Math.floor(i / 64)
    const band = Math.sin(y * .49 + Math.sin(x * .19) * 1.3)
    const seam = Math.max(0, band * 2.6 - 1.82) * 51
    const color = Math.round(143 - seam + band * 13 + random() * 33 + Math.sin(x * .53 + y * .31) * 16)
    data.set([color, color, color, 255], i * 4)
  }
  const grain = new THREE.DataTexture(data, 64, 64, THREE.RGBAFormat)
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.magFilter = THREE.NearestFilter
  grain.generateMipmaps = true
  grain.minFilter = THREE.LinearMipmapLinearFilter
  grain.needsUpdate = true
  material.map = grain
  material.customProgramCacheKey = () => 'aquatic-cliff'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.cliffDetail = detail
    shader.vertexShader = `varying vec3 rockPoint; varying vec3 rockNormal;\n${shader.vertexShader}`.replace('#include <project_vertex>', `
      #include <project_vertex>
      rockPoint = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      rockNormal = normalize(mat3(modelMatrix * instanceMatrix) * normal);
    `)
    shader.fragmentShader = `varying vec3 rockPoint; varying vec3 rockNormal; uniform float cliffDetail;\n${shader.fragmentShader}`.replace('#include <map_fragment>', `
      vec3 axis = abs(normalize(rockNormal));
      vec2 face = axis.y > max(axis.x, axis.z) ? rockPoint.xz : (axis.x > axis.z ? rockPoint.zy : rockPoint.xy);
      float pigment = texture2D(map, face * vec2(.39, .60)).r;
      float coarse = .5;
      if (cliffDetail > .5) coarse = texture2D(map, face * .128 + rockPoint.y * .017).g;
      vec2 margin = min(vMapUv, 1.0 - vMapUv);
      float ledge = smoothstep(.0, .115, min(margin.x, margin.y));
      diffuseColor.rgb *= (.67 + pigment * .51 + coarse * .14) * mix(.78, 1.0, ledge);
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor * mix(.64, 1.16, pigment), .27, .98);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      if (cliffDetail > .5) normal = normalize(normal + vec3(dFdx(pigment), dFdy(pigment), .0) * .105);
    `)
  }
  return material
}

export function buildCliffs(scene: THREE.Scene, materials: VoxelMaterials, obstacles: Obstacle[]) {
  const strata = new Blocks('stone', 19)
  const softscape = new Blocks('grass', 19)
  const valleyDetail = { value: 1 }
  const treeLedges: { x: number; y: number; z: number; size: number }[] = []
  const random = randomSource(77618)
  const pick = (items: string[]) => items[Math.floor(random() * items.length)]
  const channels = HEADWATERS.flatMap((route) => route.slice(1).map((point, i) => [route[i], point] as const))
  const hitsChannel = (x: number, z: number) => channels.some(([a, b]) => {
    const station = stationDistance(x, z, a, b)
    return station.distance < station.width * .55
  })

  for (let col = 0; col < 32; col += 1) {
    const x = 17 + col * 1.98 + Math.sin(col * 2.4) * .38
    const east = Math.max(0, x - 36)
    let cliffFace = -74.8 + east * .48 + Math.sin(col * .64) * 1.35 + Math.sin(col * 2.27) * .57
    let shelfTop = 6.2 + Math.sin(col * .45) * 2.8 + Math.max(0, 10 - Math.abs(x - 43) * .45)
    let wet = 0
    for (const { flow } of CASCADES) {
      const lip = flow[0]
      const offset = Math.abs(x - lip[0])
      if (offset < lip[3] * .60 + 2.05) {
        cliffFace = Math.min(cliffFace, lip[2] + .26)
        shelfTop = lip[1] - .23 - offset * .071
        wet = offset < lip[3] * .66 ? 2 : 1
      }
    }
    for (let bench = 0; bench < 4; bench += 1) {
      const front = cliffFace - bench * 3.75 - (bench ? random() * .75 : 0)
      const z = front - 2.20
      let top = Math.max(3.5, shelfTop + bench * .49 + (bench * .78 + .8) * Math.sin(col * .47 + bench * .9))
      for (const [a, b] of channels) {
        const bed = stationDistance(x, z, a, b)
        if (bed.distance < bed.width * .53 + 1.35) top = Math.min(top, bed.y - .32 - Math.max(0, 1 - bed.distance) * .19)
      }
      if (springDepth(x, z) || springDepth(x, z - 1.1) || springDepth(x, z + 1.1)) top = Math.min(top, SPRING_POOL.level - .81)
      top = Math.floor(top * 5.0) / 5
      let bottom = -.60
      while (bottom < top - .04) {
        const layer = Math.min(top - bottom, .80 + random() * 2.02)
        const projection = (random() - .58) * (wet ? .82 : 1.75)
        const dx = (random() - .5) * .43
        const width = 2.0 + random() * .78
        const tone = pick(wet ? WET : STRATA)
        strata.add(x + dx, bottom + layer * .499, z + projection * .45, width, layer + .026, 4.7 + projection, tone, (random() - .5) * .115)
        if (!bench && !wet && layer > 1.06 && random() < .70) {
          const ledge = Math.min(layer * .30, .48 + random() * .24)
          strata.add(x + dx, bottom + layer * .92, front + .07 + projection * .56, width * (.63 + random() * .41), ledge, 1.05 + random() * .84, pick(STRATA), (random() - .5) * .27)
          if (random() < .66) softscape.add(x + dx, bottom + layer * .92 + ledge / 2, front + .28 + projection * .42, width * .74, .13 + random() * .19, .86, pick(MOSS))
        }
        bottom += layer
      }
      if (!hitsChannel(x, z) && (!wet || bench > 0) && random() < .79) {
        softscape.add(x, top + .055, z, 2.22 + random() * .63, .135 + random() * .19, 3.45 + random() * .86, pick(MOSS), (random() - .5) * .09)
        for (let tuft = 0; tuft < 3; tuft += 1) {
          softscape.add(x + (random() - .5) * 1.76, top + .23, z + (random() - .5) * 2.55, .23, .24 + random() * .20, .37, pick(MOSS), random() * 1.2, 'leaves')
        }
      }
      if (bench === 1 && [4, 9, 18, 23, 28, 31].includes(col) && !hitsChannel(x, z)) treeLedges.push({ x, y: top + .1, z, size: .73 + (col % 4) * .12 })
      if (!bench && !onLake(x, front - 1.4)) obstacles.push({ x, z: front - 1.8, width: 2.19, depth: 3.9 })
    }
  }

  // Individual ledges under the broken curtains close the gap to the shared rock massif.
  for (const { flow } of CASCADES) for (let i = 1; i < flow.length - 1; i += 1) {
    const [x, y, z, width] = flow[i]
    const thickness = .56 + random() * .57
    strata.add(x + .14, y - .55 - thickness / 2, z - 1.55, width + .4 + random() * .86, thickness, 2.65, pick(WET), (random() - .5) * .1)
  }
  for (const { x, z, width } of IMPACTS) {
    for (const side of [-1, 1]) for (let i = 0; i < 5; i += 1) {
      const reach = width * (.45 + i * .09)
      const px = x + side * reach, pz = z - 2.1 + (random() - .5) * 2.8
      const h = .42 + random() * 1.26
      strata.add(px, h * .23 - .12, pz, .64 + random() * 1.28, h, .64 + random() * 1.32, pick(WET), random() * 1.9)
    }
  }
  for (let i = 0; i < 14; i += 1) {
    const angle = i * 2.39996
    const x = 37.3 + Math.cos(angle) * (1.40 + random() * 1.41)
    const z = -85.5 + Math.sin(angle) * (1.51 + random() * 1.12)
    if (hitsChannel(x, z) && i % 3) continue
    const width = .59 + random() * .93, height = .52 + random() * 1.02
    strata.add(x, 16.63 + height * .20, z, width, height, width * .84, pick(STRATA), random() * 3)
    if (i % 2 === 0) softscape.add(x, 16.68 + height * .70, z, width * .66, .15, width * .62, pick(MOSS), random() * 1.3)
  }

  strata.build(scene, cliffMaterial(materials, valleyDetail))
  softscape.build(scene, materials, false)
  return { treeLedges, setDetail: (enabled: boolean) => { valleyDetail.value = Number(enabled) } }
}
