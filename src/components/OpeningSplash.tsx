import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import confetti from 'canvas-confetti'
import { AnimatePresence, motion } from 'framer-motion'
import { PartyPopper, Sparkles } from 'lucide-react'
import { BouquetCard } from './BouquetCard'
import { CuteSticker } from './Stickers'

interface OpeningSplashProps {
  bouquetTimeRef: RefObject<number>
  senderName: string
  alreadyActive?: boolean
  onUserInteract?: () => void
  onComplete: () => void
}

type OpeningStep = 'welcome' | 'card' | 'popping'

export function OpeningSplash({
  bouquetTimeRef,
  senderName,
  alreadyActive = false,
  onUserInteract,
  onComplete,
}: OpeningSplashProps) {
  const [step, setStep] = useState<OpeningStep>('welcome')
  const bouquetTitle = useId()
  const timersRef = useRef<number[]>([])

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const t = window.setTimeout(
      () => {
        setStep((prev) => (prev === 'welcome' ? 'card' : prev))
      },
      prefersReducedMotion ? 900 : 2100
    )
    timersRef.current.push(t)

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id))
      timersRef.current = []
    }
  }, [])

  const firePartyPoppers = () => {
    const colors = ['#FF6B8B', '#FFD166', '#4ECDC4', '#A78BFA', '#FF9F1C']

    // Left & right party popper cannons shooting inward above the splash
    confetti({
      particleCount: 65,
      angle: 58,
      spread: 62,
      startVelocity: 52,
      origin: { x: 0.08, y: 0.72 },
      colors,
      zIndex: 9999,
    })
    confetti({
      particleCount: 65,
      angle: 122,
      spread: 62,
      startVelocity: 52,
      origin: { x: 0.92, y: 0.72 },
      colors,
      zIndex: 9999,
    })

    const centerBurst = window.setTimeout(() => {
      confetti({
        particleCount: 80,
        spread: 95,
        startVelocity: 40,
        origin: { x: 0.5, y: 0.52 },
        colors,
        zIndex: 9999,
      })
    }, 140)
    timersRef.current.push(centerBurst)
  }

  const handleCardTap = () => {
    if (step !== 'card') return
    onUserInteract?.()
    setStep('popping')
    firePartyPoppers()

    const finishTimer = window.setTimeout(() => {
      onComplete()
    }, 780)
    timersRef.current.push(finishTimer)
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={step === 'welcome' ? 'BestiePass welcome animation' : undefined}
      aria-labelledby={step !== 'welcome' ? bouquetTitle : undefined}
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
      }}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#FFF9F5] select-none overflow-hidden ${step === 'welcome' ? 'p-4' : 'sm:p-4'}`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 18% 20%, rgba(255, 182, 193, 0.38) 0%, transparent 42%), radial-gradient(circle at 82% 78%, rgba(168, 230, 207, 0.35) 0%, transparent 42%), radial-gradient(rgba(255, 107, 139, 0.14) 1.25px, transparent 1.25px)',
        backgroundSize: '100% 100%, 100% 100%, 24px 24px',
      }}
    >
      {/* Ambient Drifting Sparkles */}
      <motion.span
        aria-hidden="true"
        animate={{ y: [-8, 8, -8], rotate: [-8, 8, -8] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[14%] left-[12%] text-2xl sm:text-3xl pointer-events-none opacity-80"
      >
        ✨
      </motion.span>
      <motion.span
        aria-hidden="true"
        animate={{ y: [8, -10, 8], rotate: [8, -8, 8] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-[16%] right-[12%] text-2xl sm:text-3xl pointer-events-none opacity-80"
      >
        💖
      </motion.span>

      <AnimatePresence mode="wait">
        {/* STEP 1: Welcome Brishti Screen */}
        {step === 'welcome' && (
          <motion.div
            key="welcome-step"
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -18 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              onUserInteract?.()
              setStep('card')
            }}
            className="w-full max-w-md text-center space-y-4 cursor-pointer px-2"
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18, delay: 0.08 }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF3CD] border-2 border-[#2D1E2F] shadow-[0_4px_0_#2D1E2F] text-xs font-extrabold uppercase tracking-wider text-[#9A3412]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D9466A]" /> 🎉 Happy New Year 2027!
            </motion.div>

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 240, damping: 18, delay: 0.16 }}
              className="flex justify-center"
            >
              <div className="rounded-full bg-white border-[3px] border-[#2D1E2F] p-3 shadow-[0_6px_0_#2D1E2F]">
                <CuteSticker kind="love-letter" size={88} interactive={false} />
              </div>
            </motion.div>

            <div className="space-y-1.5">
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.45 }}
                className="text-[1.85rem] sm:text-5xl font-bold font-display text-[#2D1E2F] tracking-tight leading-tight"
              >
                Happy New Year{' '}
                <span className="text-[#FF6B8B]">2027</span>,
                <br />
                <span className="text-[#2B9D8F]">
                  My Dear Champion Bro!
                </span>{' '}
                🏆💖
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42, duration: 0.4 }}
                className="text-sm sm:text-base font-bold text-[#6E5A6F]"
              >
                {alreadyActive
                  ? `From ${senderName} · Wishing you the sweetest 2027 ahead! ✨`
                  : `From ${senderName} · Opening your moonlit bouquet... 🎀`}
              </motion.p>
            </div>
          </motion.div>
        )}

        {step !== 'welcome' && (
          <motion.div
            key="bouquet-step"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.32 }}
            className="relative z-10 w-full sm:w-auto"
          >
            <BouquetCard
              timeRef={bouquetTimeRef}
              senderName={senderName}
              titleId={bouquetTitle}
              footer={
                <button
                  type="button"
                  autoFocus
                  aria-disabled={step === 'popping'}
                  onClick={handleCardTap}
                  className="btn-tactile-mint flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#2D1E2F] bg-[#4ECDC4] px-4 py-2.5 font-display text-base font-bold text-[#172A2B]"
                >
                  <PartyPopper size={20} aria-hidden="true" />
                  {step === 'popping' ? 'Opening your BestiePass?' : 'Enter BestiePass'}
                </button>
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
