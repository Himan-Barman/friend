import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { BASIN, IMPACTS, type Bathymetry } from './valleyAquaticMap'
import type { ValleyTime, ValleyWeather } from './valleyEnvironment'
import { HEART_OUTLINE, LAKE_OUTLINE, WATER_LEVEL, type GroundPoint } from './valleyMap'
import { buildStreams } from './valleyStreams'

export type WaterQuality = 'low' | 'medium' | 'high' | 'ultra'
export const WATER_PROFILES = {
  low: { pixels: 2, detail: 0, reflect: 0, interval: 0, particles: .22, fish: .36 },
  medium: { pixels: 272, detail: 1, reflect: .42, interval: .24, particles: .59, fish: .72 },
  high: { pixels: 460, detail: 2, reflect: .63, interval: .13, particles: .83, fish: 1 },
  ultra: { pixels: 704, detail: 3, reflect: .78, interval: .08, particles: 1, fish: 1 },
} as const

function trace(path: THREE.Path, points: GroundPoint[]) {
  points.forEach(({ x, z }, index) => index ? path.lineTo(x, -z) : path.moveTo(x, -z))
  path.closePath()
}

function waterNormals() {
  const size = 80, values = new Uint8Array(size * size * 4)
  const height = (x: number, y: number) => Math.sin(x * 2 + y * 5 + .65 * Math.sin(x * 3 - y)) * .39
    + Math.cos(x * 4 - y * 3 + .4 * Math.cos(x + y * 4)) * .23 + Math.sin(x * 7 + y * 4) * .11
  for (let i = 0; i < size * size; i += 1) {
    const x = (i % size) * Math.PI * 2 / size, y = Math.floor(i / size) * Math.PI * 2 / size
    const dx = (height(x + .083, y) - height(x - .083, y)) * .7
    const dy = (height(x, y + .083) - height(x, y - .083)) * .7
    values.set([Math.round(127.5 + dx * 127.5), Math.round(127.5 + dy * 127.5), 255, 255], i * 4)
  }
  const texture = new THREE.DataTexture(values, size, size, THREE.RGBAFormat)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = true
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.needsUpdate = true
  return texture
}

export function buildLake(scene: THREE.Scene, basin: Bathymetry) {
  const shore = new THREE.Shape()
  trace(shore, LAKE_OUTLINE)
  const island = new THREE.Path()
  trace(island, HEART_OUTLINE)
  shore.holes.push(island)

  const terrain = new THREE.DataTexture(basin.pixels, basin.columns, basin.rows, THREE.RGBAFormat)
  terrain.magFilter = terrain.minFilter = THREE.LinearFilter
  terrain.needsUpdate = true
  const normals = waterNormals()
  const time = { value: 0 }
  const waterLight = { value: 1 }
  const lake = new Reflector(new THREE.ShapeGeometry(shore), {
    textureWidth: 2, textureHeight: 2, multisample: 0, clipBias: .0035,
    shader: {
      name: 'CherryValleyWater',
      uniforms: {
        color: { value: new THREE.Color('#287f95') }, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() },
        lakeTime: time, detail: { value: 0 }, reflection: { value: 0 }, basinMap: { value: terrain }, normalMap: { value: normals },
        night: { value: 0 }, rain: { value: 0 }, winter: { value: 0 },
        mapBounds: { value: new THREE.Vector4(BASIN.x, BASIN.z, BASIN.width, BASIN.depth) },
        impacts: { value: IMPACTS.map(({ x, z, width, volume }) => new THREE.Vector4(x, z, width, volume)) },
      },
      vertexShader: /* glsl */ `uniform mat4 textureMatrix; varying vec4 reflectUv; varying vec3 world;
        void main() {
          world = (modelMatrix * vec4(position, 1.0)).xyz;
          reflectUv = textureMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform sampler2D basinMap; uniform sampler2D normalMap;
        uniform float lakeTime; uniform float reflection; uniform float detail; uniform vec4 mapBounds; uniform vec4 impacts[3];
        uniform float night; uniform float rain; uniform float winter;
        varying vec4 reflectUv; varying vec3 world;
        void main() {
          vec2 p = world.xz;
          vec3 eye = normalize(cameraPosition - world);
          vec3 basin = texture2D(basinMap, (p - mapBounds.xy) / mapBounds.zw).rgb;
          float depth = basin.r * 5.8;
          float coastDist = basin.g * 10.0;
          vec2 slopes = texture2D(normalMap, p * .083 + vec2(lakeTime * .021, -lakeTime * .028)).rg - .5;
          if (detail > .5) {
            vec2 q = vec2(p.x + p.y, p.y - p.x);
            slopes += (texture2D(normalMap, q * .157 + vec2(-lakeTime * .04, lakeTime * .023)).gr - .5) * .56;
          }
          float rainRing = 0.0;
          if (rain > .0 && distance(cameraPosition, world) < 55.0) {
            vec2 grid = p * .81;
            float seed = fract(sin(dot(floor(grid), vec2(71.7, 141.3))) * 13427.19);
            float life = fract(lakeTime * 1.65 + seed * 11.5);
            vec2 offset = fract(grid) - vec2(.5 + .14 * sin(seed * 25.0), .5 + .13 * cos(seed * 22.0));
            float rim = abs(length(offset) - life * .34);
            rainRing = (1.0 - smoothstep(.009, .041, rim)) * (1.0 - life) * smoothstep(.0, .092, life);
            slopes += offset * rainRing * .46;
          }
          float foam = 0.0;
          if (p.y < -46.0 && p.x > 36.0) {
            float seed = texture2D(normalMap, p * .30 + slopes * .53 - vec2(lakeTime * .033, lakeTime * .061)).g;
            float breakup = smoothstep(.26, .80, seed);
            for (int i = 0; i < 3; i++) {
              vec4 impact = impacts[i];
              vec2 offset = (p - impact.xy) / vec2(impact.z * .51, impact.z * .45);
              float radial = length(offset);
              float froth = (1.0 - smoothstep(.19 + breakup * .14, 1.34, radial)) * (.33 + breakup * .67);
              float ripple = pow(.5 + .5 * sin(radial * 20.0 + seed * 2.45 - lakeTime * (4.75 + impact.w)), 7.0);
              float ring = ripple * smoothstep(.41, 1.03, radial) * (1.0 - smoothstep(1.10, 2.28, radial));
              foam = max(foam, (froth * .80 + ring * (.07 + breakup * .19)) * (.68 + impact.w * .32));
              slopes += offset / max(.25, radial) * ring * .023;
            }
          }
          float surf = sin(coastDist * 8.4 - lakeTime * 1.75 + slopes.y * 8.5);
          float edge = (1.0 - smoothstep(.11, 1.16, coastDist)) * smoothstep(.45, .98, surf);
          foam = max(foam, edge * (.15 + basin.b * .20));

          vec3 n = normalize(vec3(slopes.x * .79, 1.0, slopes.y * .82));
          float facing = max(0.0, dot(n, eye));
          float fresnel = pow(1.0 - facing, 3.1);
          float bottomLight = .77;
          if (detail > .5) bottomLight = .50 + texture2D(normalMap, p * .27 + slopes * .37 - vec2(lakeTime * .025, lakeTime * -.031)).g * .50;
          vec3 shallow = vec3(.065, .285, .271) * (.82 + bottomLight * .34);
          vec3 abyss = vec3(.013, .083, .126) + slopes.x * .024;
          vec3 color = mix(shallow, abyss, smoothstep(.14, 4.90, depth));
          color = mix(color, vec3(.16, .24, .31), fresnel * .38);
          color = mix(color, color * vec3(.79, .93, 1.11), max(rain, winter * .77));
          color = mix(color, color * vec3(.37, .48, .78), night);
          if (reflection > .0 && reflectUv.w > .0) {
            vec2 coord = reflectUv.xy / reflectUv.w;
            vec2 reflected = coord + slopes * .019 * (.48 + fresnel * .80);
            vec3 mirror = texture2D(tDiffuse, reflected).rgb * vec3(.68, .81, .91);
            vec2 reach = smoothstep(vec2(.002), vec2(.07), min(coord, 1.0 - coord));
            color = mix(color, mirror, (.08 + fresnel * .80) * reflection * reach.x * reach.y);
          }
          vec3 sun = normalize(mix(vec3(.62, .145, -.77), vec3(.335, .31, -.89), night));
          float shimmer = pow(max(dot(reflect(-sun, n), eye), 0.0), 57.0);
          float lane = (p.x - 55.0 + (p.y + 57.0) * .44) * .105;
          float gold = exp(-lane * lane) * pow(max(.0, .42 + slopes.y * 2.9), 4.0) * (.1 + fresnel * .65);
          vec3 shine = mix(vec3(.86, .48, .22), vec3(.27, .46, .79), max(night, winter * .87));
          color += shine * (shimmer * .30 + gold * .22) * (1.0 - foam) * (1.0 - rain * .89);
          color += rainRing * vec3(.074, .124, .185) * (1.0 - night * .40);
          color = mix(color, mix(vec3(.74, .87, .90), vec3(.19, .31, .49), night), foam * .85);
          float attenuation = smoothstep(.27, 5.37, depth / max(.70, facing));
          float alpha = mix(.22 + attenuation * .59 + fresnel * .175, .96, foam);
          float distanceFog = smoothstep(60.0, 255.0, distance(cameraPosition, world));
          vec3 skyTint = mix(vec3(.37, .235, .285), vec3(.25, .32, .42), max(rain, winter));
          color = mix(color, mix(skyTint, vec3(.081, .122, .22), night), distanceFog * .42);
          gl_FragColor = vec4(color, clamp(alpha, .15, .97));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  })
  lake.rotation.x = -Math.PI / 2
  lake.position.y = WATER_LEVEL
  lake.renderOrder = 1
  const material = lake.material as THREE.ShaderMaterial
  material.transparent = true
  material.depthWrite = false
  const uniforms = material.uniforms
  const reflect = lake.onBeforeRender.bind(lake)
  let profile = WATER_PROFILES.low as typeof WATER_PROFILES[WaterQuality]
  const lastPosition = new THREE.Vector3(Infinity, Infinity, Infinity)
  const lastRotation = new THREE.Quaternion()
  let lastMirror = -Infinity
  let lastAspect = 0
  lake.onBeforeRender = (renderer, world, camera, geometry, surface, group) => {
    if (!profile.reflect || camera.position.y <= WATER_LEVEL || !(camera instanceof THREE.PerspectiveCamera)) return
    const now = performance.now() / 1000
    const aspectChanged = camera.aspect !== lastAspect
    const moved = camera.position.distanceToSquared(lastPosition) > .071 || lastRotation.angleTo(camera.quaternion) > .022
    if (!aspectChanged && now - lastMirror < (moved ? profile.interval : profile.interval * 4)) return
    const target = lake.getRenderTarget()
    const height = Math.max(140, Math.round(profile.pixels / Math.max(.90, camera.aspect)))
    if (target.width !== profile.pixels || target.height !== height) target.setSize(profile.pixels, height)
    reflect(renderer, world, camera, geometry, surface, group)
    lastMirror = now
    lastAspect = camera.aspect
    lastPosition.copy(camera.position)
    lastRotation.copy(camera.quaternion)
  }
  scene.add(lake)

  const streams = buildStreams(scene, time, waterLight)
  return {
    setQuality(quality: WaterQuality) {
      profile = WATER_PROFILES[quality]
      uniforms.detail.value = profile.detail
      uniforms.reflection.value = profile.reflect
      streams.setDetail(profile.detail >= 2)
      lastMirror = -Infinity
      if (!profile.reflect) lake.getRenderTarget().setSize(2, 2)
    },
    setEnvironment(weather: ValleyWeather, time: ValleyTime) {
      uniforms.night.value = Number(time === 'night')
      uniforms.rain.value = Number(weather === 'rainy')
      uniforms.winter.value = Number(weather === 'winter')
      waterLight.value = time === 'night' ? .48 : weather === 'rainy' ? .79 : 1
      lastMirror = -Infinity
    },
    update(seconds: number, eye: THREE.Vector3) {
      time.value = uniforms.lakeTime.value = seconds
      streams.update(seconds, profile.particles, eye)
    },
    dispose() { streams.dispose(); lake.dispose(); normals.dispose(); terrain.dispose() },
  }
}
