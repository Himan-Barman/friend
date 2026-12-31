import * as THREE from 'three'
import { LETTER_PAGES, TERMS_AND_CONDITIONS } from './data/letter'
import { roomElevation, STORY_WALLS, type StoryRoom } from './valleyMap'
import type { VoxelMaterials } from './voxelMaterials'
import { Blocks, makeSignBoard } from './voxelModels'

const COLORS = ['#774150', '#57506e', '#3f6358', '#7a4b39', '#6c435e']

function drawPaper(ink: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 480
  const ctx = canvas.getContext('2d')!
  const paper = ctx.createLinearGradient(0, 0, 768, 480)
  paper.addColorStop(0, '#fff2dd')
  paper.addColorStop(.56, '#f4e1c9')
  paper.addColorStop(1, '#e4bda6')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 768, 480)
  ctx.fillStyle = '#82493613'
  for (let y = 10; y < 480; y += 15) {
    for (let x = 12 + y % 28; x < 768; x += 27) ctx.fillRect(x, y, 3, 3)
  }
  ctx.strokeStyle = '#a97653'
  ctx.lineWidth = 3
  ctx.strokeRect(16, 16, 736, 448)
  ctx.strokeStyle = '#ad846d'
  ctx.lineWidth = 1.5
  ctx.strokeRect(26, 26, 716, 428)
  for (const x of [24, 744]) for (const y of [24, 456]) {
    ctx.fillStyle = ink
    ctx.fillRect(x - 6, y - 6, 12, 12)
  }

  return { canvas, ctx }
}

function ruleTexture(rule: (typeof TERMS_AND_CONDITIONS)[number], ink: string) {
  const { canvas, ctx } = drawPaper(ink)
  ctx.fillStyle = ink
  ctx.fillRect(250, 51, 268, 80)
  ctx.strokeStyle = '#ebbd95'
  ctx.strokeRect(258, 59, 252, 64)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff1d7'
  ctx.font = '700 56px "Pixelify Sans Variable", monospace'
  ctx.fillText(`RULE ${rule.number}`, 384, 92)

  ctx.font = '600 52px Georgia, "Segoe UI Emoji", serif'
  ctx.fillStyle = '#39262a'
  const lines = wrapWords(ctx, rule.text, 620)
  lines.forEach((text, index) => ctx.fillText(text, 384, 281 + (index - (lines.length - 1) / 2) * 66))

  ctx.fillStyle = ink
  ctx.fillRect(328, 412, 112, 2)
  ctx.fillRect(378, 407, 12, 12)
  return paperTexture(canvas)
}

function wrapWords(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const combined = line ? `${line} ${word}` : word
    if (line && ctx.measureText(combined).width > width) {
      lines.push(line)
      line = word
    } else line = combined
  }
  lines.push(line)
  return lines
}

function letterTexture(page: (typeof LETTER_PAGES)[number], index: number, ink: string, names: { friendName: string; senderName: string }) {
  const { canvas, ctx } = drawPaper(ink)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 29px "Pixelify Sans Variable", monospace'
  ctx.fillStyle = ink
  ctx.fillText(`LETTER ${index + 1} / ${LETTER_PAGES.length}`, 384, 54)
  ctx.font = 'italic 600 51px Georgia, serif'
  ctx.fillText(page.title, 384, 105, 660)
  ctx.fillRect(293, 137, 182, 2)

  const paragraphs = [...page.paragraphs]
  if (index === 0) paragraphs.unshift(`Dear ${names.friendName},`)
  if (index === LETTER_PAGES.length - 1) paragraphs.push(`Always, ${names.senderName}`)
  let size = 31
  let block: string[] = []
  for (; size >= 16; size -= 1) {
    ctx.font = `500 ${size}px Georgia, "Segoe UI Emoji", serif`
    block = paragraphs.flatMap((paragraph, section) => [
      ...(section > 0 ? [''] : []),
      ...wrapWords(ctx, paragraph, 638),
    ])
    const height = block.reduce((sum, line) => sum + size * (line ? 1.25 : .32), 0)
    if (height < 273) break
  }

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#39262a'
  let y = 153
  for (const line of block) {
    if (line) ctx.fillText(line, 65, y, 638)
    y += size * (line ? 1.25 : .32)
  }

  const seal = ['.##.##.', '#######', '.#####.', '..###..', '...#...']
  ctx.fillStyle = ink
  for (const [row, pixels] of seal.entries()) {
    for (const [column, pixel] of [...pixels].entries()) {
      if (pixel === '#') ctx.fillRect(370 + column * 4, 429 + row * 4, 4, 4)
    }
  }
  return paperTexture(canvas)
}

function paperTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function buildStoryWall(scene: THREE.Scene, materials: VoxelMaterials, story: StoryRoom, names: { friendName: string; senderName: string }) {
  const room = STORY_WALLS[story]
  const letter = story === 'letter'
  const width = letter ? 2.55 : 2.20
  const height = letter ? 1.48 : 1.40
  const spacing = letter ? 3.14 : 2.42
  const wall = new THREE.Group()
  wall.name = letter ? 'Letter Cottage wall' : 'Rulebook wall'
  wall.position.set(room.x, roomElevation(room), room.z - room.depth / 2 + .25)
  const molding = new Blocks('wood')
  const brass = new Blocks()
  const gilt = new THREE.MeshStandardMaterial({ roughness: .46, metalness: .27, emissive: '#624035', emissiveIntensity: .25 })
  const paperShape = new THREE.PlaneGeometry(width - .24, height - .24)
  const entries = letter ? LETTER_PAGES : TERMS_AND_CONDITIONS
  const columns = Math.ceil(entries.length / 2)

  const frames = entries.map((entry, page) => {
    const row = Math.floor(page / columns)
    const count = Math.min(columns, entries.length - row * columns)
    const column = page % columns
    const x = (column - (count - 1) / 2) * spacing * (count < columns ? 2 : 1)
    const y = letter ? 3.02 - row * 1.58 : 2.92 - row * 1.54
    const ink = COLORS[page % COLORS.length]
    molding.add(x, y, .085, width, height, .17, '#533235')
    brass.add(x, y, .164, width - .08, height - .08, .068, '#ddb184')
    molding.add(x, y, .205, width - .16, height - .16, .045, ink)
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const cornerX = x + side * (width / 2 - .075)
      const cornerY = y + end * (height / 2 - .075)
      brass.add(cornerX, cornerY, .17, .135, .135, .13, '#e9bb87')
      brass.add(cornerX, cornerY, .245, .047, .047, .03, '#ffebc4')
    }
    const map = 'paragraphs' in entry ? letterTexture(entry, page, ink, names) : ruleTexture(entry, ink)
    const frame = new THREE.Mesh(paperShape, new THREE.MeshBasicMaterial({ map, toneMapped: false }))
    frame.name = letter ? `letter-page:${page + 1}` : `rulebook-rule:${page + 1}`
    frame.position.set(x, y, .237)
    wall.add(frame)
    return { frame, page }
  })

  const sign = makeSignBoard(letter ? 'A LETTER FOR YOU' : 'FRIENDSHIP RULEBOOK', '#d8ab81', 4.04)
  sign.position.set(0, 3.98, .075)
  wall.add(sign)
  molding.build(wall, materials, false)
  brass.build(wall, gilt, false)
  scene.add(wall)
  return frames
}
