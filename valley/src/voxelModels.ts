import * as THREE from 'three'
import type { VoxelMaterials, VoxelSurface } from './voxelMaterials'

const boxGeometry = new THREE.BoxGeometry()

interface Block { position: THREE.Vector3; size: THREE.Vector3; color: THREE.Color; rotation: number | THREE.Quaternion }

export class Blocks {
  private batches = new Map<string, { surface: VoxelSurface; items: Block[] }>()
  private surface: VoxelSurface
  private chunk: number

  private geometry: THREE.BufferGeometry

  constructor(surface: VoxelSurface = 'plain', chunk = 0, geometry: THREE.BufferGeometry = boxGeometry) {
    this.surface = surface
    this.chunk = chunk
    this.geometry = geometry
  }

  add(x: number, y: number, z: number, width: number, height: number, depth: number, color: THREE.ColorRepresentation, rotation: number | THREE.Quaternion = 0, surface = this.surface) {
    const block = { position: new THREE.Vector3(x, y, z), size: new THREE.Vector3(width, height, depth), color: new THREE.Color(color), rotation }
    const key = this.chunk > 0 ? `${surface}:${Math.floor(x / this.chunk)}:${Math.floor(z / this.chunk)}` : surface
    const batch = this.batches.get(key)
    if (batch) batch.items.push(block)
    else this.batches.set(key, { surface, items: [block] })
  }

  beam(start: THREE.Vector3Tuple, end: THREE.Vector3Tuple, width: number, depth: number, color: THREE.ColorRepresentation, surface = this.surface) {
    const axis = new THREE.Vector3(...end).sub(new THREE.Vector3(...start))
    const length = axis.length()
    if (length < .001) return
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.divideScalar(length))
    this.add((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2, width, length, depth, color, rotation, surface)
  }

  build(scene: THREE.Object3D, materials: THREE.Material | VoxelMaterials, shadows = true) {
    const group = new THREE.Group()
    const block = new THREE.Object3D()
    this.batches.forEach(({ surface, items: batch }) => {
      const material = materials instanceof THREE.Material ? materials : materials[surface]
      const mesh = new THREE.InstancedMesh(this.geometry, material, batch.length)
      batch.forEach(({ position, size, color, rotation }, index) => {
        block.position.copy(position)
        block.scale.copy(size)
        if (typeof rotation === 'number') block.rotation.set(0, rotation, 0)
        else block.quaternion.copy(rotation)
        block.updateMatrix()
        mesh.setMatrixAt(index, block.matrix)
        mesh.setColorAt(index, color)
      })
      mesh.castShadow = shadows
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      group.add(mesh)
    })
    scene.add(group)
    return group
  }
}

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function signTexture(text: string, accent: string, name: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = name ? '#221936e8' : '#302132'
  if (name) ctx.fillRect(5, 5, 630, 118)
  else ctx.fillRect(0, 0, 640, 128)
  ctx.lineWidth = 6
  ctx.strokeStyle = accent
  ctx.strokeRect(5, 5, 630, 118)
  ctx.fillStyle = accent
  ctx.fillRect(5, 5, 14, 14)
  ctx.fillRect(621, 109, 14, 14)
  ctx.fillStyle = '#fff4f1'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 61px "Pixelify Sans Variable", monospace'
  ctx.fillText(text, 320, 65, 582)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function makeSignBoard(text: string, accent: string, width: number) {
  const texture = signTexture(text, accent, false)
  texture.anisotropy = 4
  const face = new THREE.MeshBasicMaterial({ map: texture })
  const edge = new THREE.MeshLambertMaterial({ color: '#65434c' })
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, width * .20, .13), [edge, edge, edge, edge, face, face])
  board.name = `sign:${text}`
  return board
}

export function makeNameTag(text: string, accent: string, width: number) {
  const texture = signTexture(text, accent, true)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
  sprite.scale.set(width, width * .20, 1)
  return sprite
}
