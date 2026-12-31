import * as THREE from 'three'
import type { ValleyAvatar } from './valleyCharacters'
import { BIKE_INNER_EDGE, BIKE_OUTER_EDGE, BIKE_PARK, BIKE_START, BIKE_START_LANE, ROAD_LENGTH, roadPose, TRAFFIC_ROAD as ROAD } from './valleyRoadLoop'
import { buildPlayerBike } from './valleyTraffic'
import type { BikeSound } from './valleyVehicleAudio'

export type RideControl = 'left' | 'right' | 'throttle' | 'back' | 'brake' | 'boost'
export interface RideStatus { speed: number; boost: number; laps: number; boosting: boolean; reversing: boolean }

export function createBikeRide(scene: THREE.Scene, brishti: ValleyAvatar, himan: ValleyAvatar, blocksRider: (distance: number, lane: number) => boolean) {
  const bike = buildPlayerBike(scene)
  const guidePosition = new THREE.Vector3()
  const guideRotation = new THREE.Quaternion()
  const eye = new THREE.Vector3()
  const aim = new THREE.Vector3()
  const controls = new Map<RideControl, Set<string>>()
  const held = (control: RideControl) => Boolean(controls.get(control)?.size)
  let active = false
  let distance = BIKE_START
  let farthest = BIKE_START
  let lane = BIKE_START_LANE
  let speed = 0
  let boost = 1
  let steering = 0
  let tilt = 0
  let boosting = false
  let cameraReady = false
  const sound: BikeSound = {
    x: BIKE_PARK.x, y: ROAD.y + .8, z: BIKE_PARK.z, vx: 0, vz: 0,
    speed: 0, load: 0, braking: 0, steering: 0, boosting: false,
  }

  function park() { bike.place(BIKE_PARK.x, ROAD.y + .098, BIKE_PARK.z, Math.PI / 2, -.07, 0) }
  park()

  function seat(avatar: ValleyAvatar, driver: boolean) {
    bike.group.add(avatar.group)
    avatar.group.position.set(0, driver ? .24 : .28, driver ? -.22 : -1.01)
    avatar.group.rotation.set(driver ? .16 : .09, 0, 0)
    avatar.head.rotation.set(driver ? -.16 : -.09, 0, 0)
    for (let index = 0; index < 2; index += 1) {
      const side = index ? 1 : -1
      avatar.feet[index].rotation.set(driver ? -.76 : -.66, 0, side * .29)
      avatar.arms[index].rotation.set(driver ? -1.17 : -.98, 0, side * (driver ? -.07 : -.13))
    }
  }

  return {
    get active() { return active },
    get rider() { return active ? { distance, lane } : undefined },
    get sound() { return active ? sound : null },
    get status(): RideStatus {
      return { speed: Math.round(Math.abs(speed) * 3.6), boost: Math.round(boost * 100), laps: Math.floor((farthest - BIKE_START) / ROAD_LENGTH), boosting, reversing: speed < -.05 }
    },
    setControl(control: RideControl, pressed: boolean, source = 'button') {
      if (!active) return
      const sources = controls.get(control)
      if (pressed && !sources) controls.set(control, new Set([source]))
      else if (pressed) sources?.add(source)
      else sources?.delete(source)
    },
    setTilt(value: number) { if (active) tilt = THREE.MathUtils.clamp(value, -1, 1) },
    release() { controls.clear(); tilt = 0 },
    mount() {
      if (active) return
      active = true
      distance = farthest = BIKE_START
      lane = blocksRider(distance, BIKE_START_LANE) ? BIKE_OUTER_EDGE : BIKE_START_LANE
      const { x, z } = roadPose(distance, lane)
      Object.assign(sound, { x, z, vx: 0, vz: 0, speed: 0, load: 0, braking: 0, steering: 0, boosting: false })
      speed = steering = tilt = 0
      boost = 1
      boosting = cameraReady = false
      controls.clear()
      guidePosition.copy(himan.group.position)
      guideRotation.copy(himan.group.quaternion)
      seat(brishti, true)
      seat(himan, false)
    },
    dismount() {
      if (!active) return
      active = false
      controls.clear()
      tilt = 0
      scene.add(brishti.group, himan.group)
      brishti.group.rotation.set(0, 0, 0)
      himan.group.position.copy(guidePosition)
      himan.group.quaternion.copy(guideRotation)
      for (const avatar of [brishti, himan]) {
        avatar.head.rotation.set(0, 0, 0)
        for (const limb of [...avatar.arms, ...avatar.feet]) limb.rotation.set(0, 0, 0)
      }
      park()
    },
    update(elapsed: number, time: number, camera: THREE.PerspectiveCamera, reducedMotion: boolean, grip: number) {
      const left = held('left'), right = held('right')
      const direction = left || right ? Number(right) - Number(left) : tilt
      const brake = held('brake') || (held('throttle') && held('back'))
      const throttle = held('throttle') && !brake
      const back = held('back') && !brake
      boosting = throttle && speed >= 0 && held('boost') && boost > 0
      boost = THREE.MathUtils.clamp(boost + (boosting ? -.24 : held('boost') ? 0 : .12) * elapsed, 0, 1)
      const cap = (boosting ? 36 : 27) * grip
      const targetSpeed = throttle ? cap : back ? -5.5 * grip : 0
      const previousPace = Math.abs(speed)
      steering = THREE.MathUtils.lerp(steering, direction, 1 - Math.exp(-elapsed * 12))
      const ticks = Math.max(1, Math.ceil(elapsed / .026))
      const step = elapsed / ticks
      for (let tick = 0; tick < ticks; tick += 1) {
        const changingDirection = speed * targetSpeed < 0
        const rate = brake ? 24 : changingDirection ? 18 : throttle ? (boosting ? 14 : 8.8) : back ? 4.5 : 2.7
        const target = changingDirection ? 0 : targetSpeed
        speed += THREE.MathUtils.clamp(target - speed, -rate * step, rate * step)
        // A bike stopped by traffic can still pull out under throttle.
        const lateral = Math.min(7.6, Math.max(throttle || back ? 2.8 : 0, Math.abs(speed) * .65))
        const nextLane = THREE.MathUtils.clamp(lane - steering * lateral * step * grip, BIKE_INNER_EDGE, BIKE_OUTER_EDGE)
        if (!blocksRider(distance, nextLane)) lane = nextLane
        if (blocksRider(distance + speed * step, lane)) speed = 0
        distance += speed * step
        farthest = Math.max(farthest, distance)
      }

      const pose = roadPose(distance, lane)
      const ahead = roadPose(distance + 7, lane)
      const corner = Math.atan2(Math.sin(ahead.yaw - pose.yaw), Math.cos(ahead.yaw - pose.yaw))
      const pace = Math.abs(speed)
      if (elapsed > .001) {
        sound.vx = (pose.x - sound.x) / elapsed
        sound.vz = (pose.z - sound.z) / elapsed
        sound.braking = THREE.MathUtils.clamp(((previousPace - pace) / elapsed - 4) / 19, 0, 1)
      }
      sound.x = pose.x
      sound.z = pose.z
      sound.speed = speed
      sound.load = throttle ? 1 : back ? .42 : .05
      sound.steering = Math.abs(steering)
      sound.boosting = boosting
      const lean = reducedMotion ? 0 : (steering * .27 - corner * .48) * Math.min(1, pace / 15)
      const yaw = pose.yaw - steering * .16 * Math.min(1, pace / 5) * Math.sign(speed)
      bike.place(pose.x, ROAD.y, pose.z, yaw, lean, distance - BIKE_START)
      brishti.animateDetails(time, pace * .32, reducedMotion, true)
      himan.animateDetails(time, pace * .32, reducedMotion, true)

      const chaseLane = lane - 2.65
      const chase = roadPose(distance - (camera.aspect < 1 ? 8.6 : 7.0), chaseLane)
      eye.set(chase.x, ROAD.y + 4.0, chase.z)
      aim.set(ahead.x, ROAD.y + 1.30, ahead.z)
      if (!cameraReady) camera.position.copy(eye)
      else camera.position.lerp(eye, 1 - Math.exp(-elapsed * 13))
      cameraReady = true
      const fov = (camera.aspect < 1 ? 61 : 57) + (reducedMotion ? 0 : pace * .17)
      if (Math.abs(camera.fov - fov) > .05) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
      camera.lookAt(aim)
      return pose
    },
  }
}
