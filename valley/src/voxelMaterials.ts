import * as THREE from 'three'
import { BUILDINGS, CONSERVATORY, HOME, roomElevation } from './valleyMap'

export interface SurfaceWeather { snow: { value: number }; wet: { value: number } }

export type VoxelSurface = 'plain' | 'grass' | 'stone' | 'plaster' | 'wood' | 'bark' | 'leaves' | 'roof' | 'water' | 'crystal'
export type VoxelMaterials = Record<VoxelSurface, THREE.MeshStandardMaterial>

const TEXTURE_UNIT = 32
const SURFACE_SETTINGS = {
  grass: { scale: .58, contrast: .82, roughness: .98 },
  stone: { scale: .62, contrast: .67, roughness: .91 },
  plaster: { scale: .43, contrast: .56, roughness: .96 },
  wood: { scale: .62, contrast: .72, roughness: .82 },
  bark: { scale: .64, contrast: .86, roughness: .92 },
  leaves: { scale: .83, contrast: .92, roughness: .93 },
  roof: { scale: .67, contrast: .73, roughness: .79 },
  water: { scale: .19, contrast: .68, roughness: .25 },
  crystal: { scale: .48, contrast: .72, roughness: .32 },
} satisfies Record<Exclude<VoxelSurface, 'plain'>, { scale: number; contrast: number; roughness: number }>

function toneNoise(x: number, y: number) {
  const value = Math.imul(x + 61, 374761393) + Math.imul(y + 47, 668265263)
  return (Math.imul(value ^ (value >>> 13), 1274126177) >>> 0) / 4294967295
}

function pixelShade(surface: Exclude<VoxelSurface, 'plain'>, x: number, y: number) {
  const grain = toneNoise(x, y) - .5
  const patch = toneNoise(Math.floor(x / 4), Math.floor(y / 4)) - .5
  const row = Math.floor(y / 8)
  const shifted = (x + (row % 2) * 8) % 16
  switch (surface) {
    case 'grass':
      return .52 + patch * .32 + grain * .22 + (toneNoise(x, Math.floor(y / 2)) > .87 ? -.23 : 0)
    case 'stone':
      return .49 + patch * .30 + grain * .19 + ((x + Math.floor(y / 4) * 2) % 13 === 0 && y % 16 < 7 ? -.23 : 0)
    case 'plaster':
      return y % 8 === 0 || shifted === 0 ? .26 + grain * .12 : .55 + patch * .14 + grain * .17 + (y % 8 === 1 ? .12 : 0)
    case 'wood':
      return y % 8 === 0 ? .19 : .57 + (toneNoise(Math.floor(x / 5), y) - .5) * .37 + grain * .17 + (y % 8 === 1 ? .12 : 0)
    case 'bark':
      return .47 + (toneNoise(x, Math.floor(y / 10)) - .5) * .48 + grain * .20 + (x % 7 === 0 ? -.13 : 0)
    case 'leaves':
      return .53 + (toneNoise(Math.floor(x / 3), Math.floor(y / 3)) - .5) * .47 + grain * .19 + (toneNoise(Math.floor(x / 2), Math.floor(y / 2)) > .87 ? .18 : 0)
    case 'roof':
      return y % 8 === 0 || shifted === 0 ? .26 : .57 + patch * .24 + grain * .14 + (y % 8 === 1 ? .20 : 0)
    case 'water': {
      const bank = toneNoise(Math.floor(x / 6), y)
      return .48 + patch * .21 + grain * .09 + (y % 4 === 1 && bank > .44 ? .28 : 0)
    }
    case 'crystal':
      return .48 + patch * .13 + grain * .09 + ((x + 2 * y) % 17 < 4 ? .26 : 0) - ((2 * x - y + 64) % 27 < 3 ? .15 : 0)
  }
}

function makeTexture(surface: Exclude<VoxelSurface, 'plain'>) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TEXTURE_UNIT
  const context = canvas.getContext('2d')!
  const pixels = context.createImageData(TEXTURE_UNIT, TEXTURE_UNIT)
  for (let y = 0; y < TEXTURE_UNIT; y += 1) {
    for (let x = 0; x < TEXTURE_UNIT; x += 1) {
      const offset = (y * TEXTURE_UNIT + x) * 4
      const shade = Math.round(THREE.MathUtils.clamp(pixelShade(surface, x, y), 0, 1) * 255)
      pixels.data.set([shade, shade, shade, 255], offset)
    }
  }
  context.putImageData(pixels, 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.NearestFilter
  texture.minFilter = THREE.NearestMipmapLinearFilter
  texture.anisotropy = 4
  return texture
}

export function createVoxelMaterials() {
  const time = { value: 0 }
  const weather: SurfaceWeather = { snow: { value: 0 }, wet: { value: 0 } }
  const shelters = [...BUILDINGS, CONSERVATORY].map((room) => new THREE.Vector4(room.x, room.z, room.width / 2, room.depth / 2))
  const ceiling = [...BUILDINGS.map((room) => roomElevation(room) + (room.id === 'home' ? 6.65 : room.id === 'garden' ? 3.54 : 4.40)), roomElevation(HOME) + 5.66]
  const materials = { plain: new THREE.MeshStandardMaterial({ roughness: 1 }) } as VoxelMaterials
  for (const surface of Object.keys(SURFACE_SETTINGS) as (keyof typeof SURFACE_SETTINGS)[]) {
    const { scale, contrast, roughness } = SURFACE_SETTINGS[surface]
    const isWater = surface === 'water'
    const snowfall = ({ grass: .95, leaves: .88, roof: .89, wood: .30, stone: .28, bark: .45 } as Record<string, number>)[surface] ?? 0
    const material = new THREE.MeshStandardMaterial({
      map: makeTexture(surface),
      roughness,
      metalness: surface === 'crystal' ? .09 : isWater ? .15 : 0,
    })

    material.customProgramCacheKey = () => surface
    material.onBeforeCompile = (shader) => {
      shader.uniforms.voxelTime = time
      shader.uniforms.voxelScale = { value: scale }
      shader.uniforms.voxelContrast = { value: contrast }
      shader.uniforms.snowCover = weather.snow
      shader.uniforms.surfaceWet = weather.wet
      shader.uniforms.snowShelters = { value: shelters }
      shader.uniforms.snowCeiling = { value: ceiling }
      shader.vertexShader = /* glsl */ `varying vec3 voxelPosition;
varying vec3 voxelNormal;
${shader.vertexShader}`.replace('#include <project_vertex>', /* glsl */ `
#include <project_vertex>
vec4 voxelPoint = vec4(transformed, 1.0);
vec3 surfaceNormal = normal;
#ifdef USE_INSTANCING
  voxelPoint = instanceMatrix * voxelPoint;
  surfaceNormal = mat3(instanceMatrix) * surfaceNormal;
#endif
voxelPosition = (modelMatrix * voxelPoint).xyz;
voxelNormal = normalize(mat3(modelMatrix) * surfaceNormal);
`)
      shader.fragmentShader = /* glsl */ `varying vec3 voxelPosition;
varying vec3 voxelNormal;
uniform float voxelTime;
uniform float voxelScale;
uniform float voxelContrast;
${snowfall ? `uniform float snowCover; uniform float surfaceWet; uniform vec4 snowShelters[${shelters.length}]; uniform float snowCeiling[${shelters.length}];` : ''}
${shader.fragmentShader}`.replace('#include <map_fragment>', /* glsl */ `
vec3 voxelAxis = abs(normalize(voxelNormal));
vec2 worldTexel = voxelAxis.y > max(voxelAxis.x, voxelAxis.z) ? voxelPosition.xz
  : (voxelAxis.x > voxelAxis.z ? voxelPosition.zy : voxelPosition.xy);
vec2 voxelUv = worldTexel * voxelScale;
${isWater ? 'voxelUv += vec2(voxelTime * .031, -voxelTime * .014);' : ''}
float pigment = texture2D(map, voxelUv).r;
vec2 edge = min(vMapUv, 1.0 - vMapUv);
float edgeShade = mix(.92, 1.0, smoothstep(.004, .056, min(edge.x, edge.y)));
diffuseColor.rgb *= (1.0 + (pigment - .50) * voxelContrast) * edgeShade;
${isWater ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .55, .60), smoothstep(.63, .82, pigment) * .34);' : ''}
`).replace('#include <color_fragment>', /* glsl */ `
#include <color_fragment>
${snowfall ? /* glsl */ `
if (snowCover > .0 || surfaceWet > .0) {
  float outside = step(.14, voxelPosition.y);
  ${surface !== 'roof' ? `for (int i = 0; i < ${shelters.length}; i++) {
    vec4 bounds = snowShelters[i];
    vec2 away = abs(voxelPosition.xz - bounds.xy);
    if (away.x < bounds.z && away.y < bounds.w && voxelPosition.y < snowCeiling[i]) outside = 0.0;
  }` : ''}
  if (outside > .0) {
    diffuseColor.rgb *= mix(vec3(1.0), vec3(.67, .73, .81), surfaceWet * .74);
    float dust = .52 + .17 * sin(voxelPosition.x * 1.18 + voxelPosition.z * .53) + .14 * cos(voxelPosition.z * 2.18 + voxelPosition.x * .16);
    float slope = normalize(voxelNormal).y;
    float white = smoothstep(.23, .83, slope + (dust - .5) * .49) * snowCover * ${snowfall.toFixed(2)};
    vec3 snowColor = vec3(.77, .86, .94) * (.86 + pigment * .21);
    diffuseColor.rgb = mix(diffuseColor.rgb, snowColor, white);
  }
}` : ''}
`)
    }
    materials[surface] = material
  }
  return { materials, time, weather }
}

export function makeGlowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  const fade = context.createRadialGradient(32, 32, 0, 32, 32, 31)
  fade.addColorStop(0, 'rgba(255, 255, 255, .85)')
  fade.addColorStop(.23, 'rgba(255, 255, 255, .36)')
  fade.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.fillStyle = fade
  context.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}
