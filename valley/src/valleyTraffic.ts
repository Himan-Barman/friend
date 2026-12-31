import * as THREE from 'three'
import type { ValleyTime, ValleyWeather } from './valleyEnvironment'
import { leftTrafficLane, ROAD_LENGTH, roadPose, TRAFFIC_ROAD as ROAD, wrapRoad } from './valleyRoadLoop'
import type { TrafficSound, VehicleKind } from './valleyVehicleAudio'
import { makeGlowTexture } from './voxelMaterials'

type Finish = 'body' | 'rubber' | 'glass' | 'lights' | 'shadow' | 'beam'
interface Part { finish: Finish; offset: THREE.Matrix4; color: THREE.Color; rolling: boolean }
interface Vehicle { parts: Part[]; distance: number; direction: 1 | -1; radius: number; halfLength: number; halfWidth: number; count: Record<Finish, number>; sound: TrafficSound }

const TIRE = '#25242b'
const RIM = '#aaa9aa'
const TRIM = '#37333b'
const GLASS = '#83b7ce'
const HEADLIGHT = '#fff0bf'
const TAILLIGHT = '#f06b62'
const SKIN = ['#e9ac88', '#b57c61', '#f0c3a0', '#895d55', '#d89573']
const HAIR = ['#442f39', '#584039', '#342b36', '#714d3a']
const SHIRTS = ['#f1a5bb', '#7bb3a1', '#87a8d4', '#e4bb79', '#a892bb']

function makeVehicle(kind: VehicleKind, color: string, accent: string, variation: number, distance: number, direction: 1 | -1, withRiders = true): Vehicle {
  const parts: Part[] = []
  const count = { body: 0, rubber: 0, glass: 0, lights: 0, shadow: 0, beam: 0 }
  const partPose = new THREE.Object3D()
  const radius = kind === 'motorbike' ? .41 : kind === 'car' ? .45 : .56
  function part(finish: Finish, tint: string, x: number, y: number, z: number, width: number, height: number, depth: number, rotationX = 0, rotationZ = 0) {
    partPose.position.set(x, y, z)
    partPose.rotation.set(rotationX, 0, rotationZ)
    partPose.scale.set(width, height, depth)
    partPose.updateMatrix()
    parts.push({ finish, offset: partPose.matrix.clone(), color: new THREE.Color(tint), rolling: finish === 'rubber' })
    count[finish] += 1
  }
  const body = (tint: string, x: number, y: number, z: number, w: number, h: number, d: number, pitch = 0, roll = 0) => part('body', tint, x, y, z, w, h, d, pitch, roll)
  const glass = (x: number, y: number, z: number, w: number, h: number, d: number, pitch = 0) => part('glass', GLASS, x, y, z, w, h, d, pitch)
  const light = (tint: string, x: number, y: number, z: number, w: number, h: number) => part('lights', tint, x, y, z, w, h, .09)

  function wheel(x: number, z: number, thickness: number) {
    part('rubber', TIRE, x, radius, z, radius * 2, thickness, radius * 2, 0, Math.PI / 2)
    for (const side of [-1, 1]) {
      part('rubber', RIM, x + side * thickness * .52, radius, z, radius * .93, .066, radius * .93, 0, Math.PI / 2)
    }
  }

  function passenger(x: number, y: number, z: number, scale: number, index: number, helmet = false) {
    const skin = SKIN[(variation + index) % SKIN.length]
    const hair = HAIR[(variation + index) % HAIR.length]
    const shirt = SHIRTS[(variation * 2 + index) % SHIRTS.length]
    body(shirt, x, y - .39 * scale, z, .51 * scale, .56 * scale, .37 * scale)
    body(skin, x, y, z, .40 * scale, .39 * scale, .40 * scale)
    body(helmet ? color : hair, x, y + .18 * scale, z - .023 * scale, .45 * scale, .17 * scale, .46 * scale)
    body(helmet ? color : hair, x, y + .045 * scale, z - .18 * scale, .43 * scale, .29 * scale, .12 * scale)
    for (const side of [-1, 1]) body(helmet ? '#352e3c' : '#493944', x + side * .092 * scale, y + .03 * scale, z + .203 * scale, .050 * scale, .044 * scale, .026 * scale)
    if (!helmet) return
    const armReach = index === 0 ? .21 : .03
    for (const side of [-1, 1]) {
      body(shirt, x + side * .26 * scale, y - .40 * scale, z + armReach, .16 * scale, .56 * scale, .18 * scale, index === 0 ? -1.0 : -.33)
      body(skin, x + side * .27 * scale, y - .50 * scale, z + armReach + .18, .13 * scale, .12 * scale, .15 * scale)
      body('#494655', x + side * .23 * scale, y - .86 * scale, z + .05, .20 * scale, .59 * scale, .22 * scale, .26)
      body('#302934', x + side * .23 * scale, y - 1.12 * scale, z + .12, .21 * scale, .14 * scale, .32 * scale)
    }
  }

  if (kind === 'motorbike') {
    wheel(0, -1.16, .31)
    wheel(0, 1.10, .25)
    body(TRIM, 0, .57, -.02, .43, .39, 1.68)
    body(RIM, 0, .65, .02, .56, .39, .64)
    body(color, 0, .99, .25, .68, .39, .96)
    body(accent, 0, 1.12, .33, .59, .13, .73)
    body(TRIM, 0, .96, -.67, .56, .16, 1.18)
    body(color, 0, .78, -1.19, .44, .16, .76)
    for (const side of [-1, 1]) {
      body(RIM, side * .16, .74, 1.0, .11, 1.02, .11, .22)
      body(RIM, side * .18, .47, -.78, .11, .13, 1.16)
      body(TRIM, side * .34, 1.25, .67, .24, .10, .12)
    }
    body(RIM, 0, 1.25, .66, .60, .06, .09)
    light(HEADLIGHT, 0, 1.00, 1.20, .37, .26)
    light(TAILLIGHT, 0, .84, -1.57, .34, .13)
    if (withRiders) {
      passenger(0, 1.87, -.28, .97, 0, true)
      if (variation % 2 === 1) passenger(0, 1.91, -.93, .90, 1, true)
    }
    part('shadow', '#6f5a68', 0, .018, -.04, 1.6, 1, 3.36)
    part('beam', '#ffda9d', 0, .025, 3.95, 1.65, 1, 5.50)
  } else {
    const car = kind === 'car', bus = kind === 'bus'
    const width = car ? 2.22 : 2.85
    const length = car ? 4.62 : bus ? 8.14 : 6.98
    const nose = length * .5
    const base = car ? .64 : .82
    const belt = car ? 1.03 : 1.27
    const top = car ? 1.99 : bus ? 3.13 : 2.76
    const window = car ? 1.50 : bus ? 2.24 : 2.19
    const colorBand = car ? .22 : .31
    const frontAxle = nose - (car ? .92 : 1.33)
    const backAxle = -nose + (car ? .92 : 1.52)
    body(TRIM, 0, base - .22, -.04, width * .90, .31, length * .86)
    body(color, 0, (base + belt) / 2, 0, width, belt - base, length)
    body(accent, 0, belt - colorBand / 2, 0, width + .016, colorBand, length + .01)
    for (const side of [-1, 1]) {
      const wx = side * (width / 2 - .225)
      wheel(wx, frontAxle, car ? .31 : .40)
      wheel(wx, backAxle, car ? .31 : .40)
      if (kind === 'truck') wheel(wx, backAxle + 1.20, .40)
      light(HEADLIGHT, side * (width / 2 - .33), belt - .11, nose + .048, car ? .48 : .54, .20)
      light(TAILLIGHT, side * (width / 2 - .25), belt - .061, -nose - .045, .27, car ? .25 : .35)
      body('#c3b7ab', side * (width / 2 + .105), window - .17, bus ? nose - .40 : nose - .57, .27, .16, .18)
    }
    body('#b5a8a6', 0, base - .11, nose, width * .98, .20, .17)
    body(TRIM, 0, belt - .12, nose + .019, width * .40, .20, .08)
    body(TRIM, 0, base - .10, -nose, width * .96, .22, .18)
    body('#e6dad2', 0, belt - .17, -nose - .053, .46, .19, .04)
    body(color, 0, top - .095, bus ? .00 : car ? -.14 : nose - 1.19, bus ? width : car ? width * .81 : width * .96, .19, bus ? length * .992 : car ? 2.32 : 2.14)
    if (car) {
      body(color, 0, belt - .008, 1.64, width * .96, .27, 1.29)
      body(color, 0, belt - .01, -1.65, width * .96, .28, 1.28)
      glass(0, 1.53, 1.27, width * .82, .82, .05, .37)
      glass(0, 1.52, -1.33, width * .80, .78, .05, -.33)
      for (const side of [-1, 1]) {
        glass(side * width * .411, 1.54, -.11, .040, .63, 2.33)
        for (const z of [-1.23, -.21, 1.06]) body(color, side * width * .404, 1.53, z, .08, .71, .09)
        body(TRIM, side * width * .506, 1.08, -.59, .037, .08, .26)
      }
      passenger(.48, 1.55, .52, .84, 0)
      if (variation % 3 !== 0) passenger(-.48, 1.55, .46, .82, 1)
      if (variation % 3 === 1) passenger(-.47, 1.55, -.62, .82, 2)
      if (variation === 7) body('#ffdb7c', 0, 2.07, -.25, .74, .18, .37)
    } else {
      glass(0, window + .02, nose - .05, width * .87, .98, .064)
      body(TRIM, 0, window + .02, nose + .003, .08, 1.01, .06)
      body('#35615e', 0, top - .34, nose + .01, width * .52, .26, .075)
      for (let i = 0; i < 6; i += 1) light('#ffce7c', (i - 2.5) * .14, top - .34, nose + .045, .078, .060)
      passenger(.73, window + .03, nose - .42, 1.03, 0)
      const rows = bus ? 5 : 1
      for (const side of [-1, 1]) {
        const sideX = side * (width / 2 - .05)
        const stride = bus ? 1.29 : 1.22
        const start = nose - (bus ? 1.44 : .99)
        glass(sideX, window + .02, start - (rows - 1) * stride / 2, .07, 1.04, stride * rows + .15)
        for (let i = 0; i <= rows; i += 1) body(color, sideX, window, start + stride * (.55 - i), .10, 1.26, .13)
        for (let i = 0; i < rows; i += 1) {
          const z = start - i * stride - .16
          if (bus) body('#59485a', side * .91, window - .37, z - .37, .65, .92, .21)
          if ((i + variation + side) % 4 !== 0) passenger(side * (bus ? .96 : .62), window + .01, z, 1, i + (side === -1 ? 1 : 2))
        }
        body(accent, sideX, top - .26, start - (rows - 1) * stride / 2, .13, .23, stride * rows + .28)
        if (bus) body(TRIM, sideX, belt + .43, nose - 1.26, .095, .88, .085)
      }
      if (bus) {
        glass(0, window, -nose + .04, width * .82, 1.01, .065)
        for (const z of [-1.48, 1.48]) body(accent, 0, top + .04, z, 1.13, .15, .84)
      } else {
        body(accent, 0, 1.78, -1.20, width * 1.015, 2.26, 4.40)
        body('#e3c7ac', 0, 2.94, -1.20, width * 1.04, .16, 4.50)
        for (const side of [-1, 1]) {
          body('#d1aa8e', side * (width / 2 + .036), 1.59, -1.20, .035, .17, 4.30)
          for (const z of [-2.79, -1.75, -.70, .44]) body('#a38e82', side * (width / 2 + .031), 1.73, z, .044, 2.10, .06)
        }
      }
    }
    part('shadow', '#705762', 0, .018, 0, width + .62, 1, length + .75)
    for (const side of [-1, 1]) part('beam', '#ffdfae', side * width * .33, .026, nose + 3.15, width * 1.18, 1, 6.38)
  }
  const halfLength = { car: 2.42, motorbike: 1.63, bus: 4.24, truck: 3.65 }[kind]
  const halfWidth = { car: 1.27, motorbike: .55, bus: 1.59, truck: 1.59 }[kind]
  const { x, z } = roadPose(distance, leftTrafficLane(direction))
  return { parts, distance, direction, radius, count, halfLength, halfWidth, sound: { kind, x, y: ROAD.y + .8, z, vx: 0, vz: 0, speed: 0, load: 0 } }
}

function rotateWheel(matrix: THREE.Matrix4, offset: THREE.Matrix4, turn: number) {
  const { 13: y, 14: z } = offset.elements
  const c = Math.cos(turn), s = Math.sin(turn)
  return matrix.makeRotationX(turn).setPosition(0, y * (1 - c) + z * s, z * (1 - c) - y * s)
}

export function buildPlayerBike(scene: THREE.Scene) {
  const model = makeVehicle('motorbike', '#ab567b', '#f5c68c', 0, 0, 1, false)
  const group = new THREE.Group()
  group.name = 'Bus stop motorcycle'
  scene.add(group)
  const box = new THREE.BoxGeometry()
  const tire = new THREE.CylinderGeometry(.5, .5, 1, 14)
  const wheels: { mesh: THREE.Mesh; part: Part }[] = []
  for (const part of model.parts) {
    if (part.finish === 'shadow' || part.finish === 'beam') continue
    const material = part.finish === 'lights'
      ? new THREE.MeshBasicMaterial({ color: part.color, toneMapped: false })
      : new THREE.MeshLambertMaterial({ color: part.color })
    const mesh = new THREE.Mesh(part.rolling ? tire : box, material)
    mesh.matrixAutoUpdate = false
    mesh.matrix.copy(part.offset)
    mesh.castShadow = part.finish === 'body' || part.finish === 'rubber'
    mesh.receiveShadow = true
    group.add(mesh)
    if (part.rolling) wheels.push({ mesh, part })
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    map: makeGlowTexture(), color: '#342932', transparent: true, opacity: .65, depthWrite: false,
  }))
  shadow.position.y = .028
  scene.add(shadow)
  const rolling = new THREE.Matrix4()
  return {
    group,
    place(x: number, y: number, z: number, yaw: number, lean: number, distance: number) {
      group.position.set(x, y, z)
      group.rotation.set(0, yaw, lean, 'YXZ')
      shadow.position.set(x, y + .028, z)
      shadow.rotation.y = yaw
      for (const { mesh, part } of wheels) {
        mesh.matrix.multiplyMatrices(rotateWheel(rolling, part.offset, -distance / model.radius), part.offset)
        mesh.matrixWorldNeedsUpdate = true
      }
    },
  }
}

export interface RoadRider { distance: number; lane: number }

export function buildTraffic(scene: THREE.Scene) {
  const group = new THREE.Group()
  group.name = 'blossom-road-traffic'
  scene.add(group)
  const trips: readonly [1 | -1, readonly (readonly [number, VehicleKind, string, string])[]][] = [
    [1, [[3, 'car', '#cf716b', '#ed9187'], [21, 'motorbike', '#ce8a45', '#e4af63'], [46, 'truck', '#626c93', '#ab765b'], [66, 'car', '#d4c2a4', '#f2eaac'], [86, 'motorbike', '#6d5591', '#a88bb4'], [106, 'bus', '#385d63', '#78a6a1'], [128, 'car', '#8a5f85', '#b986a9'], [151, 'car', '#c1a363', '#f0c963'], [174, 'truck', '#4f8182', '#b88c6a']]],
    [-1, [[5, 'truck', '#b26468', '#ab907d'], [25, 'car', '#6b9bae', '#9fc8ce'], [44, 'motorbike', '#ba645e', '#e89583'], [66, 'bus', '#8a5667', '#db8e9c'], [88, 'car', '#689184', '#97b8a0'], [109, 'bus', '#7e776c', '#dac198'], [132, 'motorbike', '#597ca5', '#96a8d3'], [152, 'truck', '#858b60', '#ae8875'], [173, 'car', '#bb796b', '#d79e85']]],
  ]
  const fleet = trips.flatMap(([direction, vehicles]) => vehicles.map(([offset, kind, color, accent], i) => makeVehicle(kind, color, accent, i + (direction === -1 ? 1 : 0), wrapRoad(direction * offset / 190 * ROAD_LENGTH + (direction === -1 ? 41 : 0)), direction)))
  const cube = new THREE.BoxGeometry()
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const glow = makeGlowTexture()
  const paint = new THREE.MeshLambertMaterial()
  const rubber = new THREE.MeshLambertMaterial()
  const glass = new THREE.MeshBasicMaterial({ transparent: true, opacity: .28, depthWrite: false, side: THREE.FrontSide })
  const lights = new THREE.MeshBasicMaterial({ color: '#d3c0b1', toneMapped: false })
  const shadow = new THREE.MeshBasicMaterial({ map: glow, color: '#2f2631', transparent: true, opacity: .71, depthWrite: false })
  const beam = new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: .67, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  const layer = (finish: Finish, geometry: THREE.BufferGeometry, material: THREE.Material, order = 0) => {
    const mesh = new THREE.InstancedMesh(geometry, material, fleet.reduce((total, vehicle) => total + vehicle.count[finish], 0))
    mesh.name = `traffic-${finish}`
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled = true
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3((ROAD.west + ROAD.east) / 2, ROAD.y + 1.7, (ROAD.north + ROAD.south) / 2), Math.hypot(ROAD.east - ROAD.west, ROAD.south - ROAD.north) / 2 + 12)
    mesh.castShadow = finish === 'body' || finish === 'rubber'
    mesh.receiveShadow = mesh.castShadow
    mesh.renderOrder = order
    group.add(mesh)
    return mesh
  }
  const batches = {
    body: layer('body', cube, paint),
    rubber: layer('rubber', new THREE.CylinderGeometry(.5, .5, 1, 10), rubber),
    glass: layer('glass', cube, glass, 5),
    lights: layer('lights', cube, lights),
    shadow: layer('shadow', plane, shadow, 1),
    beam: layer('beam', plane, beam, 3),
  }
  const finishList = Object.keys(batches) as Finish[]
  const next = { body: 0, rubber: 0, glass: 0, lights: 0, shadow: 0, beam: 0 }
  for (const { parts } of fleet) for (const part of parts) batches[part.finish].setColorAt(next[part.finish]++, part.color)

  const speed = { 1: 7.65, '-1': 8.85 }
  const root = new THREE.Object3D()
  const rolling = new THREE.Matrix4()
  const transform = new THREE.Matrix4()
  let weather: ValleyWeather = 'normal'
  let night = false
  let lastWet = 0
  let lastNight = false

  return {
    sounds: fleet.map(({ sound }) => sound),
    setEnvironment(nextWeather: ValleyWeather, time: ValleyTime) { weather = nextWeather; night = time === 'night' },
    blocksRider(distance: number, lane: number) {
      return fleet.some((vehicle) => {
        if (Math.abs(lane - leftTrafficLane(vehicle.direction)) >= vehicle.halfWidth + .48) return false
        const gap = wrapRoad(vehicle.distance - distance + ROAD_LENGTH / 2) - ROAD_LENGTH / 2
        return Math.abs(gap) < vehicle.halfLength + 2.75
      })
    },
    update(elapsed: number, rider?: RoadRider) {
      const wet = Number(weather === 'rainy')
      if (wet !== lastWet || night !== lastNight) {
        lights.color.set(night ? '#fff4df' : wet ? '#e6d6c2' : '#d3c0b1')
        beam.opacity = night ? (wet ? .94 : .71) : .24
        glass.opacity = night ? .19 : .28
        lastWet = wet
        lastNight = night
      }
      batches.beam.visible = night || wet === 1
      const pace = weather === 'normal' ? 1 : weather === 'rainy' ? .86 : .77
      for (const finish of finishList) next[finish] = 0
      for (const vehicle of fleet) {
        const { direction, sound } = vehicle
        const lane = leftTrafficLane(direction)
        const targetAdvance = speed[direction] * elapsed * pace
        let advance = targetAdvance
        if (rider && Math.abs(lane - rider.lane) < vehicle.halfWidth + .48) {
          const gap = wrapRoad((rider.distance - vehicle.distance) * direction)
          advance = Math.min(advance, Math.max(0, gap - vehicle.halfLength - 2.8))
        }
        for (const ahead of fleet) {
          if (ahead === vehicle || ahead.direction !== direction) continue
          const gap = wrapRoad((ahead.distance - vehicle.distance) * direction)
          advance = Math.min(advance, Math.max(0, gap - ahead.halfLength - vehicle.halfLength - 2))
        }
        vehicle.distance = wrapRoad(vehicle.distance + direction * advance)
        const { x, z, yaw } = roadPose(vehicle.distance, lane)
        if (elapsed > .001) {
          const vx = (x - sound.x) / elapsed
          const vz = (z - sound.z) / elapsed
          const speed = Math.hypot(vx, vz)
          sound.load = Math.min(1, advance / targetAdvance * .48 + Math.max(0, speed - sound.speed) / (elapsed * 19))
          sound.speed = speed
          sound.vx = vx
          sound.vz = vz
        }
        sound.x = x
        sound.z = z
        root.position.set(x, ROAD.y, z)
        root.rotation.y = yaw + (direction === -1 ? Math.PI : 0)
        root.updateMatrix()
        const turn = -vehicle.distance * direction / vehicle.radius
        for (const part of vehicle.parts) {
          const batch = batches[part.finish]
          const index = next[part.finish]++
          if (!batch.visible) continue
          const { offset } = part
          if (part.rolling) {
            transform.multiplyMatrices(root.matrix, rotateWheel(rolling, offset, turn)).multiply(offset)
          } else transform.multiplyMatrices(root.matrix, offset)
          batch.setMatrixAt(index, transform)
        }
      }
      for (const finish of finishList) if (batches[finish].visible) batches[finish].instanceMatrix.needsUpdate = true
    },
  }
}
