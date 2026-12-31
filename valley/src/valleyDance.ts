import * as THREE from 'three'
import { makeValleyCharacters, type ValleyAvatar } from './valleyCharacters'
import { buildTrees } from './valleyTrees'
import { createVoxelMaterials, makeGlowTexture } from './voxelMaterials'
import { Blocks, randomSource } from './voxelModels'

const TURN = Math.PI * 2
const DOWN = new THREE.Vector3(0, -1, 0)
const SHORE = -.46
const FLOOR = .03

function sky(scene: THREE.Scene) {
  const background = new THREE.Mesh(new THREE.SphereGeometry(89, 20, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 direction;
      void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        vec3 moon = normalize(vec3(-.245, .095, -1.));
        float glow = max(0.0, dot(ray, moon));
        float height = smoothstep(-.04, .64, ray.y);
        vec3 gradient = mix(vec3(.35, .123, .24), vec3(.035, .031, .113), height);
        gradient += vec3(.41, .185, .30) * pow(glow, 84.0);
        gradient += vec3(.20, .16, .24) * pow(glow, 694.0);
        float disc = smoothstep(.99901, .99918, glow);
        float texture = .95 + .052 * sin(ray.x * 188.0 + sin(ray.y * 295.0));
        gl_FragColor = vec4(mix(gradient, vec3(1., .82, .69) * texture, disc), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  scene.add(background)
  const random = randomSource(3974)
  const stars = Array.from({ length: 185 }, () => new THREE.Vector3((random() - .5) * 97, 3.6 + random() * 37, -56 + random() * 9))
  scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(stars),
    new THREE.PointsMaterial({ color: '#ffe0ed', size: .085, transparent: true, opacity: .73, fog: false })))
}

function buildDanceGarden(scene: THREE.Scene) {
  const { materials, time, weather } = createVoxelMaterials()
  const random = randomSource(59472)
  const paint = new Blocks()
  const stone = new Blocks('stone')
  const beams = new Blocks('wood')
  const glow = new Blocks()
  const gold = new THREE.MeshStandardMaterial({ color: '#cd9a72', metalness: .22, roughness: .59 })

  const platformMaterial = materials.stone.clone()
  platformMaterial.color.set('#795978')
  platformMaterial.customProgramCacheKey = materials.stone.customProgramCacheKey
  platformMaterial.onBeforeCompile = materials.stone.onBeforeCompile
  const platform = new THREE.Mesh(new THREE.CylinderGeometry(4.62, 4.82, .35, 36), platformMaterial)
  platform.position.y = FLOOR - .175
  scene.add(platform)
  for (const radius of [2.63, 3.88, 4.42]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + (radius > 4 ? .038 : .020), 88), gold)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = FLOOR + .004
    scene.add(ring)
  }
  for (let point = 0; point < 48; point += 1) {
    const angle = point * TURN / 48
    const radius = point % 4 === 0 ? 3.96 : 4.03
    paint.add(Math.cos(angle) * radius, FLOOR + .008, Math.sin(angle) * radius, .068, .012, .068, point % 4 === 0 ? '#ffc38f' : '#c188a2', -angle + .785)
  }
  for (let point = 0; point < 16; point += 1) {
    const angle = point * TURN / 16
    const radius = point % 2 === 0 ? 2.43 : 1.88
    paint.add(Math.cos(angle) * radius, FLOOR + .007, Math.sin(angle) * radius, .14, .012, .045, '#b897a1', -angle)
  }

  const pools: THREE.Vector3[] = []
  function lantern(x: number, y: number, z: number, size: number) {
    glow.add(x, y, z, size * .76, size * .91, size * .76, '#ffcc91')
    paint.add(x, y + size * .53, z, size, size * .17, size, '#764153')
    paint.add(x, y - size * .53, z, size, size * .17, size, '#482c4a')
    for (const dx of [-.44, .44]) for (const dz of [-.44, .44]) {
      paint.add(x + dx * size, y, z + dz * size, size * .085, size * 1.08, size * .085, '#633e58')
    }
    pools.push(new THREE.Vector3(x, y, z))
  }
  for (const side of [-1, 1]) {
    for (const [x, z] of [[2.84, .85], [3.1, -1.95], [1.80, -3.52]]) {
      stone.add(side * x, .11, z, .53, .17, .53, '#a17886')
      stone.add(side * x, .35, z, .31, .32, .31, '#a4899e')
      stone.add(side * x, .53, z, .40, .12, .40, '#c7a1aa')
      lantern(side * x, .72, z, .29)
    }
    const x = side * 3.17, z = -3.02
    beams.add(x, 1.86, z, .18, 3.84, .20, '#9c687e')
    beams.add(x + side * .13, 3.68, z, .65, .15, .29, '#bd8192')
    beams.beam([x, 3.45, z], [x - side * .66, 3.85, z], .12, .14, '#a56c7c')
  }
  const cable = (x: number): THREE.Vector3Tuple => [x, 3.42 + .42 * (x / 3.17) ** 2, -3.02]
  for (let index = 0; index < 16; index += 1) {
    const a = cable(-3.17 + index * 6.34 / 16)
    const b = cable(-3.17 + (index + 1) * 6.34 / 16)
    beams.beam(a, b, .025, .027, '#9c6e76')
    if (index % 2 === 0) lantern(a[0], a[1] - .12, a[2], .16)
    else pools.push(new THREE.Vector3(...a))
  }

  for (let index = 0; index < 170; index += 1) {
    const angle = random() * TURN
    const distance = 2.66 + random() * 1.62
    const x = Math.cos(angle) * distance, z = Math.sin(angle) * distance
    const size = .035 + random() * .105
    paint.add(x, FLOOR + .014, z, size, .014, size * .69, index % 3 === 0 ? '#e8a6b1' : '#bd779a', angle)
  }
  stone.build(scene, materials)
  paint.build(scene, materials)
  beams.build(scene, materials)
  glow.build(scene, new THREE.MeshBasicMaterial({ color: '#fff3dd', toneMapped: false }), false)
  scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pools), new THREE.PointsMaterial({
    map: makeGlowTexture(), color: '#ffae77', size: .91, transparent: true, opacity: .78, depthWrite: false, blending: THREE.AdditiveBlending,
  })))

  const forest = buildTrees(scene, materials, time, weather)
  const shoreMaterial = new THREE.MeshStandardMaterial({ color: '#433955', roughness: .96, flatShading: true })
  const islands = [[-6.1, -4.8, 1.01], [5.9, -5.2, .98], [-8.1, -10.7, 1.43], [9.1, -10.3, 1.46], [-2.7, -12.7, .86], [3.2, -14.1, 1.02]]
  for (const [index, [x, z, size]] of islands.entries()) {
    const island = new THREE.Mesh(new THREE.CylinderGeometry(size * 2, size * 2.28, .82, 9), shoreMaterial)
    island.position.set(x, -.45, z)
    island.rotation.y = index * .61
    scene.add(island)
    forest.cherry(x, -.04, z, size, size * .63, index === 1 || index === 4, index === 2 || index === 3, false, true)
  }
  const { fallingBlossoms } = forest.finish()
  const distant = new THREE.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 14; i += 1) {
    const mountain = new THREE.Mesh(distant, shoreMaterial)
    mountain.position.set(-38 + i * 6, -2 + random() * 1.8, -27 - random() * 15)
    mountain.scale.set(5 + random() * 4, 3 + random() * 4.5, 3 + random() * 5)
    mountain.rotation.set(random() * .3, random() * TURN, (random() - .5) * .4)
    scene.add(mountain)
  }

  const lake = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.ShaderMaterial({
    uniforms: { clock: time },
    vertexShader: `varying vec2 lakePosition;
      void main() { lakePosition = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float clock; varying vec2 lakePosition;
      void main() {
        vec2 p = lakePosition;
        float a = sin(p.y * 9.8 + p.x * 2.9 + sin(p.x * 1.4 - clock * .7) + clock * 1.6);
        float b = sin(p.y * 14.2 - p.x * 6.2 + clock * 1.25);
        float stripes = smoothstep(.56, 1.6, a + b * .76);
        float moon = exp(-abs(p.x + 3.8 + sin(p.y * .71 + clock) * .70) * .43);
        float nearLight = exp(-abs(abs(p.x) - 3.3) * .92 - abs(p.y - 2.6) * .21);
        vec3 color = vec3(.048, .053, .111) + vec3(.076, .026, .060) * smoothstep(-3., 37., p.y);
        color += stripes * (vec3(.18, .092, .173) * (.23 + moon * .85) + vec3(.29, .13, .095) * nearLight);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  lake.rotation.x = -Math.PI / 2
  lake.position.y = SHORE
  scene.add(lake)
  return (seconds: number, eye: THREE.Vector3) => {
    time.value = seconds
    fallingBlossoms(seconds, .58, eye, 0)
  }
}

function pointArm(avatar: ValleyAvatar, index: number, target: THREE.Vector3) {
  const hand = avatar.arms[index]
  const local = target.clone().sub(avatar.group.position).applyQuaternion(avatar.group.quaternion.clone().invert()).sub(hand.position)
  hand.quaternion.setFromUnitVectors(DOWN, local.normalize())
}

function dance(brishti: ValleyAvatar, himan: ValleyAvatar, beats: number, seconds: number, reduced: boolean) {
  const { smoothstep } = THREE.MathUtils
  const count = ((beats % 32) + 32) % 32
  const phrase = TURN * count / 32
  const sway = Math.sin(beats * Math.PI / 2)
  const pulse = Math.sin(beats * Math.PI)
  const opening = smoothstep(count, 9, 13) * (1 - smoothstep(count, 19, 23))
  const turn = smoothstep(count, 13, 17)
  const lift = smoothstep(count, 11, 14) * (1 - smoothstep(count, 17.5, 20))
  const orbit = .47 * Math.sin(phrase) + .18 * Math.sin(phrase * 2)
  const radius = .54 + .055 * sway + .30 * opening
  const travel = .29 * Math.sin(phrase * 2)
  const front = Math.cos(orbit)
  const across = Math.sin(orbit)

  for (const [index, avatar] of [brishti, himan].entries()) {
    const side = index === 0 ? -1 : 1
    const step = pulse * side
    avatar.group.position.set(travel + side * radius * front, FLOOR + .014 + .034 * Math.abs(step), side * radius * across + .07 * sway)
    const partnerYaw = -side * Math.PI / 2 - orbit
    const rotation = index === 0 && !reduced ? TURN * turn : 0
    avatar.group.rotation.set(.022 * step, partnerYaw + rotation + .24 * side * opening, .027 * sway)
    avatar.head.rotation.set(.04 * sway, .16 * side * opening, -.041 * side * sway)
    for (let foot = 0; foot < 2; foot += 1) {
      const stride = foot === 0 ? step : -step
      avatar.feet[foot].rotation.set(.19 * stride, .053 * sway, (foot === 0 ? -1 : 1) * (.053 + .038 * sway))
      avatar.feet[foot].position.y = .878 + Math.max(0, stride) * .073
    }
    const free = avatar.arms[index === 0 ? 1 : 0]
    free.rotation.set(-.26 + .19 * step - .36 * opening, 0, side * (.19 + .50 * opening))
    avatar.animateDetails(seconds, .7 + 2 * lift + 1.25 * Math.abs(step), reduced)
  }
  const shoulderGuide = new THREE.Vector3(travel - .15 * lift, 1.18 + .57 * lift, .24 + .13 * sway + .27 * opening)
  pointArm(brishti, 0, shoulderGuide)
  pointArm(himan, 1, shoulderGuide)
}

function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
    geometries.add(object.geometry)
    if (object instanceof THREE.InstancedMesh) object.dispose()
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material)
      if ('map' in material && material.map instanceof THREE.Texture) textures.add(material.map)
    }
  })
  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
  textures.forEach((texture) => texture.dispose())
}

export function mountValleyDance(mount: HTMLDivElement, timeline: () => { time: number; beat?: number; offset?: number }, onFailure: () => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4))
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2('#522c5c', .022)
  const camera = new THREE.PerspectiveCamera(37, 1, .15, 100)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const { brishti, himan } = makeValleyCharacters()()
  brishti.setOutfit('normal', 'night')
  himan.setOutfit('normal', 'night')
  sky(scene)
  const garden = buildDanceGarden(scene)
  const key = new THREE.DirectionalLight('#ffd7b7', 2.35)
  key.position.set(-3.2, 7, 4.8)
  const rim = new THREE.DirectionalLight('#e5a5ff', 1.7)
  rim.position.set(5.4, 4.8, -6)
  scene.add(new THREE.HemisphereLight('#c7bcf8', '#81506a', 1.82), key, rim, brishti.group, himan.group)
  const pool = new THREE.PointLight('#ffad82', 23, 11, 2)
  pool.position.set(0, 3.28, -.90)
  scene.add(pool)

  const shadowMap = makeGlowTexture()
  const shadowGeometry = new THREE.PlaneGeometry(1.4, 1.25)
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowMap, color: '#2d1838', transparent: true, opacity: .57, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
  const shadows = [brishti, himan].map(() => {
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial)
    shadow.rotation.x = -Math.PI / 2
    scene.add(shadow)
    return shadow
  })

  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  mount.appendChild(canvas)
  let last = -1
  let frameDirty = true
  function resize() {
    if (!mount.clientWidth || !mount.clientHeight) return
    camera.aspect = mount.clientWidth / mount.clientHeight
    camera.fov = camera.aspect < 1 ? 44 : 37
    camera.updateProjectionMatrix()
    renderer.setSize(mount.clientWidth, mount.clientHeight, false)
    frameDirty = true
  }
  function render() {
    const { time, beat = .52, offset = 0 } = timeline()
    if (document.hidden || (!frameDirty && time === last)) return
    last = time
    frameDirty = false
    const beats = Math.max(0, (time - offset) / beat)
    dance(brishti, himan, beats, time, reduced)
    const arc = reduced ? .09 : .095 + .19 * Math.sin(beats * TURN / 64)
    const distance = 7.45 - (reduced ? 0 : .52 * Math.sin(beats * TURN / 32) ** 2)
    camera.position.set(Math.sin(arc) * distance, reduced ? 2.45 : 2.38 + .23 * Math.cos(beats * TURN / 64), Math.cos(arc) * distance)
    camera.lookAt(0, 1.33, -.54)
    for (const [index, avatar] of [brishti, himan].entries()) {
      shadows[index].position.set(avatar.group.position.x + .14, FLOOR + .006, avatar.group.position.z - .07)
    }
    garden(reduced ? 0 : time, camera.position)
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(resize)
  const lost = (event: Event) => { event.preventDefault(); renderer.setAnimationLoop(null); onFailure() }
  canvas.addEventListener('webglcontextlost', lost)
  observer.observe(mount)
  resize()
  render()
  renderer.setAnimationLoop(render)
  return () => {
    renderer.setAnimationLoop(null)
    observer.disconnect()
    canvas.removeEventListener('webglcontextlost', lost)
    disposeScene(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
