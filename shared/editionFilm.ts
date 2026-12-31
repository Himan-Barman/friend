import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildTrees } from '../valley/src/valleyTrees'
import { createVoxelMaterials, makeGlowTexture } from '../valley/src/voxelMaterials'
import { Blocks, randomSource } from '../valley/src/voxelModels'

type Edition = 'portal' | 'valley'
type Point = [number, number, number]
const TAU = Math.PI * 2
const ease = THREE.MathUtils.smoothstep
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']

function sky(scene: THREE.Scene, grove: boolean) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(176, 28, 16), new THREE.ShaderMaterial({
    uniforms: { grove: { value: Number(grove) } },
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 direction;
      void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float grove; varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        float height = smoothstep(-.125, .48, ray.y);
        float sunset = max(0.0, dot(ray, normalize(vec3(.19,.12,-1.0))));
        float fill = pow(max(0.0, dot(ray, normalize(vec3(-.38,.08,-1.0)))), 5.0);
        vec3 dusk = mix(vec3(.126,.075,.133), vec3(.016,.014,.046), height);
        vec3 horizon = mix(vec3(.34,.139,.188), vec3(.027,.023,.071), height);
        vec3 color = mix(dusk + vec3(.077,.031,.055) * fill, horizon, grove);
        color += grove * (vec3(.70,.24,.075) * pow(sunset, 22.0) + vec3(.78,.37,.13) * pow(sunset, 410.0));
        color += grove * vec3(1.15,.76,.51) * smoothstep(.99926, .99943, sunset);
        float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453);
        gl_FragColor = vec4(color + (dither - .5) * .012, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  sky.renderOrder = -5
  scene.add(sky)
}

function addGlow(scene: THREE.Object3D, map: THREE.Texture, color: string, point: Point, size: number, opacity: number) {
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
  glow.position.set(...point)
  glow.scale.set(size, size, 1)
  scene.add(glow)
  return glow
}

function light(scene: THREE.Scene, color: string, intensity: number, position: Point) {
  const source = new THREE.DirectionalLight(color, intensity)
  source.position.set(...position)
  scene.add(source)
  return source
}

function makeDust(scene: THREE.Scene, map: THREE.Texture, grove: boolean) {
  const random = randomSource(grove ? 29441 : 9031)
  const particles = Array.from({ length: grove ? 78 : 96 }, () => ({
    x: (random() - .5) * (grove ? 27 : 19), y: grove ? .65 + random() * 7 : (random() - .5) * 11,
    z: (random() - .62) * (grove ? 37 : 17), phase: random() * TAU, speed: .14 + random() * .56,
  }))
  const positions = new THREE.BufferAttribute(new Float32Array(particles.length * 3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const shades = new Float32Array(particles.length * 3)
  particles.forEach((_, index) => new THREE.Color(index % 4 === 0 ? '#f1badc' : '#f9cc95').toArray(shades, index * 3))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', new THREE.BufferAttribute(shades, 3))
  const material = new THREE.PointsMaterial({ map, size: grove ? .12 : .083, vertexColors: true, transparent: true, opacity: .81, blending: THREE.AdditiveBlending, depthWrite: false })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  return (time: number) => {
    particles.forEach(({ x, y, z, phase, speed }, index) => positions.setXYZ(index,
      x + Math.sin(time * speed + phase) * .40, y + Math.cos(time * .38 + phase) * .61, z + time * speed * .24))
    positions.needsUpdate = true
  }
}

function makeEmblem(glowMap: THREE.Texture) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, .15, 220)
  const heart = new THREE.Group()
  sky(scene, false)
  scene.add(new THREE.HemisphereLight('#f3bddb', '#492740', 2.36), heart)
  light(scene, '#ffdbac', 4.05, [-3, 6, 5])
  light(scene, '#a5a7ff', 2.8, [4, 1, -5])
  const glint = new THREE.PointLight('#ffbc90', 21, 9)
  scene.add(glint)

  const cube = new RoundedBoxGeometry(.456, .456, .60, 2, .046)
  const pink = ['#f4739f', '#d94e83', '#ff9dac', '#c43e76', '#e87a9e'].map((color) => new THREE.MeshPhysicalMaterial({
    color, metalness: .36, roughness: .27, clearcoat: .82, clearcoatRoughness: .18, emissive: '#570d35', emissiveIntensity: .20,
  }))
  const trimGeo = new RoundedBoxGeometry(.475, .475, .53, 2, .047)
  const roseGold = new THREE.MeshStandardMaterial({ color: '#eab591', metalness: .55, roughness: .37, emissive: '#884d3a', emissiveIntensity: .17 })
  const seal = new THREE.MeshBasicMaterial({ color: '#ebb987', transparent: true, opacity: .59, toneMapped: false })
  const ink = new THREE.MeshBasicMaterial({ color: '#bb858b', transparent: true, opacity: .33, toneMapped: false })
  const random = randomSource(9828)
  const blocks: { mesh: THREE.Group; x: number; y: number; release: number; spin: number }[] = []
  HEART.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell !== '1') return
    const mesh = new THREE.Group()
    const face = new THREE.Mesh(cube, pink[(x + y * 2) % pink.length])
    const border = new THREE.Mesh(trimGeo, roseGold)
    border.position.z = -.081
    mesh.add(border, face)
    heart.add(mesh)
    blocks.push({ mesh, x: (x - 3) * .482, y: (2.35 - y) * .482, release: random(), spin: random() - .5 })
  }))

  const orbit = new THREE.Group()
  const radius = 2.35
  for (const [size, arc, angle, thickness] of [[radius, TAU, 0, .011], [2.54, Math.PI * .90, .06, .016], [2.58, Math.PI * .46, 3.66, .012], [2.13, TAU, 0, .009]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(size, thickness, 6, 100, arc), size < radius ? ink : seal)
    ring.rotation.z = angle
    orbit.add(ring)
  }
  const tick = new THREE.BoxGeometry(.008, .076, .008)
  const longTick = new THREE.BoxGeometry(.012, .13, .012)
  const shortMarks = new THREE.InstancedMesh(tick, ink, 40)
  const longMarks = new THREE.InstancedMesh(longTick, seal, 8)
  const tickPose = new THREE.Object3D()
  let shortIndex = 0, longIndex = 0
  for (let i = 0; i < 48; i += 1) {
    const a = i * TAU / 48
    tickPose.position.set(Math.sin(a) * 2.445, Math.cos(a) * 2.445, .02)
    tickPose.rotation.z = -a
    tickPose.updateMatrix()
    if (i % 6 === 0) longMarks.setMatrixAt(longIndex++, tickPose.matrix)
    else shortMarks.setMatrixAt(shortIndex++, tickPose.matrix)
  }
  orbit.add(shortMarks, longMarks)
  scene.add(orbit)
  const rim = addGlow(scene, glowMap, '#d04b86', [0, -.05, -.72], 8.8, .60)
  const halo = addGlow(scene, glowMap, '#ffc195', [-.89, .92, -.38], 3.7, .43)
  const dust = makeDust(scene, glowMap, false)

  return { scene, camera, update(phase: number, time: number) {
    const opening = ease(phase, .61, 1)
    const close = ease(phase, .18, .99)
    const drift = Math.sin(time * 1.2) * .087
    camera.position.set(.15 + (1 - phase) * .88 - .53 * close, .27 + .23 * (1 - phase), 9.8 - 4.1 * close)
    camera.lookAt(0, .07, 0)
    heart.rotation.set(.07 + drift, -.22 + phase * .47, -.046 + phase * .075)
    orbit.rotation.set(.11 - .23 * close, -.29 + .22 * close, .26 + phase * .98)
    orbit.scale.setScalar(1 + .17 * opening)
    glint.position.set(-2.6 + phase * 5.6, 1.1, 2.85)
    halo.position.x = -1.05 + 1.89 * phase
    halo.material.opacity = .31 + opening * .31
    rim.scale.setScalar(8.8 + 2.5 * opening)
    for (const { mesh, x, y, release, spin } of blocks) {
      const part = ease(phase, .55 + release * .18, .99)
      const burst = part * (.45 + release * .70)
      mesh.position.set(x * (1 + burst * .64), y * (1 + burst * .57) + drift + spin * part * .75, part * (.3 + release * 2.8))
      mesh.rotation.set(part * spin * 2.2, part * (release - .5) * 2.4, part * spin * 1.95)
    }
    dust(time)
  } }
}

function water(scene: THREE.Scene) {
  const clock = { value: 0 }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(160, 170), new THREE.ShaderMaterial({
    uniforms: { clock },
    vertexShader: `varying vec2 waterPoint; varying float distanceToEye;
      void main() { vec4 p = modelViewMatrix * vec4(position,1.0); distanceToEye = -p.z;
        waterPoint = position.xy; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float clock; varying vec2 waterPoint; varying float distanceToEye;
      void main() {
        vec2 p = waterPoint;
        float wave = sin(p.y*9.6 + sin(p.x*1.7) + clock*1.45) + .63*sin(p.y*6.2 - p.x*4.1 - clock*.81);
        float ripples = smoothstep(.62,1.52,wave) * (1.0 - smoothstep(18.,57.,distanceToEye));
        float moon = exp(-abs(p.x-5.2 + sin(p.y*.28)*1.55) * .24);
        float banks = exp(-abs(abs(p.x)-3.8)*.73 - abs(p.y-7.9)*.055);
        vec3 reflection = vec3(.065,.074,.137) + vec3(.19,.082,.072) * moon;
        reflection += ripples * (vec3(.078,.065,.092) + vec3(.43,.159,.061)*(moon*.55 + banks*.60));
        reflection = mix(reflection, vec3(.265,.16,.23), smoothstep(24.,103.,distanceToEye));
        gl_FragColor = vec4(reflection, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(0, -.33, -27)
  scene.add(mesh)
  return clock
}

function mountains(scene: THREE.Scene) {
  const random = randomSource(7912)
  const geometry = new THREE.IcosahedronGeometry(1, 0)
  for (const [depth, shade, height] of [[-61, '#603a59', 10], [-43, '#4b314f', 8], [-29, '#33263d', 6]] as const) {
    const material = new THREE.MeshLambertMaterial({ color: shade, flatShading: true, emissive: shade, emissiveIntensity: .37 })
    for (let i = -5; i < 6; i += 1) {
      const peak = new THREE.Mesh(geometry, material)
      const gap = 1 - .68 * Math.exp(-((i * .63) ** 2))
      peak.position.set(i * 8.3 + random() * 1.9, -.85, depth - random() * 4.3)
      peak.scale.set(6 + random() * 5, height * (.62 + .48 * random()) * gap, 4 + random() * 6)
      peak.rotation.set(random() * .29, random() * TAU, (random() - .5) * .6)
      scene.add(peak)
    }
  }
}

function makeGrove(glowMap: THREE.Texture) {
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2('#62435f', .022)
  const camera = new THREE.PerspectiveCamera(42, 1, .17, 230)
  sky(scene, true)
  mountains(scene)
  const waterClock = water(scene)
  scene.add(new THREE.HemisphereLight('#d2bbef', '#756487', 1.58))
  light(scene, '#ffc28e', 3.3, [3.4, 7.1, -10.6])
  light(scene, '#caaeff', 1.78, [-8, 5, 7])
  const warm = new THREE.PointLight('#ffbc78', 50, 19, 2)
  warm.position.set(-.9, 3.25, -3.8)
  scene.add(warm)
  const { materials, time: treeClock, weather } = createVoxelMaterials()
  const random = randomSource(7962)
  const rocks = new Blocks('stone')
  const timber = new Blocks('wood')
  const fill = new Blocks()
  const bulbs = new Blocks()
  const forest = buildTrees(scene, materials, treeClock, weather)
  const rock = ['#665068', '#6b5263', '#7b6475', '#534759', '#83717b']
  const stone = ['#a18a91', '#927986', '#80697b', '#b09598']

  for (const [x, z, size] of [[-6.3, 4, 1.20], [6.9, 3.2, 1.42], [-5.7, -3.9, 1.18], [5.1, -7, 1.24], [-7.9, -13.1, 1.38], [8.05, -15, 1.58], [-3.4, -16.5, .84], [4.35, -23.2, .98]] as const) {
    const meadow = random() < .44 ? '#64716c' : '#7e766c'
    for (let layer = 0; layer < 3; layer += 1) {
      const spread = (2.86 - layer * .58) * size
      rocks.add(x, -.31 + layer * .19, z, spread, .21, spread * .84, layer === 2 ? meadow : rock[layer + 1], layer * .14)
    }
    for (let i = 0; i < 12; i += 1) {
      const angle = i * TAU / 12
      rocks.add(x + Math.cos(angle) * size * 1.48, -.15 + random() * .09, z + Math.sin(angle) * size * 1.31,
        .48 + random() * .92, .29 + random() * .31, .42 + random() * .48, rock[i % rock.length], angle)
    }
    forest.cherry(x, .10, z, size, size * .63, x > 0 && z < -6 && z > -14, size > 1.35, false, true)
  }

  function lantern(x: number, y: number, z: number, size: number) {
    bulbs.add(x, y, z, size * .77, size, size * .79, '#ffe3a6')
    fill.add(x, y + size * .56, z, size * 1.12, size * .20, size * 1.12, '#583a47')
    fill.add(x, y - size * .56, z, size, size * .16, size, '#583a47')
    for (const side of [-1, 1]) for (const end of [-1, 1]) fill.add(x + side * size * .44, y, z + end * size * .44, size * .10, size * 1.12, size * .10, '#5f3d4b')
    addGlow(scene, glowMap, '#ffb06b', [x, y, z], size * 5.2, .78)
  }

  // The stone terrace meets a timber bridge leading toward the blossom gate.
  for (let row = -54; row < 43; row += 1) {
    const z = row * .46
    const x = Math.sin(row * .092) * (z < -4.1 ? .95 : .28)
    const y = .048 + .16 * Math.sin(Math.max(0, 1 - Math.abs(z + 1.8) * .115) * Math.PI / 2)
    for (let col = -4; col <= 4; col += 1) {
      const bridge = z > -4.1 && z < 3.9
      const tint = bridge ? ['#8d6460', '#976f63', '#9c7368'][(row + col + 32) % 3] : stone[(row + col * 3 + 100) % 4]
      const planks = bridge ? timber : rocks
      planks.add(x + col * .43, y - .08, z, .424, bridge ? .20 : .22, .456, tint)
    }
    for (const side of [-1, 1]) {
      rocks.add(x + side * 2.04, y - .11, z, .30, .30, .466, '#65506b')
      if ((row + 12) % 9 !== 0) continue
      const px = x + side * 1.91
      rocks.add(px, y + .25, z, .26, .50, .27, '#77616f')
      lantern(px, y + .62, z, .255)
      if (z > -3.7 && z < 3.5) timber.beam([px, y + .42, z], [px, y + .44, z + 3.85], .09, .094, '#76505a')
    }
  }
  const gateZ = -6.6
  for (const side of [-1, 1]) {
    const x = side * 2.03
    rocks.add(x, .27, gateZ, .78, .52, .76, '#b38c8a')
    timber.add(x, 1.81, gateZ, .37, 3.00, .42, '#854b5d')
    timber.beam([x, 2.13, gateZ], [side * 1.14, 3.19, gateZ], .15, .22, '#ad6978')
    lantern(side * 1.22, 2.57, gateZ + .26, .34)
  }
  timber.add(0, 3.25, gateZ, 5.13, .24, .60, '#a86773')
  timber.add(0, 3.58, gateZ, 5.68, .142, .65, '#d29a87')
  timber.add(0, 3.81, gateZ, 5.95, .18, .82, '#674657')
  timber.beam([-2.93, 3.81, gateZ], [-3.24, 4.00, gateZ], .16, .73, '#835e6d')
  timber.beam([2.93, 3.81, gateZ], [3.24, 4.00, gateZ], .16, .73, '#835e6d')
  addGlow(scene, glowMap, '#f59695', [0, 2.0, gateZ - .35], 6.9, .43)

  rocks.build(scene, materials, false)
  timber.build(scene, materials, false)
  fill.build(scene, materials, false)
  bulbs.build(scene, new THREE.MeshBasicMaterial({ toneMapped: false }), false)
  const { fallingBlossoms } = forest.finish()
  const dust = makeDust(scene, glowMap, true)

  return { scene, camera, update(phase: number, time: number) {
    const dolly = ease(phase, 0, 1)
    const aspect = camera.aspect
    camera.position.set(-1.05 + dolly * 1.30, 2.34 + .83 * dolly, 13.60 - 7.79 * dolly + (aspect < .88 ? 1.25 + dolly * 1.2 : 0))
    camera.lookAt(.03, 2.12 - .30 * dolly, -7.5 - dolly * 2.25)
    waterClock.value = treeClock.value = time
    dust(time)
    fallingBlossoms(time, .71, camera.position, .15)
  } }
}

export function createEditionFilm(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.13
  const context = renderer.getContext()
  const debug = context.getExtension('WEBGL_debug_renderer_info')
  const software = debug && /swiftshader|llvmpipe|software/i.test(String(context.getParameter(debug.UNMASKED_RENDERER_WEBGL)))
  const pixelBudget = software ? 360_000 : 1_260_000
  const glow = makeGlowTexture()
  const emblem = makeEmblem(glow)
  const grove = makeGrove(glow)
  let width = 0, height = 0

  function render(edition: Edition, progress: number) {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    if (width !== w || height !== h) {
      width = w
      height = h
      const aspect = w / h
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(pixelBudget / (w * h))))
      renderer.setSize(w, h, false)
      emblem.camera.aspect = grove.camera.aspect = aspect
      emblem.camera.fov = aspect < .85 ? 48 : 37
      grove.camera.fov = aspect < .85 ? 52 : 41
      emblem.camera.updateProjectionMatrix()
      grove.camera.updateProjectionMatrix()
    }
    const beforeHandoff = progress < .58
    const scene = (edition === 'valley') === beforeHandoff ? emblem : grove
    const beat = beforeHandoff ? progress / .58 : (progress - .58) / .42
    const phase = edition === 'valley' ? beat : 1 - beat
    scene.update(phase, progress * 5)
    renderer.render(scene.scene, scene.camera)
  }

  function dispose() {
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()
    const textures = new Set<THREE.Texture>([glow])
    for (const { scene } of [emblem, grove]) scene.traverse((item) => {
      if (item instanceof THREE.InstancedMesh) item.dispose()
      if (item instanceof THREE.Mesh || item instanceof THREE.Points || item instanceof THREE.Sprite) {
        if (!(item instanceof THREE.Sprite)) geometries.add(item.geometry)
        for (const material of Array.isArray(item.material) ? item.material : [item.material]) {
          materials.add(material)
          if ('map' in material && material.map instanceof THREE.Texture) textures.add(material.map)
        }
      }
    })
    for (const geometry of geometries) geometry.dispose()
    for (const material of materials) material.dispose()
    for (const texture of textures) texture.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }

  return { render, dispose, frameInterval: software || canvas.clientWidth < 650 ? 33 : 14 }
}
