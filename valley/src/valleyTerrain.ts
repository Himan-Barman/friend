import * as THREE from 'three'
import type { Bathymetry } from './valleyAquaticMap'
import { HEART_OUTLINE, onLake, terrainHeight, TRAILS, WORLD_BOUNDS } from './valleyMap'
import { roadDistance, TRAFFIC_ROAD } from './valleyRoadLoop'
import type { SurfaceWeather, VoxelMaterials } from './voxelMaterials'
import { applyWaterRefraction } from './waterRefraction'

function heightMesh(
  x: number, z: number, width: number, depth: number, step: number,
  height: (x: number, z: number) => number,
  tint: (x: number, z: number, y: number) => THREE.Color,
  material: THREE.Material, castsShadow = false,
) {
  const columns = Math.ceil(width / step)
  const rows = Math.ceil(depth / step)
  const geometry = new THREE.PlaneGeometry(width, depth, columns, rows)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(x + width * .5, 0, z + depth * .5)
  const pos = geometry.getAttribute('position')
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i)
    const pz = pos.getZ(i)
    const y = height(px, pz)
    pos.setY(i, y)
    tint(px, pz, y).toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = castsShadow
  mesh.receiveShadow = true
  return mesh
}

export function buildTerrain(scene: THREE.Scene, materials: VoxelMaterials, basin: Bathymetry, time: { value: number }, weather: SurfaceWeather) {
  const trailCanvas = document.createElement('canvas')
  trailCanvas.width = trailCanvas.height = 1536
  const paint = trailCanvas.getContext('2d')!
  const { minX, minZ, maxX, maxZ } = WORLD_BOUNDS
  const width = maxX - minX, depth = maxZ - minZ
  paint.setTransform(trailCanvas.width / width, 0, 0, trailCanvas.height / depth, -minX * trailCanvas.width / width, -minZ * trailCanvas.height / depth)
  paint.lineJoin = paint.lineCap = 'round'
  for (const edge of [true, false]) for (const trail of TRAILS) {
    if (trail.name === 'Pavilion Promenade') continue
    paint.beginPath()
    for (const [index, { x, z }] of trail.samples.entries()) {
      if (index === 0) paint.moveTo(x, z)
      else paint.lineTo(x, z)
    }
    paint.lineWidth = edge ? trail.width : trail.width - .26
    paint.strokeStyle = edge ? '#946f60' : trail.color
    paint.stroke()
  }
  // The island has its own stonework and mosaic.
  paint.globalCompositeOperation = 'destination-out'
  paint.beginPath()
  for (const [index, { x, z }] of HEART_OUTLINE.entries()) {
    if (index === 0) paint.moveTo(x, z)
    else paint.lineTo(x, z)
  }
  paint.closePath()
  paint.fill()

  const trailPaint = new THREE.CanvasTexture(trailCanvas)
  trailPaint.colorSpace = THREE.SRGBColorSpace
  trailPaint.anisotropy = 4
  const surface = materials.grass.clone()
  surface.addEventListener('dispose', () => trailPaint.dispose())
  surface.onBeforeCompile = (shader, renderer) => {
    materials.grass.onBeforeCompile.call(surface, shader, renderer)
    applyWaterRefraction(shader, time)
    shader.uniforms.bedTime = time
    shader.uniforms.trailPaint = { value: trailPaint }
    shader.uniforms.trailStone = { value: materials.stone.map }
    shader.fragmentShader = `uniform float bedTime; uniform sampler2D trailPaint; uniform sampler2D trailStone;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 trailUv = (voxelPosition.xz - vec2(${minX.toFixed(1)}, ${minZ.toFixed(1)})) / vec2(${width.toFixed(1)}, ${depth.toFixed(1)});
      if (voxelPosition.y > .09 && all(greaterThanEqual(trailUv, vec2(0.0))) && all(lessThanEqual(trailUv, vec2(1.0)))) {
        vec4 paving = texture2D(trailPaint, vec2(trailUv.x, 1.0 - trailUv.y));
        float grain = texture2D(trailStone, voxelPosition.xz * .91).r;
        diffuseColor.rgb = mix(diffuseColor.rgb, paving.rgb * (.77 + grain * .39), paving.a);
      }
      if (voxelPosition.y < -.065) {
        vec2 p = voxelPosition.xz;
        float a = sin(p.x * 3.4 + p.y * 2.2 + sin(p.y * 1.68 - bedTime * 1.19) + bedTime);
        float b = sin(p.y * 4.62 - p.x * 2.3 + sin(p.x * 2.31 + bedTime * .83));
        float caustic = pow(max(0.0, 1.0 - abs(a + b * .72)), 6.0) * exp(voxelPosition.y * .51);
        diffuseColor.rgb *= vec3(.88, .98, 1.03) + caustic * vec3(.32, .48, .35);
      }
    `)
  }
  surface.customProgramCacheKey = () => 'valley-grass-and-lakebed'
  surface.vertexColors = true
  const grass = new THREE.Color('#859348')
  const fern = new THREE.Color('#4b673a')
  const sand = new THREE.Color('#c2b498')
  const silt = new THREE.Color('#314e58')
  const shade = new THREE.Color()
  const grassTint = (x: number, z: number, y: number) => y < 0
    ? shade.copy(sand).lerp(silt, THREE.MathUtils.clamp(.04 - y * .169 + Math.sin(x * .71 - z * .44) * .13, .07, .94))
    : shade.copy(grass).lerp(fern, .48 + .23 * Math.sin(x * .22 + z * .10) + .19 * Math.cos(z * .25 - x * .12))
  const height = (x: number, z: number) => onLake(x, z) ? basin.bedAt(x, z) : terrainHeight(x, z)

  for (let x = -127; x < 117; x += 27) for (let z = -135; z < 81; z += 27) {
    scene.add(heightMesh(x, z, 27, 27, 1.08, height, grassTint, surface, true))
  }

  const rock = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .99 })
  rock.customProgramCacheKey = () => 'valley-mountain-snow'
  rock.onBeforeCompile = (shader) => {
    shader.uniforms.snowCover = weather.snow
    shader.vertexShader = `varying vec3 peakPoint;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\npeakPoint = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = `uniform float snowCover; varying vec3 peakPoint;\n${shader.fragmentShader}`.replace('#include <color_fragment>', `
      #include <color_fragment>
      if (snowCover > .0) {
        float fade = smoothstep(6.0, 36.0, peakPoint.y + 6.0 * sin(peakPoint.x * .18) + 3.0 * cos(peakPoint.z * .45));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .78, .89), fade * snowCover * .86);
      }
    `)
  }
  const lowland = new THREE.Color('#645c50')
  const foothill = new THREE.Color('#665f62')
  const border = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })
  scene.add(heightMesh(-347, -350, 694, 595, 10,
    (x, z) => {
      if (roadDistance(x, z) < TRAFFIC_ROAD.halfWidth + 13) return -5
      if (x > -26 && x < 95 && z > -91 && z < 52) return -8.4
      const distance = Math.max(Math.abs(x - 7) - 97, -z - 96, z - 67)
      return -2.4 + Math.min(1, Math.max(0, distance) / 36) * (5.7 + 4.3 * Math.sin(.072 * x + .084 * z) + 3.2 * Math.cos(.14 * x - .11 * z))
    }, (x, z, y) => shade.copy(lowland).lerp(foothill, Math.max(0, Math.min(1, .15 + y / 14 + .14 * Math.sin(x + z)))), border))
  const ranges = [
    { z: -275, depth: 148, peaks: [-224, -176, -142, -86, -39, 6, 49, 93, 149, 208, 261, 306], heights: [26, 28, 33, 30, 36, 49, 42, 38, 44, 39, 35, 30], color: '#74628e' },
    { z: -192, depth: 105, peaks: [-188, -156, -110, -70, -32, 7, 39, 76, 125, 169, 219, 252], heights: [23, 18, 23, 22, 18, 27, 32, 30, 27, 22, 26, 19], color: '#686c78' },
  ]
  for (const range of ranges) {
    const base = new THREE.Color('#5b7256')
    const peakColor = new THREE.Color(range.color)
    const tint = (x: number, z: number, y: number) => shade.copy(base).lerp(peakColor, Math.min(1, y / 42 + .08 * Math.sin(z * 1.5 + x)))
    const mountain = (x: number, z: number) => {
      if (roadDistance(x, z) < TRAFFIC_ROAD.halfWidth + 9) return -.7
      const ridgeZ = range.z + range.depth * (.38 + .12 * Math.sin(x * .034))
      const back = z < ridgeZ ? 51 : 33
      const section = Math.max(0, 1 - Math.abs(z - ridgeZ) / back)
      let elevation = 0
      for (let i = 0; i < range.peaks.length; i += 1) {
        const distance = Math.abs(x - range.peaks[i]) / (43 + i % 3 * 8)
        elevation = Math.max(elevation, (1 - distance) * range.heights[i])
      }
      return -.7 + section * Math.max(0, elevation + 4.4 * Math.sin(x * .19 + z * .15) + 3.2 * Math.sin(x * .44 - z * .19))
    }
    scene.add(heightMesh(-328, range.z, 675, range.depth, 4.75, mountain, tint, rock, true))
  }
}
