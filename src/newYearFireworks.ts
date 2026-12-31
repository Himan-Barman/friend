import { SHOW_CUES } from './newYearScore'

type Tone = [number, number, number]
type BurstShape = 'peony' | 'willow' | 'ring' | 'heart'

const GOLD: Tone = [255, 193, 107]
const PEARL: Tone = [255, 233, 180]
const ROSE: Tone = [255, 128, 168]
const LILAC: Tone = [184, 153, 255]
const JADE: Tone = [111, 231, 212]
const TAU = Math.PI * 2
const rgba = ([r, g, b]: Tone, alpha: number) => `rgba(${r},${g},${b},${alpha})`
const clamp = (value: number) => Math.min(1, Math.max(0, value))

function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const rgb = (color: string): Tone => [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16)) as Tone

function buildFireworks() {
  const random = randomSource(42027)
  return SHOW_CUES.map(({ at: time, flight, center, size, shape: style, color: tone, accent: highlight }, index) => {
    const shape: BurstShape = style === 'willow' || style === 'heart' || style === 'peony' ? style : 'ring'
    const x = .5 + center[0] * .0104
    const y = .52 - center[1] * .009
    const speed = size * 9.6
    const color = rgb(tone), accent = rgb(highlight)
    const tilt = (random() - .5) * .28
    const count = shape === 'heart' ? 104 : shape === 'willow' ? 74 : 64
    const sparks = Array.from({ length: count }, (_, i) => {
      const angle = TAU * (i + random() * .75) / count
      const core = shape === 'peony' && i % 5 === 0
      const reach = speed * (core ? .39 + random() * .28 : .73 + random() * .33)
      const heartX = Math.sin(angle) ** 3
      const heartY = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) / 16
      const vx = shape === 'heart' ? heartX * speed * 1.08 + (random() - .5) * 12 : Math.cos(angle) * reach
      const vy = shape === 'heart' ? heartY * speed * 1.08 + (random() - .5) * 12 : Math.sin(angle) * reach * (.78 + random() * .20)
      return {
        vx: vx * Math.cos(tilt) - vy * Math.sin(tilt), vy: vx * Math.sin(tilt) + vy * Math.cos(tilt),
        life: (shape === 'willow' ? 2.30 : shape === 'heart' ? 2.05 : 1.56) + random() * .36,
        trail: shape === 'willow' ? .28 + random() * .23 : .12 + random() * .12,
        shimmer: random() * TAU, color: core || i % 7 === 0 ? accent : color,
      }
    })
    return { time, flight, x, y, shape, color, accent, drift: (index % 2 === 0 ? 1 : -1) * (.035 + random() * .055), sparks }
  })
}

function fillGradient(ctx: CanvasRenderingContext2D, w: number, h: number, colors: readonly (readonly [number, string])[]) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h)
  for (const [stop, color] of colors) gradient.addColorStop(stop, color)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
}

function ambientGlow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: Tone, intensity: number) {
  if (intensity <= 0) return
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
  glow.addColorStop(0, rgba(color, intensity))
  glow.addColorStop(.33, rgba(color, intensity * .32))
  glow.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = glow
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function ridge(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, points: number[][]) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (const [x, y] of points) ctx.lineTo(x * w, y * h)
  ctx.lineTo(w, h)
  ctx.fill()
}

function makeBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const waterline = h * .75
  const unit = Math.min(w, h) / 660
  const random = randomSource(11927)
  fillGradient(ctx, w, h, [[0, '#070b1e'], [.36, '#12152e'], [.73, '#41253d'], [1, '#101425']])
  ambientGlow(ctx, w * .53, waterline - h * .06, Math.max(w * .55, h * .48), [226, 112, 134], .17)
  for (let i = 0; i < 170; i += 1) {
    const x = random() * w, y = random() * h * .68
    const size = (.36 + random() ** 3 * 1.77) * Math.max(.75, unit)
    ctx.fillStyle = rgba(i % 4 === 0 ? JADE : PEARL, .13 + random() * .47)
    ctx.fillRect(x, y, size, size)
  }
  ridge(ctx, w, waterline, '#342641', [[0, .86], [.095, .78], [.17, .84], [.27, .73], [.34, .77], [.43, .91], [.53, .94], [.65, .83], [.73, .76], [.80, .81], [.89, .71], [1, .80]])
  ridge(ctx, w, waterline, '#1d2035', [[0, .76], [.075, .84], [.14, .83], [.26, .94], [.38, .96], [.47, .98], [.57, .96], [.69, .94], [.76, .86], [.85, .84], [.94, .75], [1, .81]])
  ridge(ctx, w, waterline, '#111a2a', [[0, .83], [.055, .88], [.11, .86], [.21, .95], [.32, .98], [.43, 1], [.58, 1], [.76, .95], [.83, .9], [.9, .86], [1, .86]])
  ctx.save()
  ctx.translate(0, waterline)
  fillGradient(ctx, w, h - waterline, [[0, '#252337'], [.2, '#1d2035'], [1, '#080d1b']])
  ctx.restore()
  for (let i = 0; i < 155; i += 1) {
    const depth = random() ** 1.45
    const x = random() * w, y = waterline + depth * (h - waterline)
    const span = (3 + random() * 37) * unit * (.55 + depth)
    ctx.fillStyle = rgba(i % 5 === 0 ? ROSE : LILAC, (.04 + random() * .09) * (1 - depth))
    ctx.fillRect(x, y, span, Math.max(.6, unit))
  }
  for (const bank of [0, 1]) {
    for (let i = 0; i < 16; i += 1) {
      const offset = .065 + random() * .25
      const x = w * (bank ? 1 - offset : offset), y = waterline - random() * 5 * unit
      ctx.fillStyle = rgba(GOLD, .26 + random() * .33)
      ctx.fillRect(x, y, 1.9 * unit, 1.12 * unit)
      ctx.fillStyle = rgba(GOLD, .11)
      ctx.fillRect(x, waterline + 2 * unit, unit, (1 + random() * 5) * unit)
    }
  }
}

function makeForeground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const unit = Math.min(w, h) / 680
  const random = randomSource(28476)
  for (const direction of [1, -1]) {
    const x = direction === 1 ? -5 : w + 5
    ctx.save()
    ctx.translate(x, 0)
    ctx.scale(direction * unit, unit)
    const bottom = h / unit
    ctx.fillStyle = '#080d1b'
    ctx.beginPath()
    ctx.moveTo(-30, bottom)
    ctx.quadraticCurveTo(21, bottom - 124, -11, 44)
    ctx.lineTo(9, 52)
    ctx.quadraticCurveTo(44, bottom - 140, 32, bottom)
    ctx.fill()
    for (const [start, tip, lift] of [[45, 151, 12], [106, 127, 56], [152, 79, 108]]) {
      ctx.strokeStyle = '#0b1020'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(4, start * unit + 8)
      ctx.quadraticCurveTo(tip * .45, start * unit - 15, tip, lift * unit + 5)
      ctx.stroke()
      for (let i = 0; i < 32; i += 1) {
        const along = random() * .78 + .26
        ctx.fillStyle = i % 9 === 0 ? '#42273d' : i % 3 ? '#231c32' : '#342139'
        ctx.beginPath()
        ctx.ellipse(tip * along, (start + (lift - start) * along) * unit + (random() - .56) * 39,
          3 + random() * 16, 2 + random() * 7, -.65 + random(), 0, TAU)
        ctx.fill()
      }
    }
    ctx.restore()
  }
}

export function createNewYearFireworks(canvas: HTMLCanvasElement) {
  const scene = document.createElement('canvas')
  const foreground = document.createElement('canvas')
  const effects = document.createElement('canvas')
  const output = canvas.getContext('2d', { alpha: false })
  const plate = scene.getContext('2d', { alpha: false })
  const frame = effects.getContext('2d')
  const silhouette = foreground.getContext('2d')
  if (!output || !plate || !frame || !silhouette) return undefined
  const shells = buildFireworks()
  let width = 0, height = 0

  return (time: number) => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_250_000 / Math.max(1, canvas.clientWidth * canvas.clientHeight)))
    const w = Math.round(canvas.clientWidth * ratio)
    const h = Math.round(canvas.clientHeight * ratio)
    if (!w || !h) return
    if (width !== w || height !== h) {
      width = w
      height = h
      for (const layer of [canvas, scene, foreground, effects]) {
        layer.width = w
        layer.height = h
      }
      makeBackdrop(plate, w, h)
      makeForeground(silhouette, w, h)
    }

    const unit = Math.min(w, h) / 660
    const waterline = Math.floor(h * .75)
    frame.clearRect(0, 0, w, h)
    frame.globalCompositeOperation = 'lighter'
    for (const shell of shells) {
      const age = time - shell.time
      if (age < -shell.flight || age > 2.72) continue
      const cx = w * (.5 + (shell.x - .5) * (w / h < .85 ? .88 : 1))
      const cy = h * (shell.y + (w / h < .85 ? .041 : 0))
      if (age < 0) {
        const travel = clamp(1 + age / shell.flight)
        const journey = travel * travel * (2.52 - 1.52 * travel)
        const rocket = (travel: number) => [cx + (1 - travel) ** 1.6 * shell.drift * w, waterline - (waterline - cy) * travel]
        const [rx, ry] = rocket(journey)
        const [tx, ty] = rocket(Math.max(0, journey - .16))
        const tail = frame.createLinearGradient(tx, ty, rx, ry + (ry === ty && rx === tx ? .01 : 0))
        tail.addColorStop(0, rgba(shell.color, 0))
        tail.addColorStop(1, rgba(shell.accent, .68 * journey))
        frame.strokeStyle = tail
        frame.lineWidth = 2.1 * unit
        frame.beginPath()
        frame.moveTo(tx, ty)
        frame.lineTo(rx, ry)
        frame.stroke()
        ambientGlow(frame, rx, ry, 15 * unit, shell.color, journey * .46)
        continue
      }

      const willows = shell.shape === 'willow'
      const drag = willows ? 1.66 : shell.shape === 'heart' ? 1.03 : 1.23
      const gravity = willows ? 49 : shell.shape === 'heart' ? 14 : 31
      const travel = (1 - Math.exp(-drag * age)) / drag
      ambientGlow(frame, cx, cy + age ** 2 * unit * 3, (33 + travel * 164) * unit, shell.color,
        Math.exp(-age * 2.3) * .26 + Math.max(0, 1 - age * .46) * .065)
      for (const spark of shell.sparks) {
        if (age >= spark.life) continue
        const previous = Math.max(0, age - spark.trail)
        const priorTravel = (1 - Math.exp(-drag * previous)) / drag
        const fall = age ** 2 * gravity * .5
        const priorFall = previous ** 2 * gravity * .5
        const x = cx + spark.vx * travel * unit
        const y = cy + (spark.vy * travel + fall) * unit
        const glow = Math.min(1, age * 16) * (1 - age / spark.life) ** .93
        const twinkle = .69 + .31 * Math.sin(age * 26 + spark.shimmer) ** 2
        frame.strokeStyle = rgba(spark.color, glow * .24)
        frame.lineWidth = 2.5 * unit
        frame.beginPath()
        frame.moveTo(cx + spark.vx * priorTravel * unit, cy + (spark.vy * priorTravel + priorFall) * unit)
        frame.lineTo(x, y)
        frame.stroke()
        frame.strokeStyle = rgba(spark.color, glow * .82 * twinkle)
        frame.lineWidth = 1.03 * unit
        frame.stroke()
        frame.fillStyle = rgba(PEARL, glow * .8 * twinkle)
        frame.fillRect(x - .56 * unit, y - .56 * unit, 1.55 * unit, 1.55 * unit)
      }
    }
    frame.globalCompositeOperation = 'source-over'

    output.globalCompositeOperation = 'source-over'
    output.globalAlpha = 1
    output.drawImage(scene, 0, 0)
    output.globalCompositeOperation = 'screen'
    for (let i = 0; i < 17; i += 1) {
      const depth = i / 16
      const y = waterline + i * ((h - waterline) / 16)
      const height = Math.max(2, h * .009)
      const source = Math.max(0, waterline - depth * h * .63)
      const shift = Math.sin(time * 2.2 + i * 1.17) * (5 + i * 1.25) * unit
      output.globalAlpha = (.52 - depth * .40) * (.8 + .2 * Math.sin(time * 1.25 + i))
      output.drawImage(effects, 0, source, w, h * .045, shift, y, w, height)
    }
    output.globalAlpha = 1
    output.drawImage(effects, 0, 0)
    output.globalCompositeOperation = 'source-over'
    output.drawImage(foreground, 0, 0)
  }
}
