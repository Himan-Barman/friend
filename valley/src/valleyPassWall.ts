import * as THREE from 'three'
import { SUBSCRIPTION_PLANS } from './data/plans'
import type { PlanId, SubscriptionPlan } from './types/friendship'
import { FRIENDSHIP_HALL, FRIENDSHIP_WALL_CENTER, HOME, roomElevation, type GroundPoint } from './valleyMap'
import type { VoxelMaterials } from './voxelMaterials'
import { Blocks, makeSignBoard } from './voxelModels'

const FRAME_WIDTH = 2.18
const FRAME_HEIGHT = 2.82
const FRAME_SPACING = 2.58
const THEMES = {
  starter: { background: '#1b233a', light: '#aebcfa', crest: ['..#..', '..#..', '#####', '..#..', '..#..'] },
  'bestie-pro': { background: '#371e30', light: '#ffadc3', crest: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'] },
  'soulmate-vip': { background: '#12352e', light: '#a5ead6', crest: ['..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'] },
} satisfies Record<PlanId, { background: string; light: string; crest: string[] }>

export function atFriendshipWall({ x, z }: GroundPoint) {
  return Math.abs(x - FRIENDSHIP_WALL_CENTER.x) <= 4.35 && z > FRIENDSHIP_WALL_CENTER.z && z <= FRIENDSHIP_HALL.z + 1.45
}

function planTexture(plan: SubscriptionPlan, shortcut: number) {
  const { background, light, crest } = THEMES[plan.id]
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 640
  const ctx = canvas.getContext('2d')!
  const paper = ctx.createLinearGradient(0, 0, 512, 640)
  paper.addColorStop(0, background)
  paper.addColorStop(1, '#140f19')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 512, 640)

  ctx.fillStyle = '#fff1d512'
  for (let y = 24; y < 640; y += 24) {
    for (let x = 18 + (y % 48) / 2; x < 512; x += 32) ctx.fillRect(x, y, 3, 3)
  }
  ctx.strokeStyle = '#eac7967a'
  ctx.lineWidth = 3
  ctx.strokeRect(15, 16, 482, 608)
  ctx.strokeStyle = '#eac79636'
  ctx.lineWidth = 2
  ctx.strokeRect(27, 28, 458, 584)
  ctx.fillStyle = '#dbb582'
  for (const x of [17, 481]) for (const y of [18, 606]) ctx.fillRect(x, y, 13, 13)

  ctx.fillStyle = '#10101970'
  ctx.fillRect(169, 63, 174, 163)
  ctx.strokeStyle = '#b98b62'
  ctx.strokeRect(169, 63, 174, 163)
  const pixel = 17
  const startX = 256 - crest[0].length * pixel / 2
  const startY = 145 - crest.length * pixel / 2
  crest.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell !== '#') return
    ctx.fillStyle = plan.accentColor
    ctx.fillRect(startX + x * pixel + 3, startY + y * pixel + 5, pixel, pixel)
    ctx.fillStyle = light
    ctx.fillRect(startX + x * pixel, startY + y * pixel, pixel, pixel)
  }))

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff1da'
  ctx.font = '700 58px "Pixelify Sans Variable", monospace'
  ctx.fillText(plan.name.toUpperCase(), 256, 294, 420)
  ctx.fillStyle = '#d8ae7f'
  ctx.fillRect(87, 343, 338, 2)
  ctx.fillRect(251, 339, 10, 10)
  ctx.fillStyle = light
  ctx.font = '700 46px "Pixelify Sans Variable", monospace'
  ctx.fillText(plan.priceLabel, 256, 408, 398)

  ctx.fillStyle = background
  ctx.fillRect(65, 493, 382, 77)
  ctx.strokeStyle = light
  ctx.strokeRect(65, 493, 382, 77)
  ctx.fillStyle = light
  ctx.fillRect(82, 510, 43, 43)
  ctx.fillStyle = background
  ctx.font = '700 32px "Pixelify Sans Variable", monospace'
  ctx.fillText(String(shortcut), 103.5, 532)
  ctx.fillStyle = '#fff1da'
  ctx.fillText('CHOOSE PLAN', 277, 532)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function buildPassWall(scene: THREE.Scene, materials: VoxelMaterials) {
  const group = new THREE.Group()
  group.name = 'Friendship Hall plan wall'
  group.position.set(FRIENDSHIP_WALL_CENTER.x, roomElevation(HOME), FRIENDSHIP_WALL_CENTER.z + .26)
  const molding = new Blocks('wood')
  const inlay = new Blocks()
  const metal = new THREE.MeshStandardMaterial({ roughness: .38, metalness: .32, emissive: '#63452c', emissiveIntensity: .22 })
  const cardShape = new THREE.PlaneGeometry(FRAME_WIDTH - .36, FRAME_HEIGHT - .36)
  const frameShape = new THREE.BoxGeometry(FRAME_WIDTH, FRAME_HEIGHT, .20)

  const frames = SUBSCRIPTION_PLANS.map((plan, index) => {
    const x = (index - (SUBSCRIPTION_PLANS.length - 1) / 2) * FRAME_SPACING
    const frame = new THREE.Mesh(frameShape, materials.wood)
    frame.name = `friendship-plan:${plan.id}`
    frame.position.set(x, 2.70, .11)
    group.add(frame)
    molding.add(x, 2.70, .117, FRAME_WIDTH + .065, FRAME_HEIGHT + .065, .16, '#54312d')
    inlay.add(x, 2.70, .202, FRAME_WIDTH - .08, FRAME_HEIGHT - .08, .08, '#d4a974')
    molding.add(x, 2.70, .250, FRAME_WIDTH - .20, FRAME_HEIGHT - .20, .066, '#743f34')
    inlay.add(x, 2.70, .282, FRAME_WIDTH - .27, FRAME_HEIGHT - .27, .048, '#daba88')
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const cornerX = x + side * (FRAME_WIDTH / 2 - .10)
      const cornerY = 2.70 + end * (FRAME_HEIGHT / 2 - .10)
      inlay.add(cornerX, cornerY, .274, .19, .19, .16, '#a87550')
      inlay.add(cornerX, cornerY, .364, .076, .076, .048, '#fce0ad')
    }
    const face = new THREE.Mesh(cardShape, new THREE.MeshBasicMaterial({ map: planTexture(plan, index + 1), toneMapped: false }))
    face.position.set(x, 2.70, .312)
    group.add(face)
    return { plan: plan.id, frame }
  })

  const sign = makeSignBoard('FRIENDSHIP HALL', '#dcb37b', 4.26)
  sign.position.set(0, 4.8, .16)
  group.add(sign)
  molding.build(group, materials, false)
  inlay.build(group, metal, false)
  scene.add(group)
  return frames
}
