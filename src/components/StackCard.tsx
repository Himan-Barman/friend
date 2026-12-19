import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

interface StackCardProps {
  index: number
  children: ReactNode
  className?: string
  disableScale?: boolean
}

/**
 * Sticky scroll-stacking card wrapper.
 * Automatically clamps sticky `top` for cards taller than the viewport so
 * mobile users can always scroll through the entire card before the next one stacks over it.
 */
export function StackCard({
  index,
  children,
  className = '',
  disableScale = false,
}: StackCardProps) {
  const outerRef = useRef<HTMLDivElement>(null)
  const [stickyTop, setStickyTop] = useState(12 + index * 10)
  const [fitsViewport, setFitsViewport] = useState(true)

  useEffect(() => {
    const el = outerRef.current
    if (!el) return

    const updateStickyTop = () => {
      const cardHeight = el.offsetHeight
      const vh = window.innerHeight
      const baseTop = 12 + index * 10
      if (cardHeight + baseTop + 16 <= vh) {
        setStickyTop(baseTop)
        setFitsViewport(true)
      } else {
        setStickyTop(Math.round(vh - cardHeight - 16))
        setFitsViewport(false)
      }
    }

    updateStickyTop()
    const observer = new ResizeObserver(updateStickyTop)
    observer.observe(el)
    window.addEventListener('resize', updateStickyTop)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateStickyTop)
    }
  }, [index])

  const { scrollYProgress } = useScroll({
    target: outerRef,
    offset: ['start start', 'end start'],
  })

  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    [1, disableScale || !fitsViewport ? 1 : 0.965]
  )

  return (
    <div
      ref={outerRef}
      style={{
        position: 'sticky',
        top: `${stickyTop}px`,
        zIndex: 10 + index,
      }}
      className={className}
    >
      <motion.div
        style={{ scale, transformOrigin: '50% 0%' }}
        className="w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  )
}
