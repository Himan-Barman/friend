import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { useLenis } from 'lenis/react'

interface StackCardProps {
  index: number
  id?: string
  label?: string
  children: ReactNode
  className?: string
  disableScale?: boolean
}

/**
 * High-performance sticky scroll-stacking card wrapper synced with Lenis RAF.
 * Tracks scroll via an un-stuck static anchor above each card so every card
 * fans cleanly at the top edge without sticky layout-read jitter or frame lag.
 */
export function StackCard({
  index,
  children,
  className = '',
  id,
  label,
  disableScale = false,
}: StackCardProps) {
  const reducedMotion = useReducedMotion()
  const anchorRef = useRef<HTMLDivElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const [stickyTop, setStickyTop] = useState(10 + Math.min(index, 7) * 7)
  const [startScrollY, setStartScrollY] = useState(0)
  const [fitsViewport, setFitsViewport] = useState(true)

  const scrollY = useMotionValue(
    typeof window !== 'undefined' ? window.scrollY : 0
  )

  const lenisInstance = useLenis((lenis) => {
    scrollY.set(lenis.scroll)
  })

  useEffect(() => {
    if (lenisInstance) return
    const onNativeScroll = () => {
      scrollY.set(window.scrollY)
    }
    window.addEventListener('scroll', onNativeScroll, { passive: true })
    return () => window.removeEventListener('scroll', onNativeScroll)
  }, [lenisInstance, scrollY])

  useEffect(() => {
    const anchor = anchorRef.current
    const stickyEl = stickyRef.current
    if (!anchor || !stickyEl) return

    const measure = () => {
      const cardHeight = stickyEl.offsetHeight
      const vh = window.innerHeight
      const baseTop = 10 + Math.min(index, 7) * 7
      const fits = cardHeight + baseTop + 12 <= vh
      const nextStickyTop = fits ? baseTop : Math.round(vh - cardHeight - 12)

      setStickyTop(nextStickyTop)
      setFitsViewport(fits)

      const anchorDocTop = anchor.getBoundingClientRect().top + window.scrollY
      setStartScrollY(Math.max(0, anchorDocTop - nextStickyTop))
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(stickyEl)
    if (anchor.parentElement) {
      ro.observe(anchor.parentElement)
    }
    window.addEventListener('resize', measure, { passive: true })
    window.addEventListener('load', measure, { passive: true })

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('load', measure)
    }
  }, [index])

  const scale = useTransform(
    scrollY,
    [startScrollY, startScrollY + 1800],
    [1, disableScale || reducedMotion || !fitsViewport ? 1 : 0.89]
  )

  return (
    <>
      <div id={id} ref={anchorRef} aria-hidden="true" className="h-0 w-full pointer-events-none" />
      <div
        ref={stickyRef}
        role={label ? 'region' : undefined}
        aria-label={label}
        style={{
          position: 'sticky',
          top: `${stickyTop}px`,
          zIndex: 10 + index,
        }}
        className={`stack-card mb-6 sm:mb-9 last:mb-0 ${className}`}
      >
        <motion.div
          style={{ scale, transformOrigin: '50% 0%' }}
          className="w-full will-change-transform"
        >
          {children}
        </motion.div>
      </div>
    </>
  )
}
