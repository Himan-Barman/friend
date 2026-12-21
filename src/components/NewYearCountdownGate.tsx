import { Fragment } from 'react'
import { motion } from 'framer-motion'
import { Clock, Eye, Lock, Sparkles } from 'lucide-react'
import { getCountdownParts } from '../services/newYearClock'
import { CuteSticker, MochiMascotSticker } from './Stickers'

function padTwo(value: number): string {
  return String(value).padStart(2, '0')
}

interface NewYearCountdownGateProps {
  friendName: string
  senderName: string
  remainingMs: number
  serverSynced: boolean
  verifyingTime?: boolean
  allowDevBypass?: boolean
  onDevBypass?: () => void
}

export function NewYearCountdownGate({
  friendName,
  senderName,
  remainingMs,
  serverSynced,
  verifyingTime = false,
  allowDevBypass = false,
  onDevBypass,
}: NewYearCountdownGateProps) {
  const { days, hours, minutes, seconds } = getCountdownParts(remainingMs)
  const isFinalMinute = remainingMs > 0 && remainingMs <= 60_000

  const units = [
    { label: 'Days', value: padTwo(days), accent: 'bg-[#FFE8F0] text-[#D9466A] border-[#FFC2D4]' },
    { label: 'Hours', value: padTwo(hours), accent: 'bg-[#E3FAF4] text-[#176E63] border-[#A6EBDC]' },
    { label: 'Minutes', value: padTwo(minutes), accent: 'bg-[#FFF3CD] text-[#9A6800] border-[#FFE082]' },
    { label: 'Seconds', value: padTwo(seconds), accent: 'bg-[#F2EDFF] text-[#5B4794] border-[#D7CCFF]' },
  ]

  return (
    <div
      className="min-h-dvh w-full flex flex-col items-center justify-center p-4 sm:p-6 bg-[#FFF9F5] select-none overflow-hidden relative"
      style={{
        backgroundImage:
          'radial-gradient(circle at 14% 18%, rgba(255, 182, 193, 0.34) 0%, transparent 40%), radial-gradient(circle at 86% 82%, rgba(168, 230, 207, 0.32) 0%, transparent 40%), radial-gradient(rgba(255, 107, 139, 0.13) 1.25px, transparent 1.25px)',
        backgroundSize: '100% 100%, 100% 100%, 24px 24px',
      }}
    >
      {/* Floating ambient celebration accents */}
      <motion.span
        aria-hidden="true"
        animate={{ y: [-7, 7, -7], rotate: [-6, 6, -6] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[10%] left-[10%] text-2xl sm:text-3xl pointer-events-none opacity-80"
      >
        🎆
      </motion.span>
      <motion.span
        aria-hidden="true"
        animate={{ y: [7, -8, 7], rotate: [6, -6, 6] }}
        transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-[12%] right-[10%] text-2xl sm:text-3xl pointer-events-none opacity-80"
      >
        ✨
      </motion.span>

      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-2xl rounded-[2rem] sm:rounded-[2.5rem] bg-white border-[3px] border-[#2D1E2F] p-5 sm:p-9 shadow-[0_10px_0_#2D1E2F] text-center overflow-hidden space-y-5 sm:space-y-6"
      >
        <div className="holo-sheen pointer-events-none absolute inset-0 opacity-45" />

        {/* Top Lock Status Badge */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFE8F0] border-2 border-[#2D1E2F] shadow-[0_3px_0_#2D1E2F] text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A]">
            <Lock className="w-3.5 h-3.5" /> Opens 01.01.2027 · 00:00
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F6F2FF] border border-[#D9CCFF] text-[11px] font-bold text-[#5B4794]">
            <Sparkles className="w-3 h-3" /> From {senderName}
          </span>
        </div>

        {/* Mascot + Envelope Centerpiece */}
        <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-4">
          <div className="rounded-full bg-gradient-to-b from-[#FFF1F6] to-[#E6FAF5] border-2 border-dashed border-[#E6C5D3] p-2">
            <MochiMascotSticker
              mood={isFinalMinute ? 'excited' : 'hopeful'}
              size={84}
              className="sm:!w-[104px] sm:!h-[104px]"
            />
          </div>
          <CuteSticker kind="love-letter" size={64} className="sm:!w-[76px] sm:!h-[76px]" />
        </div>

        {/* Headline & Explanation */}
        <div className="relative z-10 space-y-1.5">
          <h1 className="text-2xl sm:text-4xl font-bold font-display text-[#2D1E2F] leading-tight">
            {verifyingTime
              ? 'Checking New Year Clock... ✨'
              : `Hold On, ${friendName}! Surprise Unlocks at Midnight! 🎆`}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#6E5A6F] max-w-md mx-auto">
            Your BestiePass™ 2027 portal is sealed until{' '}
            <span className="text-[#2D1E2F] font-extrabold">
              1 January 2027, 00:00:00
            </span>
            . Come back when the countdown hits zero! 💖
          </p>
        </div>

        {/* Day : Hour : Minute : Seconds Counter */}
        {!verifyingTime && (
          <div
            aria-label={`Countdown: ${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds`}
            className="relative z-10 flex items-center justify-center gap-1 sm:gap-2"
          >
            {units.map((unit, idx) => (
              <Fragment key={unit.label}>
                <div className="flex-1 max-w-[76px] sm:max-w-[110px] rounded-2xl bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] px-1.5 py-2.5 sm:px-4 sm:py-4 shadow-[0_5px_0_#2D1E2F] flex flex-col items-center">
                  <motion.span
                    key={unit.label === 'Seconds' ? `sec-${unit.value}` : unit.value}
                    initial={unit.label === 'Seconds' ? { scale: 1.07 } : false}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.16 }}
                    className="font-mono font-extrabold text-2xl sm:text-5xl text-[#2D1E2F] tabular-nums leading-none"
                  >
                    {unit.value}
                  </motion.span>
                  <span
                    className={`mt-1.5 sm:mt-2 px-1.5 sm:px-2 py-0.5 rounded-full border text-[8.5px] sm:text-[11px] font-extrabold uppercase tracking-wider ${unit.accent}`}
                  >
                    {unit.label}
                  </span>
                </div>

                {idx < units.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="font-mono font-extrabold text-lg sm:text-4xl text-[#FF6B8B] -mt-4 sm:-mt-5 shrink-0"
                  >
                    :
                  </span>
                )}
              </Fragment>
            ))}
          </div>
        )}

        {/* Sync Info & Optional Dev-Only Preview Button */}
        <div className="relative z-10 pt-1 flex flex-col items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#8B738E]">
            <Clock className="w-3.5 h-3.5 text-[#FF6B8B]" />
            <span>
              {serverSynced
                ? 'Synced with live server time · Auto-opens at 00:00'
                : 'Counting down to 01/01/2027 00:00 IST · Auto-opens at 00:00'}
            </span>
          </div>

          {allowDevBypass && onDevBypass && (
            <button
              type="button"
              onClick={onDevBypass}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F2FF] hover:bg-[#EAE1FF] text-[#5B4794] border border-[#D7CCFF] text-[11px] font-extrabold cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview Website (Local Dev Only)
            </button>
          )}
        </div>
      </motion.section>
    </div>
  )
}
