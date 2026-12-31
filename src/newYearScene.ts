import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { buildTrees } from '../valley/src/valleyTrees'
import { createVoxelMaterials, makeGlowTexture } from '../valley/src/voxelMaterials'
import { Blocks, randomSource } from '../valley/src/voxelModels'
import { SHOW_CUES } from './newYearScore'
import { createSkyFireworks } from './newYearSparks'

const MOON = new THREE.Vector3(-.119, .379, -1).normalize()

function nightSky(scene: THREE.Scene) {
  const uniforms = { clock: { value: 0 }, moon: { value: MOON }, fire: { value: new THREE.Color('#eb94ae') },
    flash: { value: 0 }, flashDirection: { value: new THREE.Vector3(0, .3, -1).normalize() } }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(194, 36, 20), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 skyRay; void main() { skyRay=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      uniform float clock, flash; uniform vec3 moon, fire, flashDirection; varying vec3 skyRay;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
      float noise(vec2 p) { vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
      void main() {
        vec3 ray=normalize(skyRay);
        float altitude=smoothstep(-.09,.60,ray.y);
        vec3 color=mix(vec3(.068,.045,.091),vec3(.008,.014,.04),altitude);
        float lunar=max(0.,dot(ray,moon));
        color+=vec3(.07,.104,.19)*pow(lunar,21.)+vec3(.13,.19,.34)*pow(lunar,375.);
        vec2 starUV=ray.xy*vec2(260.,214.);
        float seed=hash(floor(starUV));
        float sparks=(1.-smoothstep(.07,.23,length(fract(starUV)-.5)))*step(.986,seed)*smoothstep(.03,.28,ray.y);
        color+=vec3(.71,.83,1.)*sparks*(.28+.25*sin(seed*500.+clock*.73));
        float disc=smoothstep(.99961,.99970,lunar);
        float craters=.81+.19*noise(ray.xy*129.5)+.10*noise(ray.xy*269.);
        color=mix(color,vec3(.79,.86,1.05)*craters,disc);
        vec2 p=vec2(atan(ray.x,-ray.z)*13.5 + clock*.026, ray.y*31.3);
        float smoke=noise(p*.57)*.58+noise(p*1.78)*.30+noise(p*3.1)*.12;
        float layers=smoothstep(.43,.72,smoke)*smoothstep(-.015,.14,ray.y)*(1.-smoothstep(.21,.52,ray.y));
        float firelight=pow(max(0.,dot(ray,flashDirection)),17.)*flash;
        color=mix(color,vec3(.043,.054,.095)+vec3(.11,.13,.21)*pow(lunar,26.),layers*.58);
        color+=fire*firelight*(.033+layers*.21);
        color+=(hash(gl_FragCoord.xy)-.5)*.0025;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  dome.renderOrder = -10
  scene.add(dome)
  return uniforms
}

function reflectiveWater(scene: THREE.Scene) {
  const clock = { value: 0 }
  const lightPoints = { value: Array.from({ length: 3 }, () => new THREE.Vector4()) }
  const lightColors = { value: Array.from({ length: 3 }, () => new THREE.Color()) }
  const plane = new Reflector(new THREE.PlaneGeometry(235, 229), {
    textureWidth: 512, textureHeight: 288, multisample: 0, clipBias: .002,
    shader: {
      name: 'NewYearLake',
      uniforms: { tDiffuse: { value: null }, color: { value: new THREE.Color() }, textureMatrix: { value: new THREE.Matrix4() }, clock, lightPoints, lightColors },
      vertexShader: `
        uniform mat4 textureMatrix; varying vec4 mirrorPoint; varying vec3 worldPoint;
        void main() {
          mirrorPoint=textureMatrix*vec4(position,1.);
          worldPoint=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float clock;
        uniform vec4 lightPoints[3]; uniform vec3 lightColors[3];
        varying vec4 mirrorPoint; varying vec3 worldPoint;
        void main() {
          vec2 p=worldPoint.xz;
          float w1=sin(p.y*1.83+p.x*.41-clock*.96+sin(p.x*1.2)*1.14);
          float w2=cos(p.y*3.32-p.x*1.55+clock*1.31);
          float w3=sin(p.y*.55+p.x*.34+clock*.59);
          float d=distance(cameraPosition,worldPoint);
          vec2 uv=mirrorPoint.xy/mirrorPoint.w;
          vec2 distort=vec2(w1*.44+w2*.48+w3*.20, w1*.47+w2*.23)*mix(.008,.003,smoothstep(5.,95.,d));
          vec3 mirrored=texture2D(tDiffuse,clamp(uv+distort,.001,.999)).rgb;
          vec3 normal=normalize(vec3((w2+w3)*.061,1.,(w1+w2)*.068));
          float facing=max(0.,dot(normal,normalize(cameraPosition-worldPoint)));
          float fresnel=.33+pow(1.-facing,2.35)*.55;
          vec3 water=vec3(.012,.028,.064)+mirrored*fresnel;
          float ripple=smoothstep(.87,1.45,w1+w2*.68)*exp(-d*.025);
          water+=ripple*vec3(.016,.03,.047);
          for (int i=0;i<3;i++) {
            vec4 burst=lightPoints[i];
            vec2 heading=normalize(burst.xz-cameraPosition.xz);
            vec2 offset=p-cameraPosition.xz;
            float across=dot(offset,vec2(heading.y,-heading.x));
            float along=dot(offset,heading);
            float center=length(burst.xz-cameraPosition.xz)*cameraPosition.y/(cameraPosition.y+burst.y);
            float glints=smoothstep(-.55,1.21,w1*.72+w2*.9+w3*.52);
            float ribbon=exp(-abs(across + (w2+w3)*.48)*.86 - abs(along-center-6.)*.091);
            water+=lightColors[i]*glints*ribbon*burst.w*.39;
          }
          water=mix(water,vec3(.056,.054,.10),smoothstep(71.,166.,d)*.62);
          gl_FragColor=vec4(water,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  })
  const material = plane.material as THREE.ShaderMaterial
  material.uniforms.clock = clock
  material.uniforms.lightPoints = lightPoints
  material.uniforms.lightColors = lightColors
  plane.position.set(0, .03, -69)
  plane.rotation.x = -Math.PI / 2
  scene.add(plane)
  const renderReflection = plane.onBeforeRender
  let frame = 0
  let interval = 1
  plane.onBeforeRender = (...args) => { if (frame++ % interval === 0) renderReflection.call(plane, ...args) }
  return { plane, clock, lightPoints: lightPoints.value, lightColors: lightColors.value, quality(tier: number) {
    interval = tier === 2 ? 1 : tier === 1 ? 2 : 3
    const width = tier === 2 ? 642 : tier === 1 ? 418 : 280
    plane.getRenderTarget().setSize(width, Math.round(width * .61))
    frame = 0
  } }
}

function landscape(scene: THREE.Scene, glow: THREE.Texture, compact: boolean) {
  const { materials, time, weather } = createVoxelMaterials()
  const random = randomSource(71051)
  const cliffs = new Blocks('stone', 44)
  const banks = new Blocks('stone', 27)
  const grass = new Blocks('grass', 26)
  const boards = new Blocks('wood')
  const hardware = new Blocks()
  const lanterns = new Blocks()
  const contactGeometry = new THREE.PlaneGeometry(1, 1)
  const contactMaterial = new THREE.MeshBasicMaterial({ color: '#131527', map: glow, transparent: true, opacity: .68, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const forest = buildTrees(scene, materials, time, weather)
  const rock = ['#59627d', '#6b6881', '#54556d', '#6b6781', '#746a83']
  const moss = ['#50645c', '#586d67', '#657169', '#475f5a']
  const earth = ['#626278', '#6d6276', '#595970']

  // Connected square columns keep the stepped silhouette apparent even across the lake.
  for (let row = 0; row < 5; row++) {
    const z = -96 - row * 10
    for (let col = -16; col <= 16; col++) {
      const x = col * 5.6
      const left = 29 * Math.exp(-((x + 38 + row * 2) ** 2) / 525)
      const right = 25 * Math.exp(-((x - 45 + row * 1.4) ** 2) / 640)
      const saddle = 7.4 * Math.exp(-(x ** 2) / 1480)
      const waves = Math.sin(x * .15 + row * 1.2) * 3.5 + Math.sin(x * .053 + row * .9) * 4
      const height = Math.max(1, Math.round(((left + right + saddle) * (.48 + row * .145) + row * 2.65 + waves) * .5) * 2)
      const color = rock[Math.floor(random() * rock.length)]
      cliffs.add(x, (height - .8) / 2, z - 1.8 * Math.cos(col * .91), 5.65, height + .8, 10.3, color)
      if (row < 3 && height > 5) {
        const ledge = height * (.31 + random() * .36)
        cliffs.add(x + 1.0, (ledge - .38) / 2, z + 5.3, 4.42, ledge + .38, 4.95, row === 0 && col % 4 < 2 ? '#4e605f' : color)
      }
      if (height > 27 && row > 1 && col % 3 !== 0) cliffs.add(x, height + .19, z - 1.8 * Math.cos(col * .91), 5.60, .38, 10.0, '#8b89a4')
    }
  }

  function island(x: number, z: number, rx: number, rz: number, height: number) {
    const step = rx > 9 ? 2.8 : 1.85
    for (let dx = -rx; dx <= rx; dx += step) for (let dz = -rz; dz <= rz; dz += step) {
      const distance = Math.hypot(dx / rx, dz / rz)
      if (distance + random() * .11 > 1.1) continue
      const top = Math.max(.43, Math.round((height * (1.18 - distance * .6) + random() * .42) * 2) / 2)
      banks.add(x + dx, top / 2 - .22, z + dz, step + .02, top + .44, step + .02, earth[Math.floor(random() * earth.length)])
      grass.add(x + dx, top - .05, z + dz, step, .15, step, moss[Math.floor(random() * moss.length)])
      if (random() < .12 && distance > .40) {
        const s = .36 + random() * .48
        grass.add(x + dx + .31, top + .2, z + dz - .43, s, s * .67, s * .9, '#617664', random() * 2)
      }
    }
  }

  // Off-axis islands leave clear water in the middle for the fireworks and moon.
  for (const [x, z, rx, rz, y] of [[-13, 8.0, 9.3, 10.8, 1.8], [13.5, 5, 9.6, 10, 1.55], [-13, -15, 6.5, 8.4, 1.9], [15, -22, 6.5, 7.8, 1.35], [-24, -43, 10.5, 11.5, 2.7], [25, -50, 13.0, 13.3, 2.8], [-35, -63, 15, 12, 2.7], [38, -72, 17, 12, 3.1], [0, -83, 23, 5.5, 1.3]]) island(x, z, rx, rz, y)

  const orchard = [[-8.8, 9.1, 1.53, 1.92], [9.3, 6.4, 1.45, 1.50], [-13, 5.1, 1.26, 1.8], [15.7, 1.8, 1.47, 1.18], [-12.8, -15.0, 1.23, 2], [15.1, -21.7, 1.32, 1.49], [-22.5, -40.5, 1.36, 2.7], [24.1, -48.2, 1.47, 2.9], [-33.7, -63, 1.62, 2.8], [34.8, -70.8, 1.72, 3.1], [39.8, -68, 1.68, 3.0], [-36, -57.3, 1.53, 2.4]]
  function contact(x: number, y: number, z: number, radius: number) {
    const shade = new THREE.Mesh(contactGeometry, contactMaterial)
    shade.position.set(x + .11, y + .17, z + .15)
    shade.scale.set(radius * 1.3, radius, 1)
    shade.rotation.x = -Math.PI / 2
    scene.add(shade)
  }
  for (const [index, [x, z, size, ground]] of orchard.entries()) {
    if (compact && index > 7 && index % 2) continue
    forest.cherry(x, ground - .19, z, size, size * .63, index % 4 === 1, index === 0 || index === 1, false, true)
    if (index < 6) contact(x, ground - .19, z, size * 2.6)
  }
  for (const [x, y, z, size] of [[-25, 2.5, -47, 1.42], [29.3, 2.6, -56, 1.64], [-38, 2.4, -65, 1.7], [34.5, 2.5, -72, 1.36]]) forest.fir(x, y, z, size)
  const petals = forest.finish()

  function lantern(x: number, y: number, z: number, size: number) {
    lanterns.add(x, y, z, size * .69, size * .84, size * .69, '#ffd88b')
    for (const side of [-1, 1]) hardware.add(x, y + side * size * .49, z, size, size * .15, size, '#694c50')
    for (const dx of [-.39, .39]) for (const dz of [-.39, .39]) hardware.add(x + dx * size, y, z + dz * size, size * .09, size, size * .09, '#473248')
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffb85f', opacity: .65, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
    halo.position.set(x, y, z)
    halo.scale.setScalar(size * 4.8)
    scene.add(halo)
  }

  // Timber lookout and bankside lanterns provide warm foreground scale.
  for (let i = 0; i < 18; i++) {
    const z = 8.3 + i * .37
    boards.add(3.15, .54, z, 5.9, .24, .361, i % 3 === 0 ? '#91757a' : '#725c68')
  }
  for (const x of [.13, 6.15]) for (const z of [8.6, 11.7, 14.5]) {
    boards.add(x, .83, z, .18, 1.4, .21, '#694d58')
    lantern(x, 1.61, z, .31)
  }
  for (const x of [.13, 6.15]) boards.beam([x, 1.08, 8.6], [x, 1.08, 14.5], .105, .11, '#7f615f')
  for (const [x, y, z] of [[-6.4, 1.05, 5.2], [8.3, .91, 1.4], [-10.3, 1.40, -13.7], [12.9, 1.13, -20.1], [-20, 1.63, -38.9], [22.1, 1.66, -44.5], [4.5, 1.17, -82.0], [-4.4, 1.3, -82.0]]) {
    banks.add(x, y + .21, z, .48, .65, .48, '#827488')
    lantern(x, y + .76, z, .31)
  }
  cliffs.build(scene, materials, false)
  banks.build(scene, materials, false)
  grass.build(scene, materials, false)
  boards.build(scene, materials, false)
  hardware.build(scene, materials, false)
  lanterns.build(scene, new THREE.MeshBasicMaterial({ toneMapped: false }), false)
  return { petals, time }
}

export function createNewYearScene(canvas: HTMLCanvasElement, capture = false) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture })
  if (!context) return
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.25
  const debug = context.getExtension('WEBGL_debug_renderer_info')
  const software = Boolean(debug && /swiftshader|llvmpipe|software/i.test(String(context.getParameter(debug.UNMASKED_RENDERER_WEBGL))))
  const touch = window.matchMedia('(pointer: coarse)').matches
  let tier = capture ? 1 : software ? 0 : touch ? 1 : 2
  let pixelScale = 1
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(47, 1, .18, 225)
  scene.fog = new THREE.FogExp2('#37314e', .0092)
  scene.add(new THREE.HemisphereLight('#a0b4ee', '#4f5068', 1.46))
  const moon = new THREE.DirectionalLight('#b8ccff', 2.04)
  moon.position.copy(MOON).multiplyScalar(55)
  const fill = new THREE.DirectionalLight('#e4a9c4', .32)
  fill.position.set(8, 8, 10)
  const nearby = new THREE.PointLight('#ffc381', 27, 11)
  nearby.position.set(2.0, 3.1, 10.2)
  scene.add(moon, fill, nearby)
  const sky = nightSky(scene)
  const lake = reflectiveWater(scene)
  lake.quality(tier)
  const land = landscape(scene, makeGlowTexture(), !capture && (software || touch))
  const fireworks = createSkyFireworks(scene)
  const lights = Array.from({ length: 3 }, () => new THREE.PointLight('#ffaf8c', 0, 115, 2))
  scene.add(...lights)
  const palette = SHOW_CUES.map(({ color }) => new THREE.Color(color))
  const effects = SHOW_CUES.map((cue, index) => ({ cue, index, power: 0, reflection: 0 }))
  let width = 0, height = 0
  let last = 0, spent = 0, samples = 0, lastChange = 0, forceSize = true
  let impulse = 0

  function render(time: number) {
    if (!width || width !== canvas.clientWidth || height !== canvas.clientHeight || forceSize) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) return
      forceSize = false
      const budget = [345000, 680000, 1210000][tier] * pixelScale
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.55, Math.sqrt(budget / (width * height))))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.fov = camera.aspect < .9 ? 59 : 47
      camera.updateProjectionMatrix()
    }
    const portrait = camera.aspect < .9
    const spread = portrait ? .69 : 1
    const dolly = THREE.MathUtils.smoothstep(time, 0, 16.8)
    const tilt = THREE.MathUtils.smoothstep(time, 2.9, 7.1)
    const easeDown = THREE.MathUtils.smoothstep(time, 11.2, 16.35)
    camera.position.set(1.45 - dolly * 2.72, 4.18 + dolly * 1.58 + impulse * .075, 21.3 - dolly * 7.5 + Number(portrait) * 1.8)
    camera.lookAt(-1.75 + dolly * 3, 7.45 + tilt * 5.65 - easeDown * 1.18, -58)
    sky.clock.value = lake.clock.value = land.time.value = time
    for (const item of effects) {
      const age = time - item.cue.at
      item.power = age > 0 && age < 1.6 ? Math.exp(-age * 7.9) * (1 + .16 * Math.sin(age * 52)) : 0
      item.reflection = age > 0 && age < 2.7 ? Math.exp(-age * 1.75) * (.42 + Math.exp(-age * 7.9) * .67) : 0
    }
    effects.sort((a, b) => (b.power + b.reflection * .36) - (a.power + a.reflection * .36))
    for (const [index, lamp] of lights.entries()) {
      const { cue, power, reflection, index: id } = effects[index]
      lamp.position.set(cue.center[0] * spread, cue.center[1] - 1.7, cue.center[2] + 4.5)
      lamp.color.copy(palette[id])
      lamp.intensity = power * cue.size * 87
      lake.lightPoints[index].set(cue.center[0] * spread, cue.center[1], cue.center[2], reflection)
      lake.lightColors[index].copy(palette[id])
    }
    nearby.intensity = 27 + effects[0].power * 13
    impulse += (effects[0].power - impulse) * .16
    sky.flash.value = effects[0].power
    sky.fire.value.copy(palette[effects[0].index])
    sky.flashDirection.value.set(...effects[0].cue.center).normalize()
    fireworks.update(time, spread, [.32, .61, 1][tier])
    land.petals.fallingBlossoms(time, [.26, .45, .72][tier], camera.position, .18)
    renderer.render(scene, camera)

    const now = performance.now()
    if (!capture && last && time > 1.4) { spent += Math.min(90, now - last); samples++ }
    last = now
    if (samples >= 36 && time - lastChange > 1.2) {
      const average = spent / samples
      if (average > (tier === 0 ? 43 : 31)) {
        if (tier > 0) { tier--; lake.quality(tier) }
        else pixelScale = Math.max(.51, pixelScale * .76)
        forceSize = true
        lastChange = time
      }
      spent = samples = 0
    }
    return { tier, slow: tier === 0 && pixelScale < .60 }
  }

  function dispose() {
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()
    const textures = new Set<THREE.Texture>()
    lake.plane.removeFromParent()
    lake.plane.geometry.dispose()
    lake.plane.dispose()
    scene.traverse((item) => {
      if (item instanceof THREE.InstancedMesh) item.dispose()
      if (item instanceof THREE.Mesh || item instanceof THREE.Sprite) {
        if (item instanceof THREE.Mesh) geometries.add(item.geometry)
        for (const material of Array.isArray(item.material) ? item.material : [item.material]) {
          materials.add(material)
          if ('map' in material && material.map instanceof THREE.Texture) textures.add(material.map)
        }
      }
    })
    for (const resource of geometries) resource.dispose()
    for (const resource of materials) resource.dispose()
    for (const resource of textures) resource.dispose()
    moon.dispose()
    fill.dispose()
    nearby.dispose()
    for (const lamp of lights) lamp.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }

  return { render, dispose }
}
