import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { CuteSticker, MochiMascotSticker } from './Stickers'

interface OpeningSplashProps {
  friendName: string
  senderName: string
  onComplete: () => void
}

export function OpeningSplash({
  friendName,
  senderName,
  onComplete,
}: OpeningSplashProps) {
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const timer = window.setTimeout(
      onComplete,
      prefersReducedMotion ? 500 : 2400
    )
    return () => window.clearTimeout(timer)
  }, [onComplete])

  return (
    <motion.div
      role="dialog"
      aria-label="BestiePass opening animation"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.04,
        transition: { duration: 0.42, ease: 'easeInOut' },
      }}
      onClick={onComplete}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#FFF9F5] cursor-pointer select-none overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 20%, rgba(255, 182, 193, 0.35) 0%, transparent 40%), radial-gradient(circle at 80% 78%, rgba(168, 230, 207, 0.32) 0%, transparent 40%), radial-gradient(rgba(255, 107, 139, 0.14) 1.25px, transparent 1.25px)',
        backgroundSize: '100% 100%, 100% 100%, 24px 24px',
      }}
    >
      {/* Floating ambient hearts */}
      <motion.span
        aria-hidden="true"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: [0, 1, 0], y: -60 }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
        className="absolute top-1/3 left-[15%] text-xl sm:text-2xl pointer-events-none"
      >
        💖
      </motion.span>
      <motion.span
        aria-hidden="true"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: [0, 1, 0], y: -70 }}
        transition={{ duration: 2.4, delay: 0.35, repeat: Infinity, ease: 'easeOut' }}
        className="absolute top-1/3 right-[16%] text-xl sm:text-2xl pointer-events-none"
      >
        ✨
      </motion.span>

      {/* Center Invitation Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.86, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="relative w-full max-w-sm rounded-[2rem] bg-white border-[3px] border-[#2D1E2F] p-6 sm:p-7 shadow-[0_10px_0_#2D1E2F] text-center"
      >
        {/* Top Delivery Tag */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFE8F0] border border-[#FFC2D4] text-[#D9466A] text-[11px] font-extrabold uppercase tracking-wider mb-4"
        >
          <Sparkles className="w-3.5 h-3.5" /> Special Delivery from {senderName}
        </motion.div>

        {/* Sticker Pop Arc + Hero Mochi */}
        <div className="relative flex flex-col items-center justify-center pt-4 pb-2">
          <div className="flex items-end justify-center gap-3 -mb-3 z-10">
            <motion.div
              initial={{ scale: 0, y: 20, rotate: -18 }}
              animate={{ scale: 1, y: 0, rotate: -10 }}
              transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.22 }}
            >
              <CuteSticker kind="kinder-joy" size={50} interactive={false} />
            </motion.div>
            <motion.div
              initial={{ scale: 0, y: 24 }}
              animate={{ scale: 1, y: -6 }}
              transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.34 }}
            >
              <CuteSticker kind="real-baddie" size={56} interactive={false} />
            </motion.div>
            <motion.div
              initial={{ scale: 0, y: 20, rotate: 18 }}
              animate={{ scale: 1, y: 0, rotate: 10 }}
              transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.46 }}
            >
              <CuteSticker kind="chocolate-bar" size={50} interactive={false} />
            </motion.div>
          </div>

          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18, delay: 0.15 }}
            className="rounded-full bg-gradient-to-b from-[#FFF1F6] to-[#E6FAF5] border-2 border-dashed border-[#E6C5D3] p-2.5"
          >
            <MochiMascotSticker mood="excited" size={126} />
          </motion.div>
        </div>

        {/* Greeting Text */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-3 space-y-1"
        >
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#2D1E2F]">
            Hey {friendName}! 💌
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#6E5A6F]">
            Unwrapping your BestiePass™ renewal portal...
          </p>
        </motion.div>

        {/* Cute Animated Progress Bar */}
        <div className="mt-5">
          <div className="w-full h-3.5 rounded-full bg-[#FFF0F5] border-2 border-[#2D1E2F] overflow-hidden p-[2px]">
            <motion.div
              initial={{ width: '6%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 2.05, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-[#FF6B8B] via-[#FFD166] to-[#4ECDC4]"
            />
          </div>
          <p className="mt-2.5 text-[11px] font-extrabold text-[#8B738E] tracking-wide">
            Tap anywhere to open right away ✨
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}
