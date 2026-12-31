import * as THREE from 'three'
import type { ValleyTime, ValleyWeather } from './valleyEnvironment'
import { randomSource } from './voxelModels'

export const ATMOSPHERE = {
  normal: {
    day: { sky: ['#fac1a1', '#c588b7', '#7874aa'], fog: '#bf95a8', density: .0030, skyLight: '#ede1fb', groundLight: '#93817b', ambient: 1.02, sun: '#ffd4a1', direct: 2.56 },
    night: { sky: ['#394664', '#253158', '#101832'], fog: '#465583', density: .0035, skyLight: '#a9bdff', groundLight: '#6c6986', ambient: .82, sun: '#99b6ff', direct: .67 },
  },
  rainy: {
    day: { sky: ['#b3bec8', '#788ca4', '#465774'], fog: '#9babbe', density: .0087, skyLight: '#ccdfff', groundLight: '#8b8590', ambient: 1.24, sun: '#c8d5ee', direct: 1.09 },
    night: { sky: ['#354b64', '#293b56', '#121e36'], fog: '#405570', density: .0080, skyLight: '#9eadd8', groundLight: '#565c79', ambient: .84, sun: '#9bb7e6', direct: .50 },
  },
  winter: {
    day: { sky: ['#d9e6ef', '#b1c6de', '#768fae'], fog: '#b7c7da', density: .0054, skyLight: '#e1edff', groundLight: '#a1adc1', ambient: 1.25, sun: '#ffedda', direct: 1.80 },
    night: { sky: ['#526284', '#303f66', '#13213a'], fog: '#63789e', density: .0056, skyLight: '#bccfff', groundLight: '#7582a4', ambient: .95, sun: '#b3c9ff', direct: .69 },
  },
} as const

export function makePrecipitation(scene: THREE.Scene) {
  const count = 1120, random = randomSource(66283)
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < count; i += 1) seeds.set([random() * 68, random() * 44, random() * 68, random()], i * 4)
  const quad = new THREE.PlaneGeometry(1, 1)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.index = quad.index
  geometry.attributes = quad.attributes
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4))
  quad.dispose()
  const uniforms = {
    anchor: { value: new THREE.Vector3() }, age: { value: 0 }, snow: { value: 0 }, night: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
    vertexShader: /* glsl */ `attribute vec4 seed; uniform vec3 anchor; uniform float age; uniform float snow;
      varying vec2 shape; varying float strength;
      void main() {
        float fall = mix(25.0 + seed.w * 8.0, 1.5 + seed.w * 1.4, snow);
        float drift = mix(3.4, .78, snow);
        vec3 flow = vec3(age * drift, -age * fall, age * drift * .44);
        flow.xz += vec2(sin(age * 1.1 + seed.w * 24.0), cos(age * .97 + seed.y)) * 1.18 * snow;
        vec3 region = vec3(68.0, 44.0, 68.0);
        vec3 at = anchor + mod(seed.xyz + flow - anchor, region) - vec3(34.0, 13.0, 34.0);
        vec4 projected = viewMatrix * vec4(at, 1.0);
        float distance = length(projected.xyz);
        strength = smoothstep(.65, 3.5, distance) * (1.0 - smoothstep(26.0, 42.0, distance));
        vec2 size = mix(vec2(.048, .91 + seed.w * .71), vec2(.14 + .12 * seed.w), snow);
        vec2 pixel = position.xy * size;
        pixel.x -= pixel.y * .17 * (1.0 - snow);
        projected.xy += pixel;
        shape = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * projected;
      }`,
    fragmentShader: /* glsl */ `uniform float snow; uniform float night; varying vec2 shape; varying float strength;
      void main() {
        float drop = (1.0 - abs(shape.x) * .66) * (1.0 - smoothstep(.15, 1.0, abs(shape.y)));
        float flake = 1.0 - smoothstep(.45, 1.0, abs(shape.x) * .64 + abs(shape.y) * .65);
        vec3 daylight = mix(vec3(.64, .76, .86), vec3(.94, .98, 1.0), snow);
        vec3 moonlight = mix(vec3(.46, .60, .78), vec3(.71, .82, .98), snow);
        gl_FragColor = vec4(mix(daylight, moonlight, night), mix(drop * .36, flake * .83, snow) * strength);
      }`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 8
  scene.add(mesh)
  return (weather: ValleyWeather, time: ValleyTime, clock: number, camera: THREE.Vector3, density: number, sheltered: boolean) => {
    mesh.visible = weather !== 'normal' && !sheltered
    if (!mesh.visible) return
    geometry.instanceCount = Math.floor(count * (.5 + density * .5) * (weather === 'winter' ? .67 : 1))
    uniforms.anchor.value.copy(camera)
    uniforms.age.value = clock
    uniforms.snow.value = Number(weather === 'winter')
    uniforms.night.value = Number(time === 'night')
  }
}
