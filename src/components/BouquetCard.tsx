import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { CAPTION_START, HEIGHT, REVEAL_END, WIDTH, loadBouquet } from './bouquetScene'
import './BouquetCard.css'

type Status = 'loading' | 'ready' | 'error'

interface BouquetCardProps {
  timeRef: RefObject<number>
  closeAction?: ReactNode
  primaryAction?: ReactNode
}

export function BouquetCard({ timeRef, closeAction, primaryAction }: BouquetCardProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const caption = useRef<HTMLParagraphElement>(null)
  const draw = useRef<CanvasRenderingContext2D>(null)
  const renderScene = useRef<Awaited<ReturnType<typeof loadBouquet>>>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d', { alpha: false })
    if (!element || !context) {
      setStatus('error')
      return
    }
    let canceled = false
    draw.current = context

    void loadBouquet().then(render => {
      if (canceled) return
      renderScene.current = render
      setStatus('ready')
    }, () => {
      if (!canceled) setStatus('error')
    })

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const respectMotionPreference = () => setReducedMotion(motion.matches)
    motion.addEventListener('change', respectMotionPreference)
    return () => {
      canceled = true
      motion.removeEventListener('change', respectMotionPreference)
    }
  }, [])

  useEffect(() => {
    const element = canvas.current
    const context = draw.current
    const scene = renderScene.current
    if (status !== 'ready' || !element || !context || !scene) return
    let frame = 0
    let previous: number | undefined
    if (reducedMotion) timeRef.current = Math.max(timeRef.current, REVEAL_END)

    function display() {
      if (!context || !scene) return
      scene(context, timeRef.current)
      if (caption.current) {
        caption.current.style.opacity = String(Math.min(1, Math.max(0, (timeRef.current - CAPTION_START) / 1.4)))
      }
    }

    function fitCanvas() {
      if (!element) return
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75)
      const width = Math.round(element.clientWidth * pixelRatio)
      const height = Math.round(element.clientHeight * pixelRatio)
      if (!width || !height) return
      if (element.width !== width || element.height !== height) {
        element.width = width
        element.height = height
      }
      display()
    }

    function advance(now: number) {
      if (previous !== undefined) {
        timeRef.current += Math.min(.1, (now - previous) / 1000)
      }
      previous = now
      display()
      frame = requestAnimationFrame(advance)
    }

    // Pause while the page is hidden. The elapsed time lives in App so
    // the countdown preview and the opening card share one reveal.
    function updateVisibility() {
      cancelAnimationFrame(frame)
      previous = undefined
      if (!reducedMotion && !document.hidden) frame = requestAnimationFrame(advance)
    }
    fitCanvas()
    const resize = new ResizeObserver(fitCanvas)
    resize.observe(element)
    updateVisibility()
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [status, reducedMotion, timeRef])

  return (
    <div className="bouquet-card">
      <div className="bouquet-scene">
        <div className="bouquet-artwork">
          <canvas
            ref={canvas}
            width={WIDTH}
            height={HEIGHT}
            role="img"
            aria-label="Moonlit cherry blossoms tied with a pink ribbon, with hearts, falling petals, and soft pink lights."
          />
          <p ref={caption} className="bouquet-caption">these are for you bro</p>
          {status === 'loading' && <p className="bouquet-status" role="status">Opening your bouquet…</p>}
          {status === 'error' && <p className="bouquet-status" role="status">The bouquet couldn’t load.</p>}
        </div>
      </div>
      {(primaryAction || closeAction) && (
        <div className="bouquet-footer">
          {primaryAction && <div className="bouquet-primary">{primaryAction}</div>}
          {closeAction}
        </div>
      )}
    </div>
  )
}
