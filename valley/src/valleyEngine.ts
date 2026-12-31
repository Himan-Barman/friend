import * as THREE from 'three'
import { editionDeparture } from '../../shared/editionTransition'
import type { PlanId } from './types/friendship'
import { createValleyCamera, type CameraMode } from './valleyCamera'
import { makeBirds } from './valleyBirds'
import { makeCelebration } from './valleyCelebration'
import { makeValleyCharacters, type ValleyAvatar } from './valleyCharacters'
import type { ValleyTime, ValleyWeather } from './valleyEnvironment'
import { CHARACTER_PORTRAIT, GATE, groundHeight, GUIDE, HEART, HOME, onHeartIsland, roomAction, roomInteractionPoint, ROOMS, SCENIC_VIEWS, SPAWN, TRAFFIC_STOP, WORLD_BOUNDS, type GroundPoint, type RoomId, type ScenicView, type StoryRoom, type WorldSpot } from './valleyMap'
import { makeNavigation } from './valleyMovement'
import { atFriendshipWall } from './valleyPassWall'
import { recoverPlayer, RUN_SPEED, spawnPlayer, STEP, stepPlayer, WALK_SPEED, type MovePace, type PlayerBody } from './valleyPlayer'
import { createBikeRide, type RideControl, type RideStatus } from './valleyRide'
import { atBikeStop, TRAFFIC_ROAD } from './valleyRoadLoop'
import type { Quality } from './valleySave'
import { buildValley } from './valleyScenery'
import { GUIDED_STOPS, guideWaitingPoint, onTourSurface, walkTourRoute, type TourState } from './valleyTour'
import { createVehicleAudio } from './valleyVehicleAudio'
import { createWaterAudio } from './valleyWaterAudio'
import { ATMOSPHERE, makePrecipitation } from './valleyWeather'
import { makeNameTag, randomSource } from './voxelModels'

export type MoveKey = 'north' | 'south' | 'west' | 'east'
export interface ValleyState extends GroundPoint {
  nearby: WorldSpot | null
  indoor: RoomId | null
  walking: boolean
  yaw: number
  look: string
  y: number
  grounded: boolean
  speed: number
  nearBike: boolean
  bike: RideStatus | null
}

const MOTION_KEYS: Record<string, MoveKey> = { KeyW: 'north', ArrowUp: 'north', KeyS: 'south', ArrowDown: 'south', KeyA: 'west', ArrowLeft: 'west', KeyD: 'east', ArrowRight: 'east' }
const BIKE_KEYS: Record<string, RideControl | undefined> = {
  KeyW: 'throttle', ArrowUp: 'throttle', KeyS: 'back', ArrowDown: 'back', Space: 'brake',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'boost', ShiftRight: 'boost',
}

const SUN_DIRECTION = new THREE.Vector3(.62, .34, -.71).normalize()
const MOON_DIRECTION = new THREE.Vector3(.335, .31, -.89).normalize()

function addSky(scene: THREE.Scene) {
  const uniforms = {
    horizon: { value: new THREE.Color('#fac1a1') }, dusk: { value: new THREE.Color('#c588b7') }, zenith: { value: new THREE.Color('#7874aa') },
    sunDirection: { value: SUN_DIRECTION }, moonDirection: { value: MOON_DIRECTION },
    cloudDetail: { value: 1 }, night: { value: 0 }, overcast: { value: 0 }, clock: { value: 0 },
  }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 30, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec3 direction;
      uniform vec3 horizon;
      uniform vec3 dusk;
      uniform vec3 zenith;
      uniform vec3 sunDirection;
      uniform vec3 moonDirection;
      uniform float cloudDetail;
      uniform float night;
      uniform float overcast;
      uniform float clock;
      float skyNoise(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float cloudNoise(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = smoothstep(0.0, 1.0, fract(p));
        return mix(mix(skyNoise(cell), skyNoise(cell + vec2(1.0, 0.0)), f.x),
          mix(skyNoise(cell + vec2(0.0, 1.0)), skyNoise(cell + 1.0), f.x), f.y);
      }
      void main() {
        vec3 skyDirection = normalize(direction);
        float y = skyDirection.y;
        float alignment = clamp(dot(skyDirection, sunDirection), -1.0, 1.0);
        float sunDist = acos(alignment);
        float clear = 1.0 - overcast;
        vec3 color = mix(horizon, dusk, smoothstep(.02, .33, y));
        color = mix(color, zenith, smoothstep(.18, .88, y));
        color = mix(color, vec3(.98, .69, .43), exp(-sunDist * 3.0) * .54 * (1.0 - night) * clear);
        color += vec3(.31, .19, .095) * exp(-sunDist * 14.0) * (1.0 - night) * clear;
        float veil = 0.0;
        if ((cloudDetail > .5 || overcast > .3) && y > .015) {
          vec2 wind = vec2(atan(skyDirection.x, -skyDirection.z) * 10.5 + y * 19.0 + clock * (.025 + overcast * .037), y * 93.0);
          float vapor = cloudNoise(wind * vec2(.63, .49)) * .67 + cloudNoise(wind * 1.73) * .33;
          veil = smoothstep(.53 - overcast * .20, .73 - overcast * .12, vapor) * smoothstep(.015, .14, y) * (1.0 - smoothstep(.48, .83, y));
          vec3 glow = mix(vec3(.44, .18, .29), vec3(1.0, .47, .30), smoothstep(.01, .08, vapor - cloudNoise(wind * vec2(.63, .49) - vec2(.0, .21))));
          glow = mix(glow, mix(dusk, zenith, .71), max(overcast, night));
          color = mix(color, glow, veil * (.50 + overcast * .30));
        }
        float sun = 1.0 - smoothstep(.030, .033, sunDist);
        color = mix(color, vec3(1.0, .87, .55), sun * clear * (1.0 - night));
        vec2 skyGrid = skyDirection.xz / (.5 + max(y, .0)) * 59.0;
        vec2 cell = floor(skyGrid);
        float seed = skyNoise(cell);
        vec2 pixel = abs(fract(skyGrid) - (.30 + .40 * vec2(seed, skyNoise(cell + 17.0))));
        float starRadius = mix(.08, .135, seed);
        float star = (1.0 - smoothstep(starRadius * .66, starRadius, max(pixel.x, pixel.y))) * step(.93, seed);
        color = mix(color, vec3(.78, .87, 1.0), star * smoothstep(.045, .29, y) * night * clear * (.61 + seed * .26));
        float moonDist = acos(clamp(dot(skyDirection, moonDirection), -1.0, 1.0));
        float moonHalo = exp(-moonDist * 18.0) * night * (1.0 - overcast * .71) * (1.0 - veil * .40);
        color += vec3(.12, .21, .39) * moonHalo;
        float moon = (1.0 - smoothstep(.033, .035, moonDist)) * night * (1.0 - overcast * .78) * (1.0 - veil * .32);
        float lunarTexture = cloudNoise(skyDirection.xz * 172.0 + skyDirection.y * 14.0);
        color = mix(color, vec3(.75, .86, 1.0) * (.82 + lunarTexture * .18), moon);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  sky.renderOrder = -100
  scene.add(sky)

  return { sky, uniforms }
}

function lowDetailSurfaces(scene: THREE.Scene) {
  const alternatives = new Map<THREE.MeshStandardMaterial, THREE.MeshLambertMaterial>()
  const surfaces: { mesh: THREE.Mesh; original: THREE.MeshStandardMaterial }[] = []
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial && !(object.material instanceof THREE.MeshPhysicalMaterial)) {
      surfaces.push({ mesh: object, original: object.material })
    }
  })
  return {
    setEnabled(enabled: boolean) {
      for (const { mesh, original } of surfaces) {
        if (!enabled) { mesh.material = original; continue }
        let material = alternatives.get(original)
        if (!material) {
          material = new THREE.MeshLambertMaterial({ color: original.color, map: original.map, vertexColors: original.vertexColors,
            side: original.side, opacity: original.opacity, transparent: original.transparent, depthWrite: original.depthWrite, fog: original.fog })
          material.onBeforeCompile = original.onBeforeCompile
          material.customProgramCacheKey = original.customProgramCacheKey
          alternatives.set(original, material)
        }
        mesh.material = material
      }
    },
    dispose() {
      for (const material of alternatives.values()) material.dispose()
    },
  }
}

function angleBetween(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}

function makeFireflies(scene: THREE.Scene) {
  const random = randomSource(632)
  const origins = Array.from({ length: 43 }, (_, index) => ({ x: index < 21 ? -19 + random() * 30 : HEART.x - 8 + random() * 16, y: 1.2 + random() * 2, z: index < 21 ? 1 + random() * 41 : HEART.z - 6 + random() * 12, phase: random() * 6.283 }))
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ color: '#ffdc9b', toneMapped: false }), origins.length)
  const pose = new THREE.Object3D()
  mesh.frustumCulled = false
  scene.add(mesh)
  return (time: number, density: number) => {
    mesh.count = Math.floor(origins.length * density)
    for (let index = 0; index < mesh.count; index += 1) {
      const { x, y, z, phase } = origins[index]
      pose.position.set(x + Math.sin(time * .47 + phase) * 1.4, y + Math.cos(time * 1.1 + phase) * .35, z + Math.cos(time * .55 + phase) * 1.2)
      pose.scale.setScalar(.45 + (Math.sin(time * 2.8 + phase) + 1) * .31)
      pose.updateMatrix()
      mesh.setMatrixAt(index, pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

function animateAvatar(avatar: ValleyAvatar, time: number, speed: number, direction: THREE.Vector2, delta: number, floor: number, state?: PlayerBody, look?: { yaw: number; pitch: number; faceView: boolean }, seated = false, wave = 0) {
  const walking = speed > .18
  const blend = 1 - Math.exp(-delta * 18)
  const swing = walking ? Math.sin(time * 11) * Math.min(.86, speed * .115) : 0
  const airborne = state && !state.grounded
  const leg = seated ? -1.30 : airborne ? -.38 : swing
  const otherLeg = seated ? -1.30 : airborne ? .28 : -swing
  avatar.feet[0].rotation.x = THREE.MathUtils.lerp(avatar.feet[0].rotation.x, leg, blend)
  avatar.feet[1].rotation.x = THREE.MathUtils.lerp(avatar.feet[1].rotation.x, otherLeg, blend)
  avatar.arms[0].rotation.x = THREE.MathUtils.lerp(avatar.arms[0].rotation.x, wave > 0 ? -1.55 : -swing * .8 - (airborne ? .38 : 0), blend)
  avatar.arms[0].rotation.z = THREE.MathUtils.lerp(avatar.arms[0].rotation.z, wave > 0 ? .41 + Math.sin(time * 17) * .24 : 0, blend)
  avatar.arms[1].rotation.x = THREE.MathUtils.lerp(avatar.arms[1].rotation.x, swing * .8, blend)
  avatar.group.position.y = floor - (seated ? .47 : 0) - (state?.landing ?? 0) * .25 + (walking && !airborne ? Math.abs(swing) * .08 : 0)
  const current = avatar.group.rotation.y
  const desired = walking ? Math.atan2(direction.x, direction.y) : look?.faceView ? look.yaw : current
  const turnEase = 1 - Math.exp(-delta * 15)
  avatar.group.rotation.y += angleBetween(current, desired) * turnEase
  const headYaw = look?.faceView ? THREE.MathUtils.clamp(angleBetween(avatar.group.rotation.y, look.yaw), -.67, .67) : 0
  const headPitch = look ? THREE.MathUtils.clamp(-look.pitch * .74, -.54, .54) : 0
  avatar.head.rotation.y += (headYaw - avatar.head.rotation.y) * turnEase
  avatar.head.rotation.x += (headPitch - avatar.head.rotation.x) * turnEase
}

export function createValley(mount: HTMLDivElement, names: { friendName: string; senderName: string }, callbacks: { onState: (state: ValleyState) => void; onTour: (state: TourState) => void; onInteract: (spot: WorldSpot, plan?: PlanId, storyPage?: number) => void; onFailure: () => void; onView: (mode: CameraMode) => void; onMenu: (menu: 'map' | 'controls') => void; onMovement: (pace: MovePace | null) => void; onScenic: (view: ScenicView | null) => void }) {
  const renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.50))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D Cherry Blossom Valley')
  mount.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#d8a4b6')
  scene.fog = new THREE.FogExp2('#bf95a8', .0030)
  const camera = new THREE.PerspectiveCamera(52, 1, .18, 390)
  const { sky, uniforms: skyState } = addSky(scene)
  const hemi = new THREE.HemisphereLight('#ede1fb', '#93817b', 1.02)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight('#ffd4a1', 2.56)
  sun.position.copy(SUN_DIRECTION).multiplyScalar(96)
  sun.castShadow = true
  sun.shadow.camera.left = -77
  sun.shadow.camera.right = 77
  sun.shadow.camera.top = 70
  sun.shadow.camera.bottom = -70
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 192
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -.00014
  sun.shadow.normalBias = .035
  scene.add(sun, sun.target)
  const shadowCenter = new THREE.Vector3()
  const lightRight = new THREE.Vector3()
  const lightUp = new THREE.Vector3()
  const worldUp = new THREE.Vector3(0, 1, 0)
  let lastShadow = -Infinity
  let shadowInterval = .050
  let shadowRadius = 34
  let lampShadows = false

  const { obstacles, rooms, passFrames, storyFrames, archBeam, lanterns, lanternGlow, birdPerches, clouds, aquatic, road, traffic, surfaceWeather, treeDetails, fallingBlossoms, updatePetals } = buildValley(scene, names)
  const view = createValleyCamera(camera, obstacles)
  const planFrames = passFrames.map(({ frame }) => frame)
  const storyPanels = { letter: storyFrames.letter.map(({ frame }) => frame), terms: storyFrames.terms.map(({ frame }) => frame) }
  const nearbyLights = [new THREE.PointLight('#ffc87d', 17, 8, 2), new THREE.PointLight('#ffc87d', 17, 8, 2)]
  nearbyLights[0].shadow.mapSize.setScalar(256)
  nearbyLights[0].shadow.camera.near = .18
  nearbyLights[0].shadow.bias = -.001
  nearbyLights[0].shadow.normalBias = .025
  scene.add(...nearbyLights)
  const locationRoom = (x: number, z: number) => rooms.find(({ room }) => Math.abs(x - room.x) < room.width / 2 && Math.abs(z - room.z) < room.depth / 2)?.room.id
  const fixtures = lanterns.map((position) => ({ position, room: locationRoom(position.x, position.z) }))
  const { canWalk, findPath } = makeNavigation(obstacles)
  const onGuidedStep = (x: number, z: number) => onTourSurface(x, z, .04) && canWalk(x, z)
  const body = spawnPlayer()
  const previous = { x: body.x, z: body.z, y: body.y }
  const guideBody = spawnPlayer()
  recoverPlayer(guideBody, GUIDE, groundHeight)
  const guidePrevious = { x: guideBody.x, z: guideBody.z, y: guideBody.y }
  let safePoint: GroundPoint = SPAWN
  const gl = renderer.getContext()
  const flags = gl.getExtension('WEBGL_debug_renderer_info')
  const software = flags ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(flags.UNMASKED_RENDERER_WEBGL))) : false
  let density = 1
  let autoScale = false
  let resolution = 1
  let maximumScale = 1
  let frames = 0
  let elapsedFrames = 0
  let portrait = false
  let detailDistance = Infinity
  let sensitivity = 1
  let stepBank = 0
  let jumpQueued = false
  let running = false
  let seated = false
  let wave = 0
  const fireflies = makeFireflies(scene)
  const birds = makeBirds(scene, birdPerches)
  const precipitation = makePrecipitation(scene)
  let weather: ValleyWeather = 'normal'
  let timeOfDay: ValleyTime = 'day'
  const celebration = makeCelebration(scene)
  const createCharacters = makeValleyCharacters()
  const { brishti, himan } = createCharacters()
  const ride = createBikeRide(scene, brishti, himan, traffic.blocksRider)
  brishti.group.position.set(SPAWN.x, body.y, SPAWN.z)
  brishti.group.rotation.y = Math.PI - .15
  himan.group.position.set(GUIDE.x, groundHeight(GUIDE.x, GUIDE.z), GUIDE.z)
  himan.group.rotation.y = Math.atan2(SPAWN.x - GUIDE.x, SPAWN.z - GUIDE.z)
  scene.add(brishti.group, himan.group)
  let portraits: ReturnType<typeof createCharacters> | undefined
  const portraitStage = new THREE.Group()
  portraitStage.visible = false
  scene.add(portraitStage)

  function setPortraits(visible: boolean) {
    portraitStage.visible = visible
    if (!visible || portraits) return
    portraits = createCharacters()
    const portraitLight = new THREE.PointLight('#ffe1c7', 7.4, 8, 2)
    portraitLight.position.set(CHARACTER_PORTRAIT.x - .80, 3.75, CHARACTER_PORTRAIT.z + 2.50)
    portraitStage.add(portraitLight)
    for (const [index, avatar] of [portraits.brishti, portraits.himan].entries()) {
      const x = CHARACTER_PORTRAIT.x + (index ? .72 : -.72)
      const z = CHARACTER_PORTRAIT.z + (index ? -.12 : .17)
      const y = groundHeight(x, z)
      avatar.group.position.set(x, y, z)
      avatar.head.rotation.z = index ? -.026 : .040
      avatar.arms[0].rotation.z = -.085
      avatar.arms[1].rotation.z = .069
      avatar.arms[index].rotation.x = -.070
      avatar.setOutfit(weather, timeOfDay)
      portraitStage.add(avatar.group)
    }
  }

  const playerNameWidth = 2.05
  const guideNameWidth = 2.35
  const playerName = makeNameTag(names.friendName, '#fac4e1', playerNameWidth)
  const guideName = makeNameTag(names.senderName, '#c3e4b7', guideNameWidth)
  scene.add(playerName, guideName)

  function updateNameTag(tag: THREE.Sprite, width: number, target: THREE.Vector3) {
    tag.position.set(target.x, target.y + 2.92, target.z)
    const closeRangeScale = Math.min(1, camera.position.distanceTo(tag.position) / 12)
    tag.scale.set(width * closeRangeScale, width * .20 * closeRangeScale, 1)
  }
  const findMarker = new THREE.Mesh(new THREE.OctahedronGeometry(.24), new THREE.MeshBasicMaterial({ color: '#fff1bf' }))
  scene.add(findMarker)
  const objectMarker = findMarker.clone()
  objectMarker.visible = false
  scene.add(objectMarker)
  const groundMarker = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 4), new THREE.MeshBasicMaterial({ color: '#ffdfab', side: THREE.DoubleSide, transparent: true, opacity: .85 }))
  groundMarker.rotation.x = -Math.PI / 2
  groundMarker.visible = false
  scene.add(groundMarker)
  const lowSurfaces = lowDetailSurfaces(scene)
  const waterAudio = createWaterAudio()
  const vehicleAudio = createVehicleAudio()
  const soundRight = new THREE.Vector3()

  const keys = new Set<MoveKey>()
  let controllerPace: MovePace | null = null
  const manualMove = new THREE.Vector2()
  const thumbstick = new THREE.Vector2()
  const relative = new THREE.Vector2()
  const guideDirection = new THREE.Vector2()
  const raycaster = new THREE.Raycaster()
  const groundHit = new THREE.Vector3()
  const pointerNdc = new THREE.Vector2()
  let route: GroundPoint[] = []
  let roadEntry: GroundPoint[] = []
  let followingRoad = false
  let guideRoute: GroundPoint[] = []
  let tour: TourState | null = null
  let trail: ReturnType<typeof makeNavigation> | undefined
  let meetingGuide = false
  let lastCameraInput = -Infinity
  let focusGalleryUntil = -Infinity
  let nearby: WorldSpot | null = null
  let nearBike = false
  let indoor: RoomId | null = null
  let grounded = body.grounded
  let paused = false
  let presenting = false
  let focused = true
  let faceView = false
  let last = performance.now()
  let sample = -Infinity
  let worldTime = 0
  let booted = false
  let forceFrame = true
  let tappedFrame: { spot: 'pass'; plan: PlanId } | { spot: StoryRoom; page: number } | undefined
  let pointer: { x: number; y: number; id: number; dragging: boolean } | null = null
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function setControllerPace(pace: MovePace | null) {
    if (controllerPace === pace) return
    controllerPace = pace
    callbacks.onMovement(pace)
  }

  function goTo(point: GroundPoint) {
    pauseTour()
    clearRoute()
    seated = false
    const x = THREE.MathUtils.clamp(point.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX)
    const z = THREE.MathUtils.clamp(point.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ)
    route = findPath(body, { x, z })
    if (route.length > 0) {
      setControllerPace(null)
      const lastPoint = route[route.length - 1]
      groundMarker.position.set(lastPoint.x, groundHeight(lastPoint.x, lastPoint.z) + .075, lastPoint.z)
    }
    groundMarker.visible = route.length > 0
  }

  function clearRoute() {
    route = []
    roadEntry = []
    followingRoad = false
  }

  function roadPlan(start: GroundPoint, destination: GroundPoint) {
    const network = trail ??= makeNavigation(obstacles, onTourSurface)
    let paved = network.findPath(start, destination)
    if (paved.length) return { entry: [], paved }
    const entry = findPath(start, (point) => {
      if (!network.canWalk(point.x, point.z)) return false
      paved = network.findPath(point, destination)
      return paved.length > 0
    })
    return entry.length && paved.length ? { entry, paved } : null
  }

  function goToDestination(point: GroundPoint) {
    if (ride.active) return false
    const path = roadPlan(body, point)
    if (!path) return false
    pauseTour()
    resetInput()
    seated = false
    setControllerPace(null)
    route = path.paved
    roadEntry = path.entry
    followingRoad = true
    groundMarker.position.set(point.x, groundHeight(point.x, point.z) + .075, point.z)
    return true
  }

  function walkRoad(pace: number) {
    return roadEntry.length ? walkTourRoute(body, roadEntry, pace, canWalk) : walkTourRoute(body, route, pace, onGuidedStep)
  }

  function setTour(next: TourState) {
    tour = next
    callbacks.onTour(next)
  }

  function pauseTour(returnToPath = false) {
    if (tour?.phase !== 'walking') return
    guideRoute = []
    clearRoute()
    guideBody.vx = guideBody.vz = 0
    setTour({ index: tour.index, phase: 'paused', returnToPath })
  }

  function followHiman() {
    if (ride.active || tour?.phase === 'walking') return
    const index = !tour || tour.phase === 'complete' ? 0 : tour.index + Number(tour.phase === 'arrived')
    const { point } = GUIDED_STOPS[index]
    trail ??= makeNavigation(obstacles, onTourSurface)
    const guideStart = { x: guideBody.x, z: guideBody.z }
    const approach = roadPlan(body, guideStart)
    const leg = trail.findPath(guideStart, point)
    if (!approach || !leg.length || !body.grounded) {
      setTour({ index, phase: 'paused', returnToPath: true })
      return
    }
    resetInput()
    setControllerPace(null)
    seated = false
    meetingGuide = approach.entry.length > 0 || approach.paved.some((stop) => Math.hypot(stop.x - body.x, stop.z - body.z) > 1.8)
    const wait = guideWaitingPoint(point, trail.canWalk)
    guideRoute = [...leg, ...trail.findPath(point, wait)]
    route = [...approach.paved, ...leg]
    roadEntry = approach.entry
    followingRoad = true
    groundMarker.position.set(point.x, groundHeight(point.x, point.z) + .075, point.z)
    setTour({ index, phase: 'walking' })
  }

  function planUnderRay() {
    const [hit] = raycaster.intersectObjects(planFrames, false)
    return passFrames.find(({ frame }) => frame === hit?.object)?.plan
  }

  function openSpot(spot: WorldSpot, plan?: PlanId, storyPage?: number) {
    pauseTour()
    clearRoute()
    wave = 1
    if (spot === 'himan') guideWave = 1.7
    if (spot === 'pass' && nearby === 'pass' && !plan) {
      raycaster.setFromCamera(pointerNdc.set(0, 0), camera)
      plan = planUnderRay()
    }
    callbacks.onInteract(spot, plan, storyPage)
  }

  function interact(plan?: PlanId) {
    if (paused || ride.active) return
    const action = roomAction(indoor) ?? (nearby === 'garden' ? 'garden' : null)
    if (action) {
      openSpot(action, plan)
      return
    }
    if (!body.grounded) return
    if (atBikeStop(body.x, body.z)) {
      pauseTour()
      resetInput()
      setControllerPace(null)
      clearRoute()
      seated = false
      ride.mount()
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      sample = -Infinity
      return
    }
    if (nearby) openSpot(nearby)
  }

  function leaveBike() {
    if (!ride.active) return
    ride.dismount()
    resetInput()
    recoverPlayer(body, TRAFFIC_STOP, groundHeight)
    Object.assign(previous, body)
    safePoint = TRAFFIC_STOP
    stepBank = 0
    sample = -Infinity
    forceFrame = true
  }

  function resetInput() {
    keys.clear()
    ride.release()
    thumbstick.set(0, 0)
    pointer = null
    running = jumpQueued = false
    body.vx = body.vz = 0
  }

  function loseFocus() {
    focused = false
    resetInput()
  }

  function regainFocus() {
    focused = true
  }

  function orient() {
    focusGalleryUntil = -Infinity
    view.reset()
    faceView = true
  }

  function onKeyDown(event: KeyboardEvent) {
    if (view.scenic) {
      if (event.code === 'Escape' && !paused) setScenic(null)
      return
    }
    if (paused || event.altKey || event.metaKey || event.ctrlKey || (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable]'))) return
    if (ride.active) {
      const control = BIKE_KEYS[event.code]
      if (control) {
        event.preventDefault()
        ride.setControl(control, true, event.code)
      }
      if (event.code === 'Escape' && !event.repeat) leaveBike()
      return
    }
    const movement = MOTION_KEYS[event.code]
    if (movement) {
      event.preventDefault()
      pauseTour()
      keys.add(movement)
    }
    if (event.code === 'KeyE' && !event.repeat) interact()
    if (!event.repeat && nearby === 'pass' && /^Digit[1-3]$/.test(event.code)) {
      const display = passFrames[Number(event.code.slice(-1)) - 1]
      if (display) {
        event.preventDefault()
        interact(display.plan)
      }
    }
    if (event.code === 'KeyQ' && !event.repeat) orient()
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') running = true
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      if (!event.repeat) { pauseTour(); jumpQueued = true }
    }
    if (event.code === 'KeyV' && !event.repeat) toggleView()
    if (event.code === 'KeyM' && !event.repeat) callbacks.onMenu('map')
    if (event.code === 'Escape' && !event.repeat && !document.pointerLockElement) callbacks.onMenu('controls')
  }

  function onKeyUp(event: KeyboardEvent) {
    const control = BIKE_KEYS[event.code]
    if (control) ride.setControl(control, false, event.code)
    const movement = MOTION_KEYS[event.code]
    if (movement) keys.delete(movement)
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') running = event.shiftKey
  }

  const canvas = renderer.domElement
  function pointerDown(event: PointerEvent) {
    if (paused || ride.active || view.scenic || document.pointerLockElement === canvas || pointer || event.button !== 0) return
    tappedFrame = undefined
    pointer = { x: event.clientX, y: event.clientY, id: event.pointerId, dragging: false }
    canvas.setPointerCapture(event.pointerId)
  }

  function pointerMove(event: PointerEvent) {
    if (!pointer || pointer.id !== event.pointerId) return
    const dx = event.clientX - pointer.x
    const dy = event.clientY - pointer.y
    if (!pointer.dragging && Math.hypot(dx, dy) < (event.pointerType === 'mouse' ? 4 : 8)) return
    pointer.dragging = true
    pointer.x = event.clientX
    pointer.y = event.clientY
    faceView = true
    lastCameraInput = performance.now()
    view.turn(dx * .0078 * sensitivity, dy * .0067 * sensitivity)
  }

  function pointerUp(event: PointerEvent) {
    if (!pointer || pointer.id !== event.pointerId) return
    const { dragging } = pointer
    pointer = null
    if (event.type === 'pointerup' && !dragging && !paused) {
      const bounds = canvas.getBoundingClientRect()
      pointerNdc.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
      raycaster.setFromCamera(pointerNdc, camera)
      if (nearby === 'pass' && body.grounded) {
        const plan = planUnderRay()
        if (plan) tappedFrame = { spot: 'pass', plan }
      } else if (indoor === 'terms' || indoor === 'letter') {
        const [hit] = raycaster.intersectObjects(storyPanels[indoor], false)
        const story = storyFrames[indoor].find(({ frame }) => frame === hit?.object)
        if (story) tappedFrame = { spot: indoor, page: story.page }
      }
      if (tappedFrame) return
      for (let distance = .15; distance <= 175; distance += .58) {
        raycaster.ray.at(distance, groundHit)
        if (groundHit.y > groundHeight(groundHit.x, groundHit.z)) continue
        let low = distance - .58
        let high = distance
        for (let sample = 0; sample < 5; sample += 1) {
          const middle = (low + high) / 2
          raycaster.ray.at(middle, groundHit)
          if (groundHit.y > groundHeight(groundHit.x, groundHit.z)) low = middle
          else high = middle
        }
        raycaster.ray.at(high, groundHit)
        goTo(groundHit)
        break
      }
    }
  }

  // Let the tap reach the canvas before mounting the dialog.
  function clickFrame() {
    const frame = tappedFrame
    tappedFrame = undefined
    if (frame?.spot === 'pass' && nearby === 'pass') interact(frame.plan)
    if (frame && frame.spot !== 'pass' && indoor === frame.spot && !paused) openSpot(frame.spot, undefined, frame.page)
  }

  function onWheel(event: WheelEvent) {
    if (paused || ride.active || view.scenic) return
    event.preventDefault()
    view.zoomBy(event.deltaY * .012)
  }

  function resize() {
    const { clientWidth, clientHeight } = mount
    if (!clientWidth || !clientHeight) return
    camera.aspect = clientWidth / clientHeight
    portrait = camera.aspect < .82
    camera.updateProjectionMatrix()
    renderer.setSize(clientWidth, clientHeight)
    forceFrame = true
  }

  function setQuality(quality: Quality) {
    const profile = quality === 'auto' ? (software ? 'low' : window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high') : quality
    const dpr = window.devicePixelRatio || 1
    const low = profile === 'low'
    maximumScale = Math.min(dpr, low ? (software ? .50 : .65) : profile === 'medium' ? 1.10 : profile === 'ultra' ? 1.75 : 1.5)
    autoScale = quality === 'auto' && !software
    resolution = maximumScale
    frames = elapsedFrames = 0
    renderer.setPixelRatio(resolution)
    skyState.cloudDetail.value = Number(!low)
    lowSurfaces.setEnabled(low)
    shadowInterval = low ? .13 : profile === 'medium' ? .067 : .038
    shadowRadius = low ? 24 : profile === 'medium' ? 34 : 45
    lampShadows = profile === 'high' || profile === 'ultra'
    nearbyLights[0].castShadow = lampShadows && timeOfDay === 'night'
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    sun.shadow.mapSize.setScalar(low ? 512 : profile === 'ultra' ? 3072 : profile === 'high' ? 2048 : 1024)
    renderer.shadowMap.needsUpdate = true
    camera.far = low ? 326 : 420
    density = low ? .24 : profile === 'medium' ? .61 : 1
    aquatic.setQuality(profile)
    treeDetails.visible = true
    detailDistance = low ? 28 : profile === 'medium' ? 46 : profile === 'high' ? 63 : 86
    for (const tile of treeDetails.children) tile.visible = true
    resize()
  }

  function setEnvironment(nextWeather: ValleyWeather, nextTime: ValleyTime) {
    if (weather === nextWeather && timeOfDay === nextTime) return
    weather = nextWeather
    timeOfDay = nextTime
    const mode = ATMOSPHERE[weather][timeOfDay]
    const night = timeOfDay === 'night'
    const [horizon, dusk, zenith] = mode.sky
    skyState.horizon.value.set(horizon)
    skyState.dusk.value.set(dusk)
    skyState.zenith.value.set(zenith)
    skyState.night.value = Number(night)
    skyState.overcast.value = weather === 'rainy' ? .88 : weather === 'winter' ? .46 : 0
    scene.background = skyState.horizon.value.clone()
    const fog = scene.fog as THREE.FogExp2
    fog.color.set(mode.fog)
    fog.density = mode.density
    hemi.color.set(mode.skyLight)
    hemi.groundColor.set(mode.groundLight)
    hemi.intensity = mode.ambient
    sun.color.set(mode.sun)
    sun.intensity = mode.direct
    sun.shadow.intensity = weather === 'rainy' ? .65 : .95
    nearbyLights[0].castShadow = lampShadows && night
    surfaceWeather.snow.value = Number(weather === 'winter')
    surfaceWeather.wet.value = Number(weather === 'rainy')
    aquatic.setEnvironment(weather, timeOfDay)
    road.setLighting(night, weather === 'rainy')
    traffic.setEnvironment(weather, timeOfDay)
    brishti.setOutfit(weather, timeOfDay)
    himan.setOutfit(weather, timeOfDay)
    portraits?.brishti.setOutfit(weather, timeOfDay)
    portraits?.himan.setOutfit(weather, timeOfDay)
    lanternGlow.opacity = night ? .95 : weather === 'rainy' ? .80 : .63
    lanternGlow.size = night ? 3.1 : 2.25
    clouds.visible = !night && weather === 'normal'
    renderer.shadowMap.needsUpdate = true
    forceFrame = true
  }

  function setScenic(id: ScenicView | null) {
    if (ride.active) return
    resetInput()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    view.setScenic(id)
    setPortraits(id === 'portraits')
    forceFrame = true
    callbacks.onScenic(id)
  }

  function toggleView() {
    if (ride.active) return
    resetInput()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    const mode = view.toggleView()
    brishti.group.visible = playerName.visible = mode !== 'first person'
    callbacks.onView(mode)
  }

  function enterPointerLock() {
    if (view.mode !== 'first person' || !canvas.requestPointerLock) return
    try { void canvas.requestPointerLock()?.catch(() => undefined) } catch { /* Drag-to-look remains available. */ }
  }

  function pointerLook(event: MouseEvent) {
    if (paused || document.pointerLockElement !== canvas) return
    lastCameraInput = performance.now()
    view.turn(event.movementX * .0035 * sensitivity, event.movementY * .0035 * sensitivity)
  }

  function visibilityChange() {
    resetInput()
    stepBank = 0
    last = performance.now()
    forceFrame = true
    if (document.hidden) vehicleAudio.silence()
    waterAudio.setActive(!document.hidden && !presenting)
  }

  function contextLost(event: Event) {
    event.preventDefault()
    renderer.setAnimationLoop(null)
    vehicleAudio.dispose()
    waterAudio.dispose()
    setControllerPace(null)
    callbacks.onFailure()
  }

  function unlockWorldAudio(event: Event) {
    if (!event.isTrusted) return
    const audio = waterAudio.unlock()
    if (audio) vehicleAudio.connect(audio)
  }

  function updateWaterAudio() {
    soundRight.set(1, 0, 0).applyQuaternion(camera.quaternion)
    waterAudio.update(view.scenic || ride.active ? camera.position : body, soundRight.x, soundRight.z)
  }

  function updateNearbyLights(observer: THREE.Vector3) {
    const room = locationRoom(observer.x, observer.z)
    const night = timeOfDay === 'night'
    const range = night ? 11 : 7.5
    const closest: THREE.Vector3[] = []
    let first = range ** 2, second = first
    for (const fixture of fixtures) {
      if (fixture.room !== room) continue
      const distance = fixture.position.distanceToSquared(observer)
      if (distance < first) {
        second = first; first = distance
        closest[1] = closest[0]
        closest[0] = fixture.position
      } else if (distance < second) {
        second = distance
        closest[1] = fixture.position
      }
    }
    nearbyLights.forEach((light, index) => {
      const fixture = closest[index]
      light.distance = range
      light.intensity = fixture ? (night ? 29 : 14) : 0
      if (fixture) light.position.copy(fixture)
    })
    if (Number.isFinite(detailDistance)) for (const tile of treeDetails.children) {
      if (tile instanceof THREE.InstancedMesh && tile.boundingSphere) tile.visible = tile.boundingSphere.center.distanceToSquared(camera.position) < (portrait ? detailDistance * .82 : detailDistance) ** 2
    }
  }

  function updateShadowMap(scenic: boolean) {
    if (!renderer.shadowMap.needsUpdate && worldTime - lastShadow < shadowInterval) return
    lastShadow = worldTime
    const shot = scenic && SCENIC_VIEWS.find(({ id }) => id === view.scenic)
    const wide = shot && (shot.id === 'valley' || shot.id === 'road-loop' || shot.id === 'pavilion')
    const radius = wide ? Math.max(80, shadowRadius * 1.8) : shadowRadius
    if (shot) shadowCenter.fromArray(shot.target)
    else if (ride.active) shadowCenter.copy(brishti.group.position)
    else shadowCenter.set(body.x, body.y + 1, body.z)

    const direction = timeOfDay === 'night' ? MOON_DIRECTION : SUN_DIRECTION
    lightRight.crossVectors(worldUp, direction).normalize()
    lightUp.crossVectors(direction, lightRight)
    const texel = radius * 2 / sun.shadow.mapSize.x
    for (const axis of [lightRight, lightUp]) {
      const coord = shadowCenter.dot(axis)
      shadowCenter.addScaledVector(axis, Math.round(coord / texel) * texel - coord)
    }
    sun.target.position.copy(shadowCenter)
    sun.position.copy(shadowCenter).addScaledVector(direction, 96)
    if (sun.shadow.camera.right !== radius) {
      sun.shadow.camera.left = sun.shadow.camera.bottom = -radius
      sun.shadow.camera.right = sun.shadow.camera.top = radius
      sun.shadow.camera.updateProjectionMatrix()
    }
    renderer.shadowMap.needsUpdate = true
  }

  function nearSpot(position: GroundPoint, roomId: RoomId | null): WorldSpot | null {
    if (onHeartIsland(position.x, position.z)) return 'garden'
    if (roomId === 'garden') return null
    if (roomId) {
      if (roomId === 'home' && atFriendshipWall(position)) return 'pass'
      const target = roomInteractionPoint(ROOMS.find(({ id }) => id === roomId)!)
      return Math.hypot(position.x - target.x, position.z - target.z) <= 3.45 ? roomId : null
    }
    if (tour?.phase === 'walking') return null
    const guidePosition = himan.group.position
    const dx = guidePosition.x - position.x
    const dz = guidePosition.z - position.z
    if (Math.hypot(dx, dz) >= 3.55) return null
    for (let index = 1; index < 6; index += 1) if (!canWalk(position.x + dx * index / 6, position.z + dz * index / 6)) return null
    return 'himan'
  }

  let guideWave = reducedMotion ? 0 : 1.8
  if (!reducedMotion) {
    himan.arms[0].rotation.x = -1.4
    himan.arms[0].rotation.z = .43
  }

  function update(now: number) {
    const delta = Math.min(Math.max((now - last) / 1000, 0), .35)
    last = now
    if (document.hidden || presenting || editionDeparture()) return
    if (paused && booted && !forceFrame) {
      updateWaterAudio()
      if (aquatic.updateFish(delta, camera.position)) renderer.render(scene, camera)
      return
    }
    forceFrame = false
    const scenic = view.scenic !== null
    const playing = !paused && !scenic
    if (!paused) worldTime += delta
    if (autoScale && playing && delta > .001) {
      elapsedFrames += delta
      if (++frames >= 55) {
        const average = elapsedFrames / frames
        const next = average > .026 ? Math.max(.61, resolution - .11) : average < .0175 ? Math.min(maximumScale, resolution + .08) : resolution
        if (next !== resolution) { resolution = next; renderer.setPixelRatio(resolution) }
        frames = elapsedFrames = 0
      }
    }
    if (ride.active) {
      const pose = ride.update(delta, worldTime, camera, reducedMotion, weather === 'rainy' ? .91 : weather === 'winter' ? .83 : 1)
      brishti.group.visible = himan.group.visible = true
      playerName.visible = guideName.visible = findMarker.visible = objectMarker.visible = groundMarker.visible = false
      if (!archBeam.visible) {
        archBeam.visible = true
        renderer.shadowMap.needsUpdate = true
      }
      if (now - sample >= 100) {
        sample = now
        const bike = ride.status
        callbacks.onState({ ...pose, y: TRAFFIC_ROAD.y, grounded: true, walking: false, speed: bike.speed, look: '', indoor: null, nearby: null, nearBike: false, bike })
        updateNearbyLights(camera.position)
      }
      renderWorld(delta, scenic)
      return
    }
    const pressed = (key: MoveKey) => Number(keys.has(key))
    const activePace = focused ? controllerPace : null
    const wantsRun = activePace ? activePace === 'run' : running
    if (thumbstick.lengthSq()) manualMove.copy(thumbstick)
    else manualMove.set(pressed('east') - pressed('west'), Number(activePace !== null || keys.has('north')) - pressed('south')).clampLength(0, 1)
    const { x: lateral, y: forward } = manualMove
    relative.set(0, 0)
    const guidePosition = himan.group.position
    if (playing) stepBank += delta
    while (stepBank >= STEP) {
      previous.x = body.x; previous.y = body.y; previous.z = body.z
      guidePrevious.x = guideBody.x; guidePrevious.y = guideBody.y; guidePrevious.z = guideBody.z
      relative.set(0, 0)
      if (lateral || forward || jumpQueued) { pauseTour(); clearRoute() }
      if (tour?.phase === 'walking' && trail) {
        const gap = Math.hypot(guideBody.x - body.x, guideBody.z - body.z)
        if (meetingGuide && !roadEntry.length && gap < 1.85) meetingGuide = false
        const guidePace = !meetingGuide && gap < 4.35 ? 4.15 : 0
        const playerPace = meetingGuide || guideRoute.length === 0 || gap > 1.55 ? 4.70 : 0
        if (!walkTourRoute(guideBody, guideRoute, guidePace, onGuidedStep) || !walkRoad(playerPace)) pauseTour(true)
        else if (!route.length && !roadEntry.length && !guideRoute.length) {
          body.vx = body.vz = guideBody.vx = guideBody.vz = 0
          followingRoad = false
          setTour({ index: tour.index, phase: tour.index === GUIDED_STOPS.length - 1 ? 'complete' : 'arrived' })
          guideWave = 1.1
        }
        stepBank -= STEP
        continue
      }
      guideBody.vx = guideBody.vz = 0
      if (followingRoad && body.grounded) {
        if (!walkRoad(indoor ? 4.65 : 6.3) || (!roadEntry.length && !route.length)) {
          clearRoute()
          body.vx = body.vz = 0
        }
        stepBank -= STEP
        continue
      }
      let speed = wantsRun ? RUN_SPEED : WALK_SPEED
      if (lateral || forward) {
        seated = false
        relative.set(lateral * Math.cos(view.yaw) - forward * Math.sin(view.yaw), -lateral * Math.sin(view.yaw) - forward * Math.cos(view.yaw))
      } else if (!followingRoad && route.length) {
        if (Math.hypot(route[0].x - body.x, route[0].z - body.z) < .25) route.shift()
        const stop = route[0]
        if (stop) {
          if (canWalk(stop.x, stop.z)) relative.set(stop.x - body.x, stop.z - body.z).normalize()
          speed = Math.min(8.2, Math.hypot(stop.x - body.x, stop.z - body.z) * 13)
        }
      }
      if (jumpQueued) seated = false
      const speedLimit = indoor ? Math.min(speed, wantsRun && (lateral || forward) ? 6.7 : 4.65) : speed
      stepPlayer(body, relative.x * speedLimit, relative.y * speedLimit, jumpQueued, canWalk, groundHeight)
      jumpQueued = false
      stepBank -= STEP
    }
    if (!Number.isFinite(body.y) || body.y < -3 || !canWalk(body.x, body.z)) {
      pauseTour(true)
      recoverPlayer(body, safePoint, groundHeight)
      Object.assign(previous, body)
      clearRoute()
    } else if (body.grounded) {
      safePoint = { x: body.x, z: body.z }
    }
    const alpha = stepBank / STEP
    const position = brishti.group.position
    position.set(THREE.MathUtils.lerp(previous.x, body.x, alpha), THREE.MathUtils.lerp(previous.y, body.y, alpha), THREE.MathUtils.lerp(previous.z, body.z, alpha))
    const moving = Math.hypot(body.vx, body.vz)
    if (moving > .18) relative.set(body.vx, body.vz)
    groundMarker.visible = roadEntry.length > 0 || route.length > 0
    animateAvatar(brishti, worldTime, moving, relative, delta, position.y, body, { yaw: view.yaw + Math.PI, pitch: view.pitch, faceView }, seated, wave)
    brishti.animateDetails(worldTime, moving, reducedMotion, seated)
    wave = Math.max(0, wave - delta)
    guideWave = Math.max(0, guideWave - delta)

    guidePosition.set(THREE.MathUtils.lerp(guidePrevious.x, guideBody.x, alpha), THREE.MathUtils.lerp(guidePrevious.y, guideBody.y, alpha), THREE.MathUtils.lerp(guidePrevious.z, guideBody.z, alpha))
    guideDirection.set(playing ? guideBody.vx : 0, playing ? guideBody.vz : 0)
    const guideSpeed = guideDirection.length()
    const faceBrishti = guideSpeed < .18 && Math.hypot(position.x - guidePosition.x, position.z - guidePosition.z) < 6
    animateAvatar(himan, worldTime, guideSpeed, guideDirection, delta, guidePosition.y, guideBody, { yaw: Math.atan2(position.x - guidePosition.x, position.z - guidePosition.z), pitch: 0, faceView: faceBrishti }, false, guideWave)
    himan.animateDetails(worldTime, guideSpeed, reducedMotion)

    let currentRoom: RoomId | null = null
    for (const entry of rooms) {
      const { room, leaves } = entry
      const inside = Math.abs(position.x - room.x) < room.width / 2 - .32 && Math.abs(position.z - room.z) < room.depth / 2 + .20
      if (inside) currentRoom = room.id
      if ('lighting' in entry && entry.lighting) {
        const eye = camera.position
        entry.lighting.visible = inside || (Math.abs(eye.x - room.x) < room.width / 2 && Math.abs(eye.z - room.z) < room.depth / 2 && eye.y < groundHeight(room.x, room.z) + 4.45)
        entry.lighting.castShadow = lampShadows && entry.lighting.visible
      }
      const approach = [position, guidePosition].some((actor) => Math.abs(actor.x - room.x) < 2.7 && Math.abs(actor.z - room.z - room.depth / 2) < 3.2)
      leaves.forEach((leaf, index) => {
        leaf.rotation.y = THREE.MathUtils.lerp(leaf.rotation.y, approach ? (index ? -1 : 1) * 1.46 : 0, 1 - Math.exp(-delta * 10))
      })
    }
    const currentSpot = nearSpot(position, currentRoom)
    const canAutoLook = playing && now - lastCameraInput > 3500 && view.mode === 'third person'
    const storyRoom = currentRoom === 'terms' || currentRoom === 'letter' ? currentRoom : null
    const enteringGallery = (storyRoom && indoor !== storyRoom) || (currentSpot === 'pass' && nearby !== 'pass')
    if (enteringGallery && canAutoLook) focusGalleryUntil = now + 2400
    const canBoard = atBikeStop(body.x, body.z)
    if (currentSpot !== nearby || currentRoom !== indoor || nearBike !== canBoard || grounded !== body.grounded || now - sample >= 130) {
      indoor = currentRoom
      nearby = currentSpot
      nearBike = canBoard
      sample = now
      grounded = body.grounded
      callbacks.onState({ x: body.x, z: body.z, y: body.y, grounded: body.grounded, speed: moving, yaw: brishti.group.rotation.y, look: `${view.yaw.toFixed(3)},${view.pitch.toFixed(3)}`, nearby, indoor, walking: moving > .18, nearBike, bike: null })
      updateNearbyLights(scenic ? camera.position : position)
    }

    const gallery = nearby === 'pass' ? 'pass' : storyRoom
    const focusGallery = canAutoLook && gallery !== null && now < focusGalleryUntil
    if (!focusGallery && followingRoad && playing && moving > .3 && now - lastCameraInput > 3500) view.followHeading(body.vx, body.vz, delta)
    view.update(position, indoor, delta, gallery, focusGallery)
    objectMarker.visible = !scenic && !gallery && nearby !== null && nearby !== 'himan' && nearby !== 'memory'
    const markerRoom = nearby === 'garden' ? 'garden' : currentRoom
    if (markerRoom && objectMarker.visible) {
      const site = ROOMS.find(({ id }) => id === markerRoom)!
      const z = site.id === 'garden' ? site.z + site.depth / 2 - .71 : site.z - site.depth / 2 + 1.75
      objectMarker.position.set(site.x, groundHeight(site.x, z) + 1.84 + Math.sin(worldTime * 2.5) * .12, z)
      objectMarker.rotation.y = worldTime
    }
    const gateInView = !scenic && (position.z - GATE.z) * (camera.position.z - GATE.z) < 0 && Math.abs(position.x - GATE.x) < 5
    if (archBeam.visible === gateInView) renderer.shadowMap.needsUpdate = true
    archBeam.visible = !gateInView
    booted = true

    brishti.group.visible = playerName.visible = !scenic && view.mode !== 'first person'
    himan.group.visible = view.scenic !== 'portraits'
    if (portraitStage.visible && portraits) {
      const turn = reducedMotion ? 0 : Math.sin(worldTime * .64) * .24
      portraits.brishti.group.rotation.y = .22 + turn
      portraits.himan.group.rotation.y = -.18 + turn
      portraits.brishti.animateDetails(worldTime, 0, reducedMotion)
      portraits.himan.animateDetails(worldTime, 0, reducedMotion)
    }
    guideName.visible = findMarker.visible = !scenic
    groundMarker.visible = !scenic && (roadEntry.length > 0 || route.length > 0)
    updateNameTag(playerName, playerNameWidth, position)
    updateNameTag(guideName, guideNameWidth, guidePosition)
    findMarker.position.set(guidePosition.x, guidePosition.y + 3.16 + (reducedMotion ? 0 : Math.sin(worldTime * 2.5) * .17), guidePosition.z)
    findMarker.rotation.y = reducedMotion ? .35 : worldTime * 1.4
    renderWorld(delta, scenic)
  }

  function renderWorld(delta: number, scenic: boolean) {
    updateWaterAudio()
    const atmosphereTime = reducedMotion ? 0 : worldTime
    skyState.clock.value = atmosphereTime
    aquatic.update(atmosphereTime, camera.position)
    aquatic.updateFish(delta, camera.position)
    traffic.update(delta, ride.rider)
    if (!paused) {
      const position = scenic || ride.active ? camera.position : body
      const rider = ride.sound
      vehicleAudio.update({
        x: position.x, y: position.y + (scenic || rider ? 0 : 1.65), z: position.z,
        vx: rider?.vx ?? (scenic ? 0 : body.vx), vz: rider?.vz ?? (scenic ? 0 : body.vz),
      }, soundRight.x, soundRight.z, traffic.sounds, rider, weather === 'rainy', Boolean(indoor) && !scenic)
    }
    updatePetals(atmosphereTime, weather === 'winter' ? density * .12 : density)
    fallingBlossoms(atmosphereTime, density * (weather === 'normal' ? 1 : weather === 'rainy' ? .40 : .12), camera.position, surfaceWeather.wet.value)
    fireflies(atmosphereTime, weather === 'rainy' ? 0 : density * (timeOfDay === 'night' ? 1.0 : .20) * (weather === 'winter' ? .21 : 1))
    birds(atmosphereTime, weather, timeOfDay, density)
    precipitation(weather, timeOfDay, atmosphereTime, camera.position, density, Boolean(indoor) && !scenic)
    celebration.update(worldTime)
    clouds.position.x = reducedMotion ? 0 : Math.sin(worldTime * .025) * 11
    sky.position.copy(camera.position)
    updateShadowMap(scenic)
    renderer.render(scene, camera)
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(mount)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', loseFocus)
  window.addEventListener('focus', regainFocus)
  window.addEventListener('pointerup', unlockWorldAudio, true)
  window.addEventListener('click', unlockWorldAudio, true)
  window.addEventListener('keydown', unlockWorldAudio, true)
  document.addEventListener('visibilitychange', visibilityChange)
  document.addEventListener('pointerlockchange', resetInput)
  document.addEventListener('mousemove', pointerLook)
  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener('pointermove', pointerMove)
  canvas.addEventListener('pointerup', pointerUp)
  canvas.addEventListener('pointercancel', pointerUp)
  canvas.addEventListener('lostpointercapture', pointerUp)
  canvas.addEventListener('click', clickFrame)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.addEventListener('webglcontextlost', contextLost)
  setQuality('auto')
  renderer.shadowMap.needsUpdate = true
  renderer.setAnimationLoop(update)

  return {
    goTo,
    goToDestination,
    followHiman,
    interact,
    openHome() { if (!paused && body.grounded && nearby === 'home') openSpot('home') },
    leaveBike,
    bikeControl: ride.setControl,
    bikeTilt(value: number) { if (!paused && !document.hidden) ride.setTilt(value) },
    setPaused(value: boolean, presentation = false) {
      paused = value
      if (presenting !== presentation) {
        presenting = presentation
        forceFrame = true
        waterAudio.setActive(!document.hidden && !presenting)
      }
      if (value) {
        vehicleAudio.silence()
        resetInput()
        stepBank = 0
        if (document.pointerLockElement === canvas) document.exitPointerLock()
      }
    },
    toggleMovement(pace: MovePace) {
      if (paused) return
      pauseTour()
      setControllerPace(controllerPace === pace ? null : pace)
    },
    steer(lateral: number, forward: number) {
      if (paused || view.scenic) return
      if (lateral || forward) pauseTour()
      thumbstick.set(lateral, forward).clampLength(0, 1)
    },
    jump() { if (!paused) { pauseTour(); jumpQueued = true } },
    sit() {
      pauseTour()
      setControllerPace(null)
      clearRoute()
      seated = true
      recoverPlayer(body, { x: HOME.x - 6.5, z: HOME.z + .56 }, groundHeight)
      Object.assign(previous, body)
      return seated
    },
    orient,
    toggleView,
    setScenic,
    celebrate() { if (!reducedMotion) celebration.start(worldTime) },
    enterPointerLock,
    setQuality,
    setEnvironment,
    setWaterVolume: waterAudio.setVolume,
    setVehicleVolume: vehicleAudio.setVolume,
    setSensitivity(value: number) { sensitivity = value },
    destroy() {
      renderer.setAnimationLoop(null)
      resizeObserver.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', loseFocus)
      window.removeEventListener('focus', regainFocus)
      window.removeEventListener('pointerup', unlockWorldAudio, true)
      window.removeEventListener('click', unlockWorldAudio, true)
      window.removeEventListener('keydown', unlockWorldAudio, true)
      document.removeEventListener('visibilitychange', visibilityChange)
      document.removeEventListener('pointerlockchange', resetInput)
      document.removeEventListener('mousemove', pointerLook)
      canvas.removeEventListener('webglcontextlost', contextLost)
      vehicleAudio.dispose()
      waterAudio.dispose()
      aquatic.dispose()
      lowSurfaces.setEnabled(false)
      lowSurfaces.dispose()
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) geometries.add(object.geometry)
        if (object instanceof THREE.InstancedMesh) object.dispose()
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite) {
          const current = Array.isArray(object.material) ? object.material : [object.material]
          current.forEach((material) => materials.add(material))
        }
      })
      materials.forEach((material) => {
        if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose()
        material.dispose()
      })
      geometries.forEach((geometry) => geometry.dispose())
      sun.shadow.map?.dispose()
      nearbyLights.forEach((light) => light.shadow.map?.dispose())
      for (const room of rooms) if ('lighting' in room) room.lighting?.shadow.map?.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}

export type ValleyClient = ReturnType<typeof createValley>
