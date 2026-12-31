import * as THREE from 'three'
import { CONSERVATORY, MANSION_STAIR, mansionStairHeight, roomElevation, type RoomSite } from './valleyMap'
import type { Obstacle } from './valleyEstate'
import type { VoxelMaterials } from './voxelMaterials'
import { Blocks, randomSource } from './voxelModels'

const WALNUT = '#694537'
const WARM_ROOF = ['#a25561', '#994854', '#b0696c', '#ad6066', '#87505e', '#b36b6e']
const GARDEN = ['#608849', '#74964e', '#ae7171', '#e793a3', '#f5b0ae']

function windowFrame(frame: Blocks, light: Blocks, x: number, y: number, z: number, w: number, h: number) {
  frame.add(x, y, z, w + .33, h + .37, .19, WALNUT, 0, 'wood')
  light.add(x, y, z + .11, w, h, .12, '#f7bd71')
  light.add(x, y + h * .18, z + .18, w * .63, h * .45, .02, '#ffe3a5')
  frame.add(x, y, z + .20, .095, h, .09, WALNUT, 0, 'wood')
  for (const dy of [-.22, .25]) frame.add(x, y + h * dy, z + .20, w, .086, .085, '#875d46', 0, 'wood')
  frame.add(x, y - h / 2 - .18, z + .20, w + .50, .17, .49, '#ceac91', 0, 'stone')
  for (const side of [-1, 1]) frame.add(x + side * (w / 2 + .25), y - .01, z + .03, .24, h * .91, .15, '#84554c', 0, 'wood')
}

export function tiledGable(roof: Blocks, cx: number, eave: number, cz: number, span: number, length: number, rise: number, axis: 'x' | 'z', seed: number) {
  const random = randomSource(seed)
  const half = span / 2
  const pitch = Math.atan2(rise, half)
  const rows = Math.ceil(half / .56)
  const columns = Math.ceil(length / .85)
  const tileWidth = length / columns
  const rowDepth = half / rows / Math.cos(pitch) * 1.11
  const slopeDepth = half / Math.cos(pitch) + .08
  const direction = new THREE.Vector3(axis === 'x' ? 0 : 1, 0, axis === 'x' ? 1 : 0)
  for (const side of [-1, 1]) {
    const rotation = new THREE.Quaternion().setFromAxisAngle(direction, pitch * side * (axis === 'x' ? -1 : 1))
    const under = half / 2 * side
    roof.add(cx + (axis === 'x' ? under : 0), eave + rise / 2 - .18, cz + (axis === 'z' ? under : 0), axis === 'x' ? slopeDepth : length, .40, axis === 'z' ? slopeDepth : length, '#814754', rotation)
    for (let row = 0; row < rows; row += 1) {
      const out = half * (row + .48) / rows
      const stagger = row % 2 / 2
      for (let col = 0; col < columns + row % 2; col += 1) {
        const start = Math.max(0, (col - stagger) * tileWidth)
        const end = Math.min(length, (col + 1 - stagger) * tileWidth)
        const along = (start + end - length) / 2
        const width = end - start
        roof.add(cx + (axis === 'x' ? out * side : along), eave + rise * (1 - out / half) + .05, cz + (axis === 'z' ? out * side : along), axis === 'x' ? rowDepth : width, .17 + (row % 3) * .024, axis === 'z' ? rowDepth : width, WARM_ROOF[Math.floor(random() * WARM_ROOF.length)], rotation)
      }
    }
    const edge = half * side
    roof.add(cx + (axis === 'x' ? edge : 0), eave - .10, cz + (axis === 'z' ? edge : 0), axis === 'x' ? .20 : length + .35, .24, axis === 'z' ? .20 : length + .35, WALNUT, 0, 'wood')
    for (const end of [-length / 2, length / 2]) {
      const a: THREE.Vector3Tuple = axis === 'x' ? [cx + edge, eave - .06, cz + end] : [cx + end, eave - .06, cz + edge]
      const b: THREE.Vector3Tuple = axis === 'x' ? [cx, eave + rise - .06, cz + end] : [cx + end, eave + rise - .06, cz]
      roof.beam(a, b, .32, .25, WALNUT, 'wood')
    }
  }
  roof.add(cx, eave + rise + .15, cz, axis === 'x' ? .29 : length + .28, .24, axis === 'x' ? length + .28 : .29, '#814d58')
}

export function gableWall(plaster: THREE.MeshStandardMaterial, x: number, z: number, eave: number, span: number, rise: number, axis: 'x' | 'z', color: string) {
  const profile = new THREE.Shape().moveTo(-span / 2, 0).lineTo(span / 2, 0).lineTo(0, rise).closePath()
  const geometry = new THREE.ExtrudeGeometry(profile, { depth: .38, bevelEnabled: false })
  geometry.translate(0, 0, -.19)
  const material = plaster.clone()
  material.color.set(color)
  material.onBeforeCompile = plaster.onBeforeCompile
  material.customProgramCacheKey = plaster.customProgramCacheKey
  const wall = new THREE.Mesh(geometry, material)
  wall.position.set(x, eave, z)
  wall.rotation.y = axis === 'z' ? Math.PI / 2 : 0
  wall.castShadow = wall.receiveShadow = true
  return wall
}

export function addMansion(scene: THREE.Scene, room: RoomSite, front: Blocks, roof: Blocks, solid: Blocks, litFront: Blocks, glow: Blocks, materials: VoxelMaterials, obstacles: Obstacle[], gables: THREE.Group) {
  const { x, z, width, depth } = room
  const frontZ = z + depth / 2
  const y = roomElevation(room)
  const roofLevel = 6.83
  tiledGable(roof, x + .2, roofLevel, z - .35, depth + 1.85, width + 1.6, 3.6, 'z', 4332)
  for (const side of [-1, 1]) {
    gables.add(gableWall(materials.plaster, x + side * width / 2, z - .35, 6.60, depth + .70, 3.83, 'z', room.wall))
  }
  tiledGable(roof, x - 3.3, 6.62, frontZ - 2.75, 10.4, 8.8, 4.65, 'x', 211)
  tiledGable(roof, x + 7.2, 6.74, frontZ - 1.23, 7.8, 8, 3.29, 'x', 2134)
  tiledGable(roof, x - .12, 3.40, frontZ + 2.09, 6.35, 4.6, 1.70, 'x', 73)

  for (const [offset, span, height, face] of [[-3.3, 9.3, 4.15, frontZ + 1.55], [7.2, 7.0, 2.85, frontZ + 2.62]] as const) {
    gables.add(gableWall(materials.plaster, x + offset, face, 6.65, span, height, 'x', '#edcba7'))
    windowFrame(front, litFront, x + offset, 7.62, face + .13, 1.46, 1.37)
    front.add(x + offset, 9.02, face + .14, .15, height * .64, .16, WALNUT, 0, 'wood')
    front.beam([x + offset - span * .36, 6.95, face + .13], [x + offset, 8.67, face + .13], .13, .18, WALNUT, 'wood')
    front.beam([x + offset + span * .36, 6.95, face + .13], [x + offset, 8.67, face + .13], .13, .18, WALNUT, 'wood')
  }

  for (const [offset, floor, w, h] of [[-10.15, 2.14, 1.6, 2.28], [-6.36, 2.07, 1.89, 2.17], [-3.39, 2.09, 1.60, 2.17], [3.73, 2.09, 1.63, 2.17], [7.22, 2.07, 1.86, 2.17], [10.54, 2.14, 1.58, 2.28], [-8.9, 5.14, 1.73, 1.58], [-4.7, 5.13, 1.77, 1.58], [3.9, 5.13, 1.70, 1.63], [7.15, 5.17, 1.67, 1.66], [10.1, 5.13, 1.59, 1.59]] as const) {
    windowFrame(front, litFront, x + offset, floor, frontZ + .37, w, h)
  }
  for (const line of [-12.28, -8.26, -5.08, -2.50, 2.43, 5.13, 8.72, 12.30]) {
    front.add(x + line, 3.57, frontZ + .27, .20, 6.80, .29, WALNUT, 0, 'wood')
  }
  for (const level of [.40, 3.43, 3.83, 6.37]) front.add(x, level, frontZ + .265, width + .10, .22, .29, WALNUT, 0, 'wood')
  for (const side of [-1, 1]) {
    const bx = x + side * 7.65
    front.add(bx, 4.05, frontZ + 1.30, 6.89, .26, 2.57, '#bc9a7f', 0, 'stone')
    for (let o = -6; o <= 6; o += 1) {
      const px = bx + o * .49
      front.add(px, 4.56, frontZ + 2.43, .085, .92, .10, '#815a49', 0, 'wood')
      front.add(px, 4.03, frontZ + 2.28, .49, .25, .46, '#996c56', 0, 'wood')
      front.add(px, 4.30 + (o % 3) * .055, frontZ + 2.27, .45, .26, .43, GARDEN[(o + 15) % GARDEN.length], .11, 'leaves')
    }
    front.add(bx, 5.01, frontZ + 2.40, 6.59, .13, .17, WALNUT, 0, 'wood')
    front.add(x + side * 2.62, 1.69, frontZ + 3.89, .53, 3.40, .55, '#6b493a', 0, 'wood')
    front.add(x + side * 2.62, .28, frontZ + 3.89, .77, .56, .78, '#bda18b', 0, 'stone')
    for (let i = 0; i < 22; i += 1) {
      const px = x + side * (11.58 + Math.sin(i * .67) * .47)
      const h = .42 + i * .195
      front.add(px, h, frontZ + .67 + Math.sin(i) * .08, .24 + i % 3 * .087, .23, .26, GARDEN[i % GARDEN.length], i * .51, 'leaves')
    }
  }

  // The voussoirs and amber fanlight give the paired doors a distinct arched silhouette.
  for (let i = 0; i <= 14; i += 1) {
    const a = i * Math.PI / 14
    front.add(x + Math.sin(a - Math.PI / 2) * 1.68, 2.17 + Math.sin(a) * 1.53, frontZ + .48, .31, .27, .30, i % 2 ? '#cdad94' : '#e1bf9f', 0, 'stone')
  }
  for (let row = 0; row < 5; row += 1) {
    const dy = 2.77 + row * .136
    litFront.add(x, dy, frontZ + .44, 2.60 - row * .43, .125, .10, '#f8cb82')
  }
  front.add(x, 3.05, frontZ + .53, .12, .75, .075, WALNUT, 0, 'wood')

  for (let step = 0; step < 6; step += 1) {
    const depthStep = MANSION_STAIR.depth / 6
    const pos = frontZ + (step + .5) * depthStep
    const top = mansionStairHeight(pos)
    stoneStep(solid, x, pos, top - y, MANSION_STAIR.width + .28, depthStep)
  }
  roof.add(x - .66, 9.56, z - 4.6, 1.36, 5.9, 1.41, '#a3857d', 0, 'plaster')
  for (const h of [11.47, 12.50, 12.73]) roof.add(x - .66, h, z - 4.6, 1.75, .23, 1.77, '#c7a997', 0, 'stone')

  // Reception desk and a bottle-green runner inside the main house.
  solid.add(x + 7.6, .53, z - 6.0, 3.25, .78, 1.22, WALNUT)
  solid.add(x + 7.6, .96, z - 6.0, 3.64, .13, 1.39, '#b58566')
  solid.add(x + 7.6, .19, z - 2.60, 2.46, .065, 5.2, '#6e8170', 0, 'plain')
  solid.add(x - 6.5, .48, z + .56, 3.35, .45, 1.03, '#b98791')
  solid.add(x - 6.5, .87, z + .17, 3.5, .68, .24, '#d39ba0')
  solid.add(x - 6.5, .42, z + 2.50, 2.13, .62, .89, WALNUT)
  solid.add(x - 6.5, .75, z + 2.50, 2.45, .14, 1.14, '#be8d6f')
  obstacles.push({ x: x - 6.5, z: z + 2.50, width: 2.13, depth: .89 })
  glow.add(x + 7.62, 1.28, z - 6.02, .50, .35, .42, '#e3b779', .18)
  obstacles.push({ x: x + 7.6, z: z - 6.0, width: 3.25, depth: 1.22 })

  addConservatory(scene, room, materials, obstacles)
}

function stoneStep(solid: Blocks, x: number, z: number, top: number, width: number, depth: number) {
  solid.add(x, top - .105, z, width, .20, depth + .018, '#bca093', 0, 'stone')
  solid.add(x, top - .017, z + depth / 2 - .05, width + .08, .044, .12, '#debd9f', 0, 'stone')
}

function addConservatory(scene: THREE.Scene, room: RoomSite, materials: VoxelMaterials, obstacles: Obstacle[]) {
  const { x, z, width, depth } = CONSERVATORY
  const y = roomElevation(room)
  const eave = 3.48
  const ridge = 5.65
  const ribs = new Blocks('wood')
  const glazing = new THREE.MeshPhysicalMaterial({ color: '#a3c6b0', metalness: .08, roughness: .32, opacity: .30, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  const glass = new Blocks()
  ribs.add(x, y + .07, z, width, .18, depth, '#b8a098', 0, 'stone')
  for (const side of [-1, 1]) {
    const edge = x + side * width / 2
    ribs.add(edge, y + .32, z, .34, .65, depth, '#b9a092', 0, 'stone')
    obstacles.push({ x: edge, z, width: .45, depth })
    glass.add(edge, y + (.64 + eave) / 2, z, .045, eave - .64, depth, '#a8c8b9')
    for (let i = 0; i <= 7; i += 1) ribs.add(edge, y + 1.83, z + depth * (i / 7 - .5), .13, 3.40, .13, '#68534b')
    for (let i = 0; i <= 7; i += 1) {
      const pz = z + depth * (i / 7 - .5)
      ribs.beam([edge, y + eave, pz], [x, y + ridge, pz], .10, .11, '#6c554d')
    }
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -side * Math.atan2(ridge - eave, width / 2))
    glass.add(x + side * width / 4, y + (eave + ridge) / 2, z, Math.hypot(ridge - eave, width / 2), .046, depth, '#a0bda8', rotation)
    ribs.add(edge, y + 3.42, z, .12, .13, depth, WALNUT)
    for (let i = 0; i < 4; i += 1) {
      const pz = z - 3.8 + i * 1.71
      ribs.add(x + side * 2.84, y + .31, pz, .82, .61, .72, '#b08874', 0, 'plaster')
      for (let p = 0; p < 5; p += 1) ribs.add(x + side * 2.84 + .28 * Math.cos(p * 2.4), y + .77 + p % 3 * .12, pz + .23 * Math.sin(p * 2.4), .35, .29, .34, GARDEN[(p + i) % 5], .22, 'leaves')
    }
    const wingW = width / 2 - 1.25
    const wingX = x + side * (1.25 + wingW / 2)
    ribs.add(wingX, y + .33, z + depth / 2, wingW, .65, .26, '#b9a092', 0, 'stone')
    glass.add(wingX, y + 1.95, z + depth / 2, wingW, 2.58, .045, '#d3c3a6')
  }
  ribs.add(x, y + ridge, z, .17, .17, depth + .22, '#704f40')
  ribs.add(x, y + .49, z - depth / 2, width, .96, .27, '#b29985', 0, 'stone')
  obstacles.push({ x, z: z - depth / 2, width, depth: .35 })
  glass.add(x, y + 1.98, z - depth / 2, width, 2.54, .05, '#afcab6')
  const glazingGroup = glass.build(scene, glazing, false)
  glazingGroup.name = 'Conservatory glazing'
  const end = new THREE.Shape()
    .moveTo(-width / 2, 3.20).lineTo(width / 2, 3.20)
    .lineTo(width / 2, eave).lineTo(0, ridge).lineTo(-width / 2, eave).closePath()
  const endGeometry = new THREE.ShapeGeometry(end)
  for (const face of [z - depth / 2, z + depth / 2]) {
    const panel = new THREE.Mesh(endGeometry, glazing)
    panel.position.set(x, y, face)
    glazingGroup.add(panel)
    ribs.add(x, y + 3.25, face, width, .12, .16, WALNUT)
  }
  ribs.build(scene, materials)
}
