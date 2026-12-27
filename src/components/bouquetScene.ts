import ivoryUrl from '../assets/bokeh/ivory.webp'
import roseUrl from '../assets/bokeh/rose.webp'
import moonUrl from '../assets/bokeh/moon.webp'
import petalUrl from '../assets/bokeh/petal.webp'

export const WIDTH = 640
export const HEIGHT = 710
export const REVEAL_END = 9.8
export const CAPTION_START = 6.9

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

const random = seededRandom(2827)
const tie = { x: 351, y: 548 }
const bouquetTilt = -.26
const moonPosition = { x: 468, y: 112, size: 116 }
const wrapper = new Path2D('M 155,360 Q 197,395 229,362 Q 296,392 381,356 Q 427,382 473,338 Q 456,447 351,548 Q 365,597 403,641 Q 352,666 319,640 Q 320,590 351,548 Q 247,494 155,360 Z')
const wrapperCreases = new Path2D('M 164,369 Q 249,511 351,548 Q 335,593 332,650 M 466,350 Q 435,471 351,548 Q 376,599 391,647 M 229,362 Q 290,491 351,548 Q 358,609 368,653 M 324,628 Q 356,645 394,628')
const ribbonLoops = new Path2D('M -9,-5 C -32,-10 -73,-49 -78,-13 C -89,44 -47,20 -8,6 M 8,-4 C 33,-12 69,-51 77,-15 C 91,42 49,19 8,6')
const ribbonSeams = new Path2D('M -10,-1 C -41,-9 -77,-31 -72,-2 C -67,21 -39,12 -10,3 M 9,-1 C 42,-8 77,-30 72,-1 C 67,23 43,13 9,3')
const knot = new Path2D()
knot.roundRect(-11, -8, 22, 16, 4)
const hero = { x: 303, y: 304, size: 116, start: 0, tilt: -.10, phase: .1, rose: false, hero: true }

function cluster(
  x: number, y: number, delay: number,
  flowers: ReadonlyArray<readonly [dx: number, dy: number, size: number]>,
) {
  return flowers.map(([dx, dy, size], index) => ({
    x: x + dx, y: y + dy, size,
    start: delay + index * .29 + random() * .25,
    tilt: random() * 2 * Math.PI,
    phase: random() * 2 * Math.PI,
    rose: index % 3 !== 2,
    hero: false,
  }))
}

// Build a rounded canopy with tapered tips and a staggered outer rim.
// Smaller flowers sit behind the focal blooms so the petal edges stay visible.
const blooms = [
  ...cluster(260, 258, 4.15, [
    [-39, -93, 36], [-63, -72, 33], [-102, -38, 39], [-105, 39, 35],
    [-74, 94, 37], [-38, 134, 35], [12, 172, 35], [38, 202, 33],
  ]),
  ...cluster(345, 257, 4.85, [
    [34, -68, 36], [54, -45, 39], [102, -32, 38], [120, 25, 35],
    [116, 76, 33], [72, 151, 39], [36, 186, 35],
  ]),
  ...cluster(239, 302, 2.2, [
    [-15, -5, 70], [-50, -32, 64], [-64, 5, 63], [-78, 35, 48], [-30, 30, 59],
    [-47, 69, 51], [-9, 73, 56], [-71, -55, 37],
  ]),
  ...cluster(371, 297, 2.9, [
    [3, -14, 76], [37, -39, 61], [62, -7, 62], [54, 33, 72], [23, 47, 65],
    [79, 21, 44], [68, 57, 42], [31, 77, 58],
  ]),
  ...cluster(297, 222, 3.9, [
    [-6, -10, 79], [-47, -23, 66], [36, -28, 64], [-84, 6, 56], [72, 3, 56],
    [-15, -58, 53], [15, -74, 35], [-51, -58, 39], [52, -58, 41], [-57, 15, 58],
  ]),
  ...cluster(310, 381, 4.8, [
    [-20, -1, 80], [26, -7, 72], [-61, 4, 64], [61, 4, 64], [6, 35, 71],
    [-38, 36, 52], [47, 41, 49], [-75, 40, 43], [-10, 67, 45], [74, 34, 39],
  ]),
  ...cluster(300, 305, 3.65, [
    [-24, -55, 80], [25, -60, 72], [-35, 48, 68], [18, 60, 63],
    [-64, -49, 76], [56, -53, 74], [-67, 15, 77], [49, 23, 80],
  ]),
  hero,
]

type ParticleKind = 'petal' | 'heart' | 'bokeh'

function particles(kind: ParticleKind, count: number, minSize: number, maxSize: number, minSpeed: number, maxSpeed: number) {
  return Array.from({ length: count }, () => ({
    kind,
    x: random() * WIDTH,
    offset: random(),
    speed: minSpeed + random() * (maxSpeed - minSpeed),
    swing: 14 + random() * 34,
    phase: random() * 2 * Math.PI,
    size: minSize + random() * (maxSize - minSize),
    opacity: .44 + random() * .45,
  }))
}

const midground = [...particles('petal', 26, 14, 29, 24, 57), ...particles('heart', 12, 17, 32, 23, 42)]
const foreground = particles('bokeh', 13, 25, 79, 16, 42)

interface SceneBounds {
  left: number
  top: number
  width: number
  height: number
}

function camera(ctx: CanvasRenderingContext2D, close: number, depth: number) {
  const magnification = 1 + close * depth
  // All layers zoom around the opening bloom, with less travel for the sky.
  ctx.translate(hero.x + close * 15 * Math.min(1, depth), hero.y + close * 33 * Math.min(1, depth))
  ctx.scale(magnification, magnification)
  ctx.translate(-hero.x, -hero.y)
}

function halo(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, colors: string[]) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  ctx.fillStyle = gradient
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function makeSky(bounds: SceneBounds) {
  const { left, top, width, height } = bounds
  const originX = Math.floor(left)
  const originY = Math.floor(top)
  const layer = document.createElement('canvas')
  layer.width = Math.ceil(left + width) - originX
  layer.height = Math.ceil(top + height) - originY
  const ctx = layer.getContext('2d')
  if (!ctx) throw new Error('Canvas is unavailable')
  ctx.translate(-originX, -originY)
  ctx.fillStyle = '#050307'
  ctx.fillRect(originX, originY, layer.width, layer.height)
  halo(ctx, moonPosition.x, moonPosition.y, 210, ['#664453', '#281722', '#100910', '#10091000'])
  halo(ctx, 293, 334, 240, ['#3f192e', '#1b0d18', '#150b1500'])
  // Continue the star field beyond the original composition. Seed each
  // section separately so resizing never moves the stars already visible.
  for (let row = Math.floor(top / HEIGHT); row < Math.ceil((top + height) / HEIGHT); row++) {
    for (let col = Math.floor(left / WIDTH); col < Math.ceil((left + width) / WIDTH); col++) {
      const stars = seededRandom(29 + row * 10513 + col * 80737)
      for (let i = 0; i < 185; i++) {
        const x = (col + stars()) * WIDTH
        const y = (row + stars()) * HEIGHT
        const radius = .22 + stars() ** 3 * 1.1
        ctx.fillStyle = `rgba(255,225,244,${.1 + stars() ** 2 * .42})`
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  return { layer, originX, originY }
}

function loadSprite(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = url
  })
}

function drawWrapper(ctx: CanvasRenderingContext2D, time: number) {
  const open = ease(1.58, 3.25, time)
  ctx.save()
  ctx.globalAlpha = open
  const veil = ctx.createLinearGradient(155, 385, 445, 560)
  veil.addColorStop(0, '#ffd4dd25')
  veil.addColorStop(.4, '#edb9cd09')
  veil.addColorStop(.68, '#f7a6ca17')
  veil.addColorStop(1, '#ffd4ec3d')
  ctx.fillStyle = veil
  ctx.fill(wrapper)
  ctx.shadowColor = '#f097bf8c'
  ctx.shadowBlur = 7
  ctx.strokeStyle = '#ffe3ee63'
  ctx.lineWidth = .85
  ctx.stroke(wrapper)
  ctx.stroke(wrapperCreases)
  ctx.restore()
}

function makeHeart() {
  const heart = document.createElement('canvas')
  heart.width = heart.height = 96
  const ctx = heart.getContext('2d')
  if (!ctx) throw new Error('Canvas is unavailable')
  const shape = new Path2D('M48 76 C37 65 15 51 15 34 C15 15 37 13 48 30 C59 13 81 15 81 34 C81 51 59 65 48 76 Z')
  const fill = ctx.createLinearGradient(20, 18, 72, 80)
  fill.addColorStop(0, '#ffd0e499')
  fill.addColorStop(.48, '#ee729954')
  fill.addColorStop(1, '#99134826')
  ctx.fillStyle = fill
  ctx.strokeStyle = '#ffdbe9df'
  ctx.shadowColor = '#f2659b'
  ctx.shadowBlur = 14
  ctx.lineWidth = 2.5
  ctx.fill(shape)
  ctx.stroke(shape)
  return heart
}

function drawRibbonTail(ctx: CanvasRenderingContext2D, time: number, side: -1 | 1) {
  const left = side === -1
  const unfurl = ease(2, 3.7, time)
  const phase = time * 1.75 + (left ? 1.6 : 0)
  const fold = Math.sin(phase) * 5
  // Pin the fabric to the knot and increase the wave toward the free end.
  const tip = Math.sin(phase - 1.35) * 13
  ctx.save()
  ctx.scale(side * (left ? .85 : 1.02), (.45 + .55 * unfurl) * (left ? 1.02 : .86))
  ctx.globalAlpha *= unfurl

  const tail = new Path2D()
  tail.moveTo(7, 0)
  tail.bezierCurveTo(23, 9, 51, 11, 57 + fold, 34)
  tail.bezierCurveTo(67 + fold, 56, 39 + fold, 74, 58 + tip * .7, 96)
  tail.bezierCurveTo(68 + tip * .85, 109, 84 + tip, 109, 96 + tip, 112)
  tail.lineTo(83 + tip, 117)
  tail.lineTo(88 + tip, 126)
  tail.bezierCurveTo(69 + tip, 122, 57 + tip * .85, 115, 49 + tip * .7, 104)
  tail.bezierCurveTo(29 + fold, 80, 51 + fold, 59, 47 + fold, 42)
  tail.bezierCurveTo(44, 27, 20, 24, 4, 12)
  tail.closePath()

  const satin = ctx.createLinearGradient(0, 0, 74, 126)
  satin.addColorStop(0, '#fac5daec')
  satin.addColorStop(.28, '#ad3876b2')
  satin.addColorStop(.53, '#f390b4df')
  satin.addColorStop(.77, '#942957c6')
  satin.addColorStop(1, '#ee7fb1ee')
  ctx.fillStyle = satin
  ctx.fill(tail)
  ctx.strokeStyle = '#ffc8dfc7'
  ctx.lineWidth = 1.5
  ctx.stroke(tail)

  ctx.beginPath()
  ctx.moveTo(8, 6)
  ctx.bezierCurveTo(25, 17, 48, 22, 52 + fold, 38)
  ctx.bezierCurveTo(59 + fold, 60, 36 + fold, 74, 53 + tip * .7, 100)
  ctx.quadraticCurveTo(70 + tip, 114, 83 + tip, 116)
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#ffe4ef90'
  ctx.lineWidth = .85
  ctx.stroke()
  ctx.restore()
}

function drawRibbon(ctx: CanvasRenderingContext2D, time: number) {
  if (time <= 1.85) return
  ctx.save()
  ctx.translate(tie.x, tie.y)
  ctx.rotate(-.19)
  const bloom = ease(1.85, 3.15, time)
  ctx.scale(Math.max(.05, bloom), 1)
  ctx.globalAlpha = bloom
  ctx.strokeStyle = '#ff8fafc8'
  ctx.shadowColor = '#e13873'
  ctx.shadowBlur = 10
  drawRibbonTail(ctx, time, -1)
  drawRibbonTail(ctx, time, 1)
  ctx.lineWidth = 2
  const velvet = ctx.createLinearGradient(0, -32, 0, 32)
  velvet.addColorStop(0, '#ec6b93a0')
  velvet.addColorStop(.49, '#70264030')
  velvet.addColorStop(1, '#ee7899b2')
  ctx.fillStyle = velvet
  ctx.fill(ribbonLoops)
  ctx.stroke(ribbonLoops)
  ctx.shadowBlur = 0
  ctx.lineWidth = .85
  ctx.strokeStyle = '#ffd6ddad'
  ctx.stroke(ribbonSeams)
  ctx.fillStyle = '#ed889f'
  ctx.fill(knot)
  ctx.strokeStyle = '#ffe0eac2'
  ctx.stroke(knot)
  ctx.restore()
}

export async function loadBouquet() {
  const [ivory, rose, moon, petal] = await Promise.all([ivoryUrl, roseUrl, moonUrl, petalUrl].map(loadSprite))
  let backdrop: ReturnType<typeof makeSky> | undefined
  let lastWidth = 0
  let lastHeight = 0
  const heart = makeHeart()
  const glow = document.createElement('canvas')
  glow.width = glow.height = 128
  const glowContext = glow.getContext('2d')
  if (!glowContext) throw new Error('Canvas is unavailable')
  const defocus = glowContext.createRadialGradient(64, 64, 0, 64, 64, 64)
  defocus.addColorStop(0, '#ffe2ed9c')
  defocus.addColorStop(.34, '#fab4d06b')
  defocus.addColorStop(.55, '#ffd4ea73')
  defocus.addColorStop(.7, '#ea88bb40')
  defocus.addColorStop(.86, '#c367a21b')
  defocus.addColorStop(1, '#b26f9a00')
  glowContext.fillStyle = defocus
  glowContext.fillRect(0, 0, 128, 128)

  const sprites = { petal, heart, bokeh: glow }
  function drawDrift(ctx: CanvasRenderingContext2D, time: number, layer: typeof midground, bounds: SceneBounds) {
    const visibility = ease(1.1, 3.3, time)
    if (visibility === 0) return
    const travel = bounds.height + 144
    for (const grain of layer) {
      // Each particle wraps on its own period beyond the frame. Fade the
      // edges to keep every wrap invisible, even for the largest highlights.
      const progress = (grain.offset + time * grain.speed / travel) % 1
      const x = bounds.left + grain.x / WIDTH * bounds.width + Math.sin(time * .61 + grain.phase) * grain.swing
      const y = bounds.top + progress * travel - 72
      const near = grain.kind === 'bokeh'
      const size = grain.size
      const edgeFade = ease(0, .14, progress) * (1 - ease(.86, 1, progress))
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(near ? grain.phase : Math.sin(time * .71 + grain.phase) * .47)
      ctx.scale(1, near ? .76 : 1)
      // Keep the brighter foreground lights out of the main focal area.
      const overBouquet = .24 + .76 * ease(77, 230, Math.hypot(x - 295, (y - 323) * .88))
      ctx.globalAlpha = grain.opacity * visibility * edgeFade * (near ? overBouquet : 1)
      ctx.drawImage(sprites[grain.kind], -size / 2, -size / 2, size, size)
      ctx.restore()
    }
  }

  return (ctx: CanvasRenderingContext2D, time: number) => {
    const width = ctx.canvas.width
    const height = ctx.canvas.height
    const scale = Math.min(width / WIDTH, height / HEIGHT)
    const bounds = {
      left: (WIDTH - width / scale) / 2,
      top: (HEIGHT - height / scale) / 2,
      width: width / scale,
      height: height / scale,
    }
    if (!backdrop || width !== lastWidth || height !== lastHeight) {
      backdrop = makeSky(bounds)
      lastWidth = width
      lastHeight = height
    }
    // Fit the bouquet at a uniform scale, then use the extra space for sky
    // and drifting particles. The artwork itself never has to be cropped.
    ctx.setTransform(scale, 0, 0, scale, -bounds.left * scale, -bounds.top * scale)
    const pullback = ease(.4, 2.55, time)
    const close = 1 - pullback
    ctx.fillStyle = '#050307'
    ctx.fillRect(bounds.left, bounds.top, bounds.width, bounds.height)
    ctx.save()
    camera(ctx, close, .6)
    ctx.globalAlpha = ease(.35, 1.95, time)
    ctx.drawImage(backdrop.layer, backdrop.originX, backdrop.originY)
    const halfMoon = moonPosition.size / 2
    ctx.drawImage(moon, moonPosition.x - halfMoon, moonPosition.y - halfMoon, moonPosition.size, moonPosition.size)
    ctx.restore()
    drawDrift(ctx, time, midground, bounds)

    ctx.save()
    camera(ctx, close, 3.6)
    // Turn the entire bouquet around the first bloom, including the paper,
    // stems and bow. The moon and falling particles stay in their own layers.
    ctx.translate(hero.x, hero.y)
    ctx.rotate(bouquetTilt)
    ctx.translate(-hero.x, -hero.y)
    drawWrapper(ctx, time)
    const sway = Math.sin(time * .75)
    const growth = ease(.92, 2.65, time)
    const heads = blooms.map(flower => ({ ...flower,
      x: flower.x + sway * 2.3 + Math.sin(time * .91 + flower.phase) * 1.3,
      y: flower.y + Math.sin(time * 1.03 + flower.phase) * .9,
    }))
    ctx.lineCap = 'round'
    for (const [i, flower] of heads.entries()) {
      const reach = growth * (.81 + .19 * ease(flower.start - .65, flower.start + .65, time))
      const endX = tie.x + (flower.x - tie.x) * reach
      const endY = tie.y + (flower.y - tie.y) * reach
      const bend = (flower.x - tie.x) * .17
      ctx.beginPath()
      ctx.moveTo(tie.x + (i % 9 - 4) * 3.8, 645 - i % 5 * 5)
      ctx.quadraticCurveTo(tie.x - bend / 3, 603, tie.x, tie.y)
      ctx.bezierCurveTo(tie.x + bend, tie.y - reach * 90, endX - bend, endY + reach * 74, endX, endY)
      const stemStrength = flower.size < 45 ? .53 : 1
      ctx.globalAlpha = growth * stemStrength * (.46 + .44 * ease(flower.start, flower.start + .85, time))
      ctx.strokeStyle = '#6d30476e'
      ctx.lineWidth = 3.1
      ctx.stroke()
      ctx.strokeStyle = i % 3 === 0 ? '#ffdbe98b' : '#e293b192'
      ctx.lineWidth = .75
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    drawRibbon(ctx, time)

    for (const flower of heads) {
      const open = flower.hero ? 1 : ease(flower.start, flower.start + 1.18, time)
      if (open === 0) continue
      ctx.save()
      const size = flower.size * (.34 + .66 * open)
      ctx.translate(flower.x, flower.y)
      ctx.rotate(flower.tilt + Math.sin(time * .8 + flower.phase) * .04)
      ctx.globalAlpha = open * (.93 + .07 * Math.sin(time * 1.7 + flower.phase))
      ctx.drawImage(flower.rose ? rose : ivory, -size / 2, -size / 2, size, size)
      ctx.restore()
    }
    ctx.restore()
    drawDrift(ctx, time, foreground, bounds)
  }
}
