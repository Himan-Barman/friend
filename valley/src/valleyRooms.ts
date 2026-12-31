import * as THREE from 'three'
import { roomCeilingHeight, roomElevation, ROOM_ENTRY_BUFFER, type RoomSite } from './valleyMap'
import { addMansion, gableWall, tiledGable } from './valleyMansion'
import { buildMemoryInterior } from './valleyMemory'
import { createPromisePavilion } from './valleyPavilion'
import type { VoxelMaterials } from './voxelMaterials'
import type { Obstacle } from './valleyEstate'
import { Blocks, makeSignBoard } from './voxelModels'

export function createRoom(scene: THREE.Scene, room: RoomSite, materials: VoxelMaterials, obstacles: Obstacle[], lantern: (x: number, z: number, height?: number) => void) {
  const { x, z, width, depth, wall, roof, id } = room
  if (id === 'garden') return createPromisePavilion(scene, room, materials, obstacles)
  const base = roomElevation(room)
  const solid = new Blocks('wood')
  const glow = new Blocks()
  const litFront = new Blocks()
  const fx = width / 2
  const fz = depth / 2
  const frontZ = z + fz
  const height = id === 'home' ? 6.70 : 4.45
  const front = new Blocks('plaster')
  const covering = new Blocks('roof')
  const gables = new THREE.Group()
  const trim = '#735044'
  const glass = new THREE.Color(room.glow).multiplyScalar(.65)
  const stone = new THREE.Color(wall).multiplyScalar(.72)
  const doors = new THREE.Group()
  doors.position.set(x, base, frontZ)
  scene.add(doors)
  const leaves = [-1, 1].map((side) => {
    const hinge = new THREE.Group()
    hinge.position.x = side * 1.44
    doors.add(hinge)
    const door = new Blocks('wood')
    door.add(-side * .70, 1.40, .02, 1.4, 2.63, .14, id === 'home' ? '#765342' : '#835846')
    door.add(-side * .70, 1.98, .10, .91, .83, .10, room.glow, 0, 'crystal')
    door.add(-side * 1.13, 1.18, .17, .16, .13, .12, '#d9aa75')
    door.build(hinge, materials)
    return hinge
  })

  if (id !== 'memory') {
    solid.add(x, .015, z, width + .65, .12, depth + .65, stone, 0, 'stone')
    solid.add(x, .095, z, width - .72, .08, depth - .70, '#b18880')
    for (let i = -Math.floor(fx); i <= fx; i += 1) {
      solid.add(x + i, .143, z, .96, .036, depth - .90, i % 2 === 0 ? '#c5a199' : '#d0a89b')
    }
    solid.add(x, .18, z + .48, 3.3, .05, depth - 1.0, new THREE.Color(roof).multiplyScalar(1.29))
  }
  for (const side of [-1, 1]) {
    const sx = x + side * fx
    const baseHeight = height
    solid.add(sx, baseHeight / 2, z, .45, baseHeight, depth, wall, 0, 'plaster')
    for (const back of [-1, 1]) {
      solid.add(sx, height / 2, z + back * fz, .67, height, .65, trim)
    }
    for (const bz of [-.26, .21]) {
      solid.add(sx + side * .25, height * .56, z + depth * bz, .08, 1.8, 1.52, trim)
      glow.add(sx + side * .31, height * .56, z + depth * bz, .07, 1.52, 1.26, glass)
      solid.add(sx + side * .36, height * .56, z + depth * bz, .07, 1.52, .10, trim)
      solid.add(sx + side * .36, height * .56, z + depth * bz, .07, .1, 1.25, trim)
    }
    const frontWing = fx - ROOM_ENTRY_BUFFER
    const wingX = x + side * (ROOM_ENTRY_BUFFER + frontWing / 2)
    front.add(wingX, baseHeight / 2, frontZ, frontWing, baseHeight, .42, wall)
    if (id !== 'home') {
      front.add(wingX, height * .54, frontZ + .25, Math.min(frontWing - .52, 2.28), 1.76, .13, '#e4b98f')
      litFront.add(wingX, height * .54, frontZ + .34, Math.min(frontWing - .63, 1.95), 1.46, .09, '#ffcb86')
      front.add(wingX, height * .54, frontZ + .40, .105, 1.46, .075, trim, 0, 'wood')
      front.add(wingX, height * .54, frontZ + .40, Math.min(frontWing - .63, 1.95), .105, .075, trim, 0, 'wood')
    }
    front.add(x + side * ROOM_ENTRY_BUFFER, height * .37, frontZ, .42, height * .74, .58, trim, 0, 'wood')
    obstacles.push({ x: sx, z, width: .52, depth }, { x: wingX, z: frontZ, width: frontWing, depth: .51 })
    lantern(x + side * (ROOM_ENTRY_BUFFER + .42), frontZ + 1.02, 1.38)
    solid.add(x + side * (fx - .85), .32, frontZ + 1.08, .97, .66, .76, stone)
    solid.add(x + side * (fx - .85), .69, frontZ + 1.08, .7, .3, .58, '#719578')
  }

  solid.add(x, height / 2, z - fz, width, height, .49, wall, 0, 'plaster')
  obstacles.push({ x, z: z - fz, width, depth: .54 })
  const ceiling = roomCeilingHeight(room)
  covering.add(x, ceiling + .075, z, width, .15, depth, id === 'memory' ? '#b78c79' : wall, 0, 'plaster')
  const doorwayTop = id === 'home' ? 3.45 : 2.73
  front.add(x, (height + doorwayTop) / 2, frontZ, ROOM_ENTRY_BUFFER * 2, height - doorwayTop, .42, wall)
  if (id === 'home') {
    addMansion(scene, room, front, covering, solid, litFront, glow, materials, obstacles, gables)
  } else {
    front.add(x, height * .86, frontZ + .02, width - .4, .63, .47, wall)
    const rise = id === 'terms' ? 2.66 : 2.31
    tiledGable(covering, x, height - .13, z, width + .89, depth + 1.26, rise, 'x', 4327 + width * 31)
    for (const end of [z - fz, frontZ]) gables.add(gableWall(materials.plaster, x, end, height - .08, width, rise - .05, 'x', wall))
    for (const side of [-1, 1]) front.add(x + side * (width / 2 - .2), 2.03, frontZ + .27, .19, 4.35, .26, trim, 0, 'wood')
    if (id !== 'memory') {
      covering.add(x - 2.5, height + 1.46, z - 2.0, 1.1, 3.3, 1.19, '#9d7b77', 0, 'plaster')
      covering.add(x - 2.5, height + 3.14, z - 2.0, 1.33, .25, 1.40, '#715a5c', 0, 'stone')
    }
  }

  const altarZ = z - fz + 1.74
  if (id !== 'memory') {
    obstacles.push({ x, z: altarZ, width: 3.60, depth: 1.50 })
    solid.add(x, .38, altarZ, 3.45, .72, 1.47, trim)
    solid.add(x, .82, altarZ, 3.79, .23, 1.65, stone)
    for (const side of [-1, 1]) {
      solid.add(x + side * (fx - 1.14), .42, z - 1.11, .56, .81, 3.35, trim)
      solid.add(x + side * (fx - 1.14), .90, z - 1.11, .66, .17, 3.44, stone)
    }
  }
  if (id === 'letter' || id === 'terms') {
    const titleColor = id === 'terms' ? '#f4dbad' : '#fff1df'
    solid.add(x, 1.02, altarZ, 1.03, .12, .73, titleColor, -.10, 'plain')
    solid.add(x, 1.095, altarZ, .14, .05, .73, '#ab5672', -.10, 'plain')
  }
  if (id === 'letter' || id === 'home') {
    const hearth = x - (id === 'letter' ? 4.15 : 2.65)
    solid.add(hearth, .81, z - fz + .76, 1.83, 1.58, .81, '#9a777b')
    solid.add(hearth, .56, z - fz + 1.18, 1.14, .79, .08, '#56394a')
    solid.add(hearth, 1.65, z - fz + .85, 2.03, .21, 1.01, '#bb978f')
    glow.add(hearth, .51, z - fz + 1.24, .55, .19, .083, '#f9a06e')
    solid.add(x + .91, 1.02, altarZ + .1, .69, .06, .47, '#edd2bc', .17)
    solid.add(x + .91, 1.06, altarZ + .1, .11, .03, .105, '#ae5068', .17)
  }

  if (id === 'terms') {
    const books = ['#b6768b', '#98a38c', '#d6aa87', '#9b82ae']
    for (const side of [-1, 1]) {
      const shelf = x + side * (fx - .49)
      const center = z - 1.6
      const face = shelf - side * .39
      solid.add(shelf, 1.42, center, .63, 2.8, 2.2, '#7e5b5c')
      obstacles.push({ x: face, z: center, width: .72, depth: 2.2 })
      for (const level of [.64, 1.36, 2.08]) {
        solid.add(face, level, center, .72, .106, 2.10, '#b78975')
        for (let book = 0; book < 7; book += 1) {
          const h = .26 + (book % 4) * .088
          solid.add(face, level + h / 2, center - .85 + book * .27, .34, h, .20, books[(book + side + 1) % books.length])
        }
      }
    }
  }

  const memory = id === 'memory' ? buildMemoryInterior(scene, room, base, materials, obstacles, covering) : null
  let lighting = memory?.lighting
  if (!lighting) {
    const lightX = x + (id === 'home' ? 5.1 : id === 'terms' ? 4.7 : id === 'letter' ? 4.2 : 0)
    const lightZ = id === 'home' ? z - 2.25 : z + .18
    const lightY = id === 'home' ? 4.05 : 3.30
    const chainHeight = ceiling - lightY - .18
    solid.add(lightX, lightY + .18 + chainHeight / 2, lightZ, .075, chainHeight, .075, '#634337', 0, 'plain')
    solid.add(lightX, lightY + .18, lightZ, .58, .12, .58, trim)
    glow.add(lightX, lightY, lightZ, .38, .27, .38, '#ffc584')
    lighting = new THREE.PointLight('#ffcf9c', id === 'home' ? 17.5 : 10.5, id === 'home' ? 11 : 8, 2)
    lighting.position.set(lightX, base + lightY - .18, lightZ)
    lighting.visible = false
    scene.add(lighting)
  }
  lighting.shadow.mapSize.setScalar(256)
  lighting.shadow.camera.near = .16
  lighting.shadow.bias = -.001
  lighting.shadow.normalBias = .025

  solid.build(scene, materials).position.y = base
  const light = new THREE.MeshBasicMaterial({ toneMapped: false })
  glow.build(scene, light, false).position.y = base
  const roofGroup = covering.build(scene, materials)
  roofGroup.position.y = base
  roofGroup.add(gables)
  if (memory) roofGroup.attach(memory.chandelier)
  const frontGroup = front.build(scene, materials)
  frontGroup.position.y = base
  litFront.build(frontGroup, light, false)
  const sign = makeSignBoard(room.title, room.glow, id === 'home' ? 5.53 : 4.55)
  sign.position.set(x, id === 'home' ? 3.26 : height * .86, frontZ + (id === 'home' ? 4.23 : .322))
  frontGroup.add(sign)
  return { room, roof: roofGroup, front: frontGroup, leaves, lighting }
}
