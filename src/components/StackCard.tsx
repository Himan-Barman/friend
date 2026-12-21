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

function getDocumentTop(el: HTMLElement): number {
  let top = 0
  let node: HTMLElement | null = el
  while (node) {
    top += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return top
}

/**
 * Sticky scroll-stacking card wrapper synced with Lenis RAF.
 * Uses strictly monotonic top offsets per card index so cards always layer cleanly
 * in order without crossing or exposing prior card headings.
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
  const stickyTop = 10 + Math.min(index, 8) * 6
  const [startScrollY, setStartScrollY] = useState(0)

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
      const anchorDocTop = getDocumentTop(anchor)
      setStartScrollY(Math.max(0, anchorDocTop - stickyTop))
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
  }, [stickyTop])

  const endScale =
    disableScale || reducedMotion
      ? 1
      : Math.min(0.975, 0.90 + Math.min(index, 8) * 0.011)

  const scale = useTransform(
    scrollY,
    [startScrollY, startScrollY + 900],
    [1, endScale]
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
        className={`stack-card mb-6 sm:mb-8 last:mb-0 ${className}`}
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
