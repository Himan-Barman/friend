import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HeartHandshake, RotateCcw, Sparkles } from 'lucide-react'
import { CANCEL_STAGES, SUBSCRIPTION_PLANS } from '../data/plans'
import type { FlowStage, MascotMood, PlanId } from '../types/friendship'
import { CuteSticker } from './Stickers'

interface RenewalDecisionPanelProps {
  stage: FlowStage
  selectedPlan: PlanId
  selectedPerksCount: number
  friendName: string
  onHoverMood: (mood: MascotMood | null) => void
  onActivate: () => void
  onAdvanceCancel: () => void
  onResetToReview: () => void
}

export function RenewalDecisionPanel({
  stage,
  selectedPlan,
  selectedPerksCount,
  friendName,
  onHoverMood,
  onActivate,
  onAdvanceCancel,
  onResetToReview,
}: RenewalDecisionPanelProps) {
  const [dodgeCount, setDodgeCount] = useState(0)
  const [dodgeOffset, setDodgeOffset] = useState({ x: 0, y: 0 })

  const activePlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan) ?? SUBSCRIPTION_PLANS[1]

  const handleCheekyDodge = () => {
    if (stage !== 'cancel-2' || dodgeCount >= 2) return
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 640
    if (!isDesktop) return
    const nextX = dodgeCount % 2 === 0 ? 24 : -24
    const nextY = dodgeCount === 0 ? -8 : 6
    setDodgeOffset({ x: nextX, y: nextY })
    setDodgeCount((c) => c + 1)
  }

  const handleReset = () => {
    setDodgeCount(0)
    setDodgeOffset({ x: 0, y: 0 })
    onResetToReview()
  }

  return (
    <section className="w-full">
      <AnimatePresence mode="wait">
        {stage === 'review' && (
          <motion.div
            key="review"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-[1.75rem] sm:rounded-[2rem] bg-white/95 border-2 border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F,0_22px_40px_-12px_rgba(45,30,47,0.16)] overflow-hidden"
          >
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FFE8F0] text-[#D9466A] border border-[#FFC2D4]">
                  <Sparkles className="w-3.5 h-3.5" /> Step 2 · Final Decision
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F]">
                  Ready to activate, {friendName}?
                </h2>
                <p className="text-sm sm:text-base font-semibold text-[#6E5A6F]">
                  Selected:{' '}
                  <span className="text-[#2D1E2F] font-extrabold">
                    {activePlan.name}
                  </span>{' '}
                  +{' '}
                  <span className="text-[#FF6B8B] font-extrabold">
                    {selectedPerksCount} bonus perks
                  </span>{' '}
                  ({activePlan.paymentMethod})
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3.5 w-full md:w-auto">
                <motion.button
                  type="button"
                  onMouseEnter={() => onHoverMood('excited')}
                  onMouseLeave={() => onHoverMood(null)}
                  onFocus={() => onHoverMood('excited')}
                  onBlur={() => onHoverMood(null)}
                  onClick={onActivate}
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white font-display font-bold text-lg tracking-wide border-2 border-[#2D1E2F] btn-tactile-pink cursor-pointer flex items-center justify-center gap-2.5"
                >
                  <HeartHandshake className="w-5 h-5" />
                  Activate &amp; Renew!
                </motion.button>

                <motion.button
                  type="button"
                  onMouseEnter={() => onHoverMood('pleading')}
                  onMouseLeave={() => onHoverMood(null)}
                  onFocus={() => onHoverMood('pleading')}
                  onBlur={() => onHoverMood(null)}
                  onClick={() => {
                    setDodgeCount(0)
                    setDodgeOffset({ x: 0, y: 0 })
                    onAdvanceCancel()
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-[#FFF6F9] hover:bg-[#FFEBF2] text-[#6E5A6F] hover:text-[#2D1E2F] font-bold text-sm border-2 border-[#E3CFD8] btn-tactile-cream cursor-pointer"
                >
                  Hmm... Don&apos;t Renew
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}

        {(stage === 'cancel-1' || stage === 'cancel-2') && (
          <motion.div
            key={stage}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="rounded-[1.75rem] sm:rounded-[2rem] bg-[#FFF8FB] border-2 border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] text-center overflow-hidden"
          >
            <div className="flex justify-center mb-3">
              <CuteSticker
                kind={stage === 'cancel-1' ? 'rain-cloud' : 'love-letter'}
                size={96}
              />
            </div>

            <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FFE066] text-[#2D1E2F] border-2 border-[#2D1E2F] mb-3">
              {CANCEL_STAGES[stage].badge}
            </span>

            <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F] max-w-xl mx-auto">
              {CANCEL_STAGES[stage].title}
            </h2>
            <p className="text-sm sm:text-base text-[#6E5A6F] font-semibold max-w-lg mx-auto mt-2 mb-6">
              {CANCEL_STAGES[stage].subtitle}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <motion.button
                type="button"
                onMouseEnter={() => onHoverMood('excited')}
                onMouseLeave={() => onHoverMood(null)}
                onClick={onActivate}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-[#4ECDC4] hover:bg-[#3FC1B8] text-[#172A2B] font-display font-bold text-lg border-2 border-[#2D1E2F] btn-tactile-mint cursor-pointer"
              >
                {CANCEL_STAGES[stage].keepButton}
              </motion.button>

              <motion.button
                type="button"
                animate={{ x: dodgeOffset.x, y: dodgeOffset.y }}
                transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                onMouseEnter={handleCheekyDodge}
                onClick={onAdvanceCancel}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-white hover:bg-[#FFF0F5] text-[#7D687F] text-sm font-bold border-2 border-[#DFC9D4] cursor-pointer"
              >
                {dodgeCount > 0 && stage === 'cancel-2'
                  ? 'Okay okay, click to pause 🥺'
                  : CANCEL_STAGES[stage].leaveButton}
              </motion.button>
            </div>
          </motion.div>
        )}

        {stage === 'paused' && (
          <motion.div
            key="paused"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-[1.75rem] sm:rounded-[2rem] bg-gradient-to-b from-[#F4F7FF] to-[#FFF9FC] border-2 border-[#2D1E2F] p-5 sm:p-9 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] text-center overflow-hidden"
          >
            <div className="flex justify-center gap-3 mb-3">
              <CuteSticker kind="rain-cloud" size={88} />
            </div>

            <span className="inline-block font-mono text-xs font-bold px-3 py-1 rounded-full bg-[#DCE6FF] text-[#354B8C] border border-[#AFC2FF] mb-3">
              STATUS: TEMPORARILY ON PAUSE (DRAMATIC MODE)
            </span>

            <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F]">
              Friendship Subscription Paused... 🥺
            </h2>
            <p className="text-sm sm:text-base font-semibold text-[#6E5A6F] max-w-lg mx-auto mt-2 mb-6">
              We&apos;ve safely saved all your inside jokes and snack credits in cold
              storage. Whenever you miss chaotic memes &amp; top-tier loyalty, one tap
              brings everything back!
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <motion.button
                type="button"
                onClick={onActivate}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white font-display font-bold text-lg border-2 border-[#2D1E2F] btn-tactile-pink cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5" />
                Oops! Reactivate BestiePass™
              </motion.button>

              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-white hover:bg-[#F8F3F6] text-[#5C495E] font-bold text-sm border-2 border-[#DFC9D4] cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Back to Plans
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
