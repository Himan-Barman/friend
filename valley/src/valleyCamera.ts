import * as THREE from 'three'
import { BUILDINGS, FRIENDSHIP_WALL_CENTER, groundHeight, roomCeilingHeight, roomElevation, ROOM_ENTRY_BUFFER, SCENIC_VIEWS, STORY_WALLS, type RoomId, type ScenicView, type StoryRoom } from './valleyMap'
import type { Obstacle } from './valleyEstate'

const START_PITCH = -.29
const MAX_PITCH = THREE.MathUtils.degToRad(83)
const DEFAULT_ZOOM = 16
export const CAMERA_MODES = ['third person', 'first person', 'orbit', 'aerial'] as const
export type CameraMode = typeof CAMERA_MODES[number]

function roomCameraBounds() {
  return BUILDINGS.map((room) => {
    const { id, x, z, width, depth } = room
    const halfWidth = width / 2
    const halfDepth = depth / 2
    const height = id === 'home' ? 6.7 : 4.45
    const base = roomElevation(room)
    const frontZ = z + halfDepth
    const backZ = z - halfDepth
    const box = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) =>
      new THREE.Box3(new THREE.Vector3(x1, y1 + base, z1), new THREE.Vector3(x2, y2 + base, z2))
    const interior = box(x - halfWidth + .56, .52, backZ + .56, x + halfWidth - .56, roomCeilingHeight(room) - .30, frontZ - .56)

    if (id === 'garden') return {
      id,
      interior,
      exterior: [
        box(x - 4.22, 3.62, z - 3.18, x + 4.22, 4.25, z + 3.18),
        box(x - 3.1, 4.25, z - 2.30, x + 3.1, 5.24, z + 2.30),
        box(x - 1.0, 5.24, z - .84, x + 1.0, 6.75, z + .84),
      ],
    }

    return {
      id,
      interior,
      exterior: [
        box(x - halfWidth - .32, 0, backZ, x - halfWidth + .32, height, frontZ),
        box(x + halfWidth - .32, 0, backZ, x + halfWidth + .32, height, frontZ),
        box(x - halfWidth, 0, backZ - .32, x + halfWidth, height, backZ + .32),
        box(x - halfWidth, 0, frontZ - .32, x - ROOM_ENTRY_BUFFER, height, frontZ + .32),
        box(x + ROOM_ENTRY_BUFFER, 0, frontZ - .32, x + halfWidth, height, frontZ + .32),
        box(x - halfWidth, height * .72, frontZ - .36, x + halfWidth, height, frontZ + .36),
        box(x - halfWidth - .62, height - .16, backZ - .65, x + halfWidth + .62, height + .55, frontZ + .65),
        box(x - halfWidth * .75, height + .55, backZ - .25, x + halfWidth * .75, height + (id === 'home' ? 4.9 : 2.2), frontZ + .25),
      ],
    }
  })
}

export function createValleyCamera(camera: THREE.PerspectiveCamera, obstacles: Obstacle[] = []) {
  const rooms = roomCameraBounds()
  const trees = obstacles.flatMap(({ x, z, width, depth, height, canopy }) => {
    if (height === undefined) return []
    const y = groundHeight(x, z)
    return [
      new THREE.Box3(new THREE.Vector3(x - width / 2, y, z - depth / 2), new THREE.Vector3(x + width / 2, y + height, z + depth / 2)),
      ...(canopy ?? []),
    ]
  })
  const pivot = new THREE.Vector3()
  const lifted = new THREE.Vector3()
  const trace = new THREE.Ray()
  const inward = new THREE.Ray()
  const hit = new THREE.Vector3()
  const desired = new THREE.Vector3()
  const target = new THREE.Vector3()
  const rotation = new THREE.Quaternion()
  const lookMatrix = new THREE.Matrix4()
  let yaw = 0
  let pitch = START_PITCH
  let targetYaw = yaw
  let targetPitch = pitch
  let zoom = DEFAULT_ZOOM
  let boomLength = DEFAULT_ZOOM
  let started = false
  let mode: CameraMode = 'third person'
  let visualPitch = pitch
  let transition = 1
  let wallFraming = 0
  let scenic: typeof SCENIC_VIEWS[number] | undefined

  function traceDistance(boxes: THREE.Box3[], length: number) {
    for (const box of boxes) {
      if (box.containsPoint(trace.origin)) continue
      const point = trace.intersectBox(box, hit)
      if (point) length = Math.min(length, Math.max(.26, point.distanceTo(trace.origin) - .23))
    }
    return length
  }

  function easeHeading(x: number, z: number, blend: number) {
    const offset = Math.atan2(-x, -z) - targetYaw
    targetYaw += Math.atan2(Math.sin(offset), Math.cos(offset)) * blend
  }

  return {
    get yaw() { return yaw },
    get pitch() { return visualPitch },
    get mode() { return mode },
    get scenic() { return scenic?.id ?? null },
    setScenic(id: ScenicView | null) {
      scenic = SCENIC_VIEWS.find((entry) => entry.id === id)
      transition = 0
    },
    turn(horizontal: number, vertical: number) {
      targetYaw -= horizontal
      targetPitch = THREE.MathUtils.clamp(targetPitch - vertical, -MAX_PITCH, MAX_PITCH)
    },
    followHeading(x: number, z: number, elapsed: number) {
      easeHeading(x, z, 1 - Math.exp(-elapsed * 3.4))
    },
    zoomBy(amount: number) { zoom = THREE.MathUtils.clamp(zoom + amount, 8, 26) },
    toggleView() {
      mode = CAMERA_MODES[(CAMERA_MODES.indexOf(mode) + 1) % CAMERA_MODES.length]
      transition = 0
      return mode
    },
    reset() {
      targetYaw = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2
      targetPitch = START_PITCH
      zoom = DEFAULT_ZOOM
    },
    update(position: THREE.Vector3, indoors: RoomId | null, elapsed: number, gallery: 'pass' | StoryRoom | null = null, focusGallery = false) {
      const lookEase = started ? 1 - Math.exp(-elapsed * 20) : 1
      let lens = scenic ? (camera.aspect < 1 ? scenic.fov + 13 : scenic.fov) : camera.aspect < .82 ? 58 : 52
      const frameWall = gallery && mode === 'third person' && camera.aspect < .82
      const halfAngle = gallery === 'pass' ? 18 : 33.5
      const galleryLens = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(halfAngle)) / camera.aspect)
      const extraLens = frameWall ? Math.max(0, THREE.MathUtils.radToDeg(galleryLens) - lens) : 0
      wallFraming += (extraLens - wallFraming) * lookEase
      if (scenic?.id === 'portraits') {
        const minHorizontalFov = THREE.MathUtils.degToRad(33)
        lens = Math.max(lens, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(minHorizontalFov / 2) / camera.aspect)))
      } else if (!scenic) lens += wallFraming
      if (lens !== camera.fov) {
        camera.fov = lens
        camera.updateProjectionMatrix()
      }
      if (scenic) {
        desired.fromArray(scenic.position)
        target.fromArray(scenic.target)
        const blend = started ? 1 - Math.exp(-elapsed * 6.5) : 1
        lookMatrix.lookAt(desired, target, camera.up)
        rotation.setFromRotationMatrix(lookMatrix)
        camera.position.lerp(desired, blend)
        camera.quaternion.slerp(rotation, blend)
        started = true
        return
      }
      if (focusGallery && gallery && mode === 'third person') {
        const room = gallery === 'pass' ? null : STORY_WALLS[gallery]
        const x = room ? room.x : FRIENDSHIP_WALL_CENTER.x
        const z = room ? room.z - room.depth / 2 : FRIENDSHIP_WALL_CENTER.z
        const blend = 1 - Math.exp(-elapsed * 5)
        easeHeading(x - position.x, z - position.z, blend)
        targetPitch = THREE.MathUtils.lerp(targetPitch, START_PITCH, blend)
      }
      yaw += (targetYaw - yaw) * lookEase
      pitch += (targetPitch - pitch) * lookEase
      pivot.copy(position)
      const firstPerson = mode === 'first person'
      pivot.y += firstPerson ? 1.97 : 2.12
      const interior = rooms.find(({ id }) => id === indoors)?.interior
      if (interior) interior.clampPoint(pivot, pivot)
      let aim = pitch
      if (firstPerson) {
        desired.copy(pivot)
      } else {
        const aerial = mode === 'aerial'
        const orbit = mode === 'orbit'
        const distance = interior ? zoom * .54 : aerial ? zoom * 3.7 : zoom * (camera.aspect < 1 ? 1.14 : 1)
        const elevation = aerial ? 1.08 : THREE.MathUtils.clamp(-pitch + (orbit ? 0 : interior ? .25 : .11), -.10, 1.35)
        lifted.set(Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation))
        trace.set(pivot, lifted)
        let available = distance
        if (interior) {
          trace.at(distance, desired)
          if (!interior.containsPoint(desired)) {
            // Trace inward so a pivot on the doorway boundary can still swing into the room.
            inward.set(desired, hit.copy(lifted).negate())
            const boundary = inward.intersectBox(interior, hit)
            if (boundary) available = boundary.distanceTo(pivot)
          }
        } else {
          for (const { exterior } of rooms) available = traceDistance(exterior, available)
        }
        available = traceDistance(trees, available)
        for (let step = 1.2; step < available; step += 1.2) {
          trace.at(step, hit)
          if (hit.y < groundHeight(hit.x, hit.z) + .37) { available = Math.max(.38, step - .52); break }
        }
        const riseEase = started ? 1 - Math.exp(-elapsed * 8) : 1
        boomLength = Math.min(available, boomLength + (available - boomLength) * riseEase)
        desired.copy(pivot).addScaledVector(lifted, boomLength)
        desired.y = Math.max(groundHeight(desired.x, desired.z) + .52, desired.y)
        if (aerial) aim = -.86
        if (orbit) aim = -elevation
      }
      transition = Math.min(1, transition + elapsed * 3.8)
      camera.position.lerp(desired, started && transition < 1 ? lookEase : 1)
      if (interior) interior.clampPoint(camera.position, camera.position)
      visualPitch += (aim - visualPitch) * lookEase
      camera.rotation.set(visualPitch, yaw, 0, 'YXZ')
      started = true
    },
  }
}
