import { Fragment, useState, type RefObject } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Clock, Eye, Flower2, Lock, Sparkles } from 'lucide-react'
import { getCountdownParts } from '../services/newYearClock'
import { CuteSticker, MochiMascotSticker } from './Stickers'
import { BouquetDialog } from './BouquetDialog'
import './NewYearCountdownGate.css'

function padTwo(value: number): string {
  return String(value).padStart(2, '0')
}

interface NewYearCountdownGateProps {
  friendName: string
  senderName: string
  bouquetTimeRef: RefObject<number>
  remainingMs: number
  serverSynced: boolean
  verifyingTime?: boolean
  onEnter: () => void
}

export function NewYearCountdownGate({
  friendName,
  senderName,
  bouquetTimeRef,
  remainingMs,
  serverSynced,
  verifyingTime = false,
  onEnter,
}: NewYearCountdownGateProps) {
  const [bouquetOpen, setBouquetOpen] = useState(false)
  const { days, hours, minutes, seconds } = getCountdownParts(remainingMs)
  const isFinalMinute = remainingMs > 0 && remainingMs <= 60_000

  const units = [
    { label: 'Days', value: padTwo(days), accent: 'bg-[#FFE8F0] text-[#D9466A] border-[#FFC2D4]' },
    { label: 'Hrs', value: padTwo(hours), accent: 'bg-[#E3FAF4] text-[#176E63] border-[#A6EBDC]' },
    { label: 'Mins', value: padTwo(minutes), accent: 'bg-[#FFF3CD] text-[#9A6800] border-[#FFE082]' },
    { label: 'Secs', value: padTwo(seconds), accent: 'bg-[#F2EDFF] text-[#5B4794] border-[#D7CCFF]' },
  ]

  return (
    <div
      className="new-year-gate min-h-dvh w-full flex flex-col items-center justify-center p-4 sm:p-6 bg-[#FFF9F5] select-none overflow-hidden relative"
      style={{
        backgroundImage:
          'radial-gradient(circle at 14% 18%, rgba(255, 182, 193, 0.34) 0%, transparent 40%), radial-gradient(circle at 86% 82%, rgba(168, 230, 207, 0.32) 0%, transparent 40%), radial-gradient(rgba(255, 107, 139, 0.13) 1.25px, transparent 1.25px)',
        backgroundSize: '100% 100%, 100% 100%, 24px 24px',
      }}
    >
      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="new-year-card relative grid w-full max-w-xl gap-4 rounded-[2rem] bg-white border-[3px] border-[#2D1E2F] p-5 text-center shadow-[0_10px_0_#2D1E2F] overflow-hidden sm:gap-5 sm:rounded-[2.5rem] sm:p-8"
      >
        <div className="holo-sheen pointer-events-none absolute inset-0 opacity-40" />

        {/* Single-Row Top Status Strip */}
        <div className="new-year-badges relative z-10 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE8F0] border-2 border-[#2D1E2F] shadow-[0_2px_0_#2D1E2F] text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A]">
            <Lock className="w-3 h-3" /> 01.01.2027 · 00:00
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F6F2FF] border border-[#D9CCFF] text-[10px] sm:text-xs font-bold text-[#5B4794]">
            <Sparkles className="w-3 h-3" /> From {senderName}
          </span>
        </div>

        {/* Cohesive Mascot + Sealed Letter Emblem */}
        <div className="new-year-mascot relative z-10 flex justify-center pt-0.5">
          <div className="new-year-emblem relative inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#FFF1F6] to-[#E6FAF5] border-2 border-dashed border-[#E6C5D3] p-2.5 sm:p-3">
            <MochiMascotSticker
              mood={isFinalMinute ? 'excited' : 'hopeful'}
              size={84}
              className="new-year-mochi"
            />
            <div className="absolute -bottom-1 -right-2 rounded-full bg-white border-2 border-[#2D1E2F] p-1 shadow-[0_2px_0_#2D1E2F]">
              <CuteSticker kind="love-letter" size={28} className="new-year-letter" />
            </div>
          </div>
        </div>

        {/* Headline & Explanation */}
        <div className="new-year-message relative z-10 space-y-1.5 px-1">
          <h1 className="text-[22px] sm:text-4xl font-bold font-display text-[#2D1E2F] leading-snug tracking-tight">
            {verifyingTime
              ? 'Checking New Year Clock... ✨'
              : import.meta.env.PROD
                ? `Happy New Year, ${friendName}! ✨`
                : `Hold On, ${friendName}! Unlocks at Midnight ✨`}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#6E5A6F] max-w-md mx-auto leading-relaxed">
            {import.meta.env.PROD ? 'Counting down to ' : 'Your BestiePass™ 2027 surprise is sealed until '}
            <span className="text-[#2D1E2F] font-extrabold">
              Jan 1, 2027 at 00:00
            </span>
            {import.meta.env.PROD ? '. You can enter anytime. 💖' : '. Come back when the countdown hits zero! 💖'}
          </p>
        </div>

        {/* Equal-Width Day : Hour : Minute : Seconds Tray */}
        {!verifyingTime && (
          <div
            aria-label={`Countdown: ${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds`}
            className="new-year-timer relative z-10 rounded-2xl sm:rounded-3xl bg-[#FFF8FB] border border-[#EFE0E8] px-2.5 py-3 sm:px-4 sm:py-4"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 sm:gap-2">
              {units.map((unit, idx) => (
                <Fragment key={unit.label}>
                  <div className="new-year-unit w-full min-w-0 rounded-xl sm:rounded-2xl bg-white border-[2.5px] border-[#2D1E2F] px-1 py-2.5 sm:px-3 sm:py-3.5 shadow-[0_4px_0_#2D1E2F] flex flex-col items-center justify-center">
                    <motion.span
                      key={unit.label === 'Secs' ? `sec-${unit.value}` : unit.value}
                      initial={unit.label === 'Secs' ? { scale: 1.07 } : false}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.16 }}
                      className="font-mono font-extrabold text-[22px] sm:text-4xl text-[#2D1E2F] tabular-nums leading-none"
                    >
                      {unit.value}
                    </motion.span>
                    <span
                      className={`mt-1.5 px-1.5 sm:px-2 py-0.5 rounded-full border text-[8.5px] sm:text-[10.5px] font-extrabold uppercase tracking-wider ${unit.accent}`}
                    >
                      {unit.label}
                    </span>
                  </div>

                  {idx < units.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="font-mono font-extrabold text-base sm:text-3xl text-[#FF6B8B] -mt-3 sm:-mt-4 select-none"
                    >
                      :
                    </span>
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Clock status and local preview controls */}
        <div className="new-year-status relative z-10 pt-0.5 flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8B738E]">
            <Clock className="w-3.5 h-3.5 text-[#FF6B8B] shrink-0" />
            <span>
              {serverSynced
                ? 'Synced with live server time · Auto-opens at 00:00'
                : 'Counting down to 01.01.2027 00:00 IST · Auto-opens'}
            </span>
          </div>

          {import.meta.env.DEV && (
            <div className="new-year-previews">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setBouquetOpen(true)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-[#2D1E2F] bg-[#FFE8F0] px-4 py-2 text-xs font-extrabold text-[#8B294F] shadow-[0_3px_0_#2D1E2F] hover:bg-[#FFD9EA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B23363] cursor-pointer transition-colors"
              >
                <Flower2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Open your moonlit bouquet
              </button>

              <button
                type="button"
                onClick={onEnter}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F2FF] hover:bg-[#EAE1FF] text-[#5B4794] border border-[#D7CCFF] text-[11px] font-extrabold cursor-pointer transition-colors"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Preview Website (Local Dev Only)
              </button>
            </div>
          )}
        </div>
      </motion.section>
      {import.meta.env.PROD && (
        <button
          type="button"
          onClick={onEnter}
          className="btn-tactile-pink mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-[#2D1E2F] bg-[#FFE8F0] px-5 py-2 text-sm font-extrabold text-[#8B294F] hover:bg-[#FFD9EA] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B23363] cursor-pointer"
        >
          Enter BestiePass
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      )}
      {import.meta.env.DEV && bouquetOpen && <BouquetDialog timeRef={bouquetTimeRef} onClose={() => setBouquetOpen(false)} />}
    </div>
  )
}
