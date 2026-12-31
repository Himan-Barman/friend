import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ValleyTime, ValleyWeather } from './valleyEnvironment'
import { randomSource } from './voxelModels'

export interface BirdPerch { x: number; y: number; z: number; heading: number }

function birdGeometry() {
  const pieces: THREE.BufferGeometry[] = []
  const tone = new THREE.Color()
  function piece(x: number, y: number, z: number, w: number, h: number, d: number, color: string, wing = 0, turn = 0) {
    const box = new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z)
    const count = box.getAttribute('position').count
    const colors = new Float32Array(count * 3), wings = new Float32Array(count).fill(wing)
    tone.set(color)
    for (let i = 0; i < count; i += 1) tone.toArray(colors, i * 3)
    box.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    box.setAttribute('wing', new THREE.BufferAttribute(wings, 1))
    pieces.push(box)
  }
  piece(0, .36, 0, .42, .42, .61, '#b4a292')
  piece(0, .30, .226, .31, .33, .27, '#e9b59a')
  piece(0, .58, .317, .31, .31, .32, '#9c897c')
  piece(0, .53, .501, .117, .091, .145, '#e5af61')
  piece(0, .355, -.385, .22, .10, .39, '#74616b')
  for (const side of [-1, 1]) {
    piece(side * .157, .602, .395, .032, .064, .060, '#382b35')
    piece(side * .103, .10, .092, .075, .18, .10, '#bd815e')
    piece(side * .101, .045, .155, .080, .051, .173, '#c59672')
    piece(side * .413, .416, -.036, .47, .117, .40, '#a198a3', side, side * .19)
    piece(side * .718, .418, -.13, .26, .089, .27, '#766776', side, side * .26)
    piece(side * .861, .421, -.183, .116, .059, .16, '#e1c4b0', side, side * .36)
  }
  const geometry = mergeGeometries(pieces)
  pieces.forEach((piece) => piece.dispose())
  return geometry
}

export function makeBirds(scene: THREE.Scene, perches: BirdPerch[]) {
  const random = randomSource(39062)
  const geometry = birdGeometry()
  const groups = [
    { x: 1, y: 13, z: 7, width: 22, depth: 17 },
    { x: 42, y: 15.8, z: -21, width: 22, depth: 19 },
    { x: 44, y: 25, z: -55, width: 19, depth: 13 },
  ]
  const flyers = groups.flatMap((group, index) => [0, 1, 2].map((wingman) => ({ ...group, index, wingman, phase: 4.7 + index * 2.05 - wingman * .115, speed: .155 + index * .024 })))
  const perched = perches.map((point, i) => ({ ...point, phase: random() * 31, duration: 27 + random() * 11, size: .59 + random() * .13, index: i }))
  const count = flyers.length + perched.length
  const flaps = new THREE.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('flap', flaps)
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 })
  material.customProgramCacheKey = () => 'valley-bird-wings'
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute float wing; attribute float flap;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      if (abs(wing) > .5) {
        vec2 offset = vec2(transformed.x - wing * .19, transformed.y - .416);
        float angle = flap * wing;
        transformed.xy = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * offset + vec2(wing * .19, .416);
      }
    `)
  }
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.name = 'valley-birds'
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  scene.add(mesh)
  const pose = new THREE.Object3D()
  const tints = ['#fff2e3', '#d9e5ff', '#e8bfd4', '#ffddb5', '#e2dbf7'].map((hex) => new THREE.Color(hex))

  function place(index: number, x: number, y: number, z: number, yaw: number, scale: number, pitch: number, flap: number, tint: number) {
    pose.position.set(x, y, z)
    pose.rotation.set(pitch, yaw, 0, 'YXZ')
    pose.scale.setScalar(scale)
    pose.updateMatrix()
    mesh.setMatrixAt(index, pose.matrix)
    mesh.setColorAt(index, tints[tint % tints.length])
    flaps.setX(index, flap)
  }

  return (t: number, weather: ValleyWeather, time: ValleyTime, density: number) => {
    let index = 0
    for (const bird of flyers) {
      if (bird.wingman > 0 && (time === 'night' || weather === 'rainy')) continue
      if (bird.wingman === 2 && density < .4 && bird.index !== 0) continue
      const a = t * bird.speed + bird.phase
      const x = bird.x + Math.cos(a) * bird.width, z = bird.z + Math.sin(a) * bird.depth - bird.wingman * 1.2
      const y = bird.y + Math.sin(a * 2 + bird.phase) * 1.4 - (weather === 'rainy' ? 2.3 : 0)
      const yaw = Math.atan2(-Math.sin(a) * bird.width, Math.cos(a) * bird.depth)
      const flap = .28 + Math.sin(t * 10.55 + bird.wingman * 1.3) * (.39 + .22 * Math.sin(a * 2.1))
      place(index++, x, y, z, yaw, 1.08 - bird.wingman * .08, .06 * Math.sin(a), flap, bird.index + bird.wingman)
    }
    for (const bird of perched) {
      const cycle = (t + bird.phase) % bird.duration
      const flying = weather !== 'rainy' && time === 'day' && cycle > bird.duration - 4.3
      let { x, y, z, heading } = bird
      let flap = -1.39
      if (flying) {
        const arc = (cycle - bird.duration + 4.3) / 4.3
        const turn = arc * Math.PI * 2
        x += Math.sin(heading + turn) * 1.9 - Math.sin(heading) * 1.9
        z += Math.cos(heading + turn) * 1.9 - Math.cos(heading) * 1.9
        y += Math.sin(Math.PI * arc) * 4.1
        heading += turn + Math.PI / 2
        flap = .30 + Math.sin(t * 14 + bird.phase) * .62
      } else {
        y += Math.max(0, Math.sin(t * 2.1 + bird.phase)) ** 7 * .083
        heading += Math.sin(t * 1.23 + bird.phase) * .27
      }
      place(index++, x, y, z, heading, bird.size, flying ? -.071 : .044 * Math.sin(t + bird.phase), flap, bird.index)
    }
    mesh.count = index
    mesh.instanceMatrix.needsUpdate = flaps.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
}
