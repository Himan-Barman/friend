import { useState } from 'react'
import confetti from 'canvas-confetti'
import { motion } from 'framer-motion'
import { CheckCircle2, Eraser, Loader2, Mail, PenLine, Send } from 'lucide-react'
import {
  buildPersonalLetterMailtoUrl,
  sendPersonalLetterEmail,
} from '../services/emailService'
import type { EmailDeliveryState } from '../types/friendship'
import { CuteSticker } from './Stickers'

const MAX_WORDS = 3000
const DRAFT_STORAGE_KEY = 'bestiepass_reply_letter_draft_v1'

interface WriteLetterCardProps {
  friendName: string
  friendEmail: string
  senderName: string
  ownerEmail: string
  planName: string
  passCode: string
  onLetterSent?: (message: string) => void
}

function loadSavedDraft(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(DRAFT_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function persistDraft(text: string) {
  if (typeof window === 'undefined') return
  try {
    if (text) {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, text)
    } else {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

function clampToWordLimit(
  rawText: string,
  limit: number
): { text: string; clamped: boolean } {
  let words = 0
  let inWord = false

  for (let i = 0; i < rawText.length; i += 1) {
    const isSpace = /\s/.test(rawText[i])
    if (!isSpace && !inWord) {
      words += 1
      if (words > limit) {
        return { text: rawText.slice(0, i).trimEnd(), clamped: true }
      }
      inWord = true
    } else if (isSpace && inWord) {
      inWord = false
    }
  }

  return { text: rawText, clamped: false }
}

export function WriteLetterCard({
  friendName,
  friendEmail,
  senderName,
  ownerEmail,
  planName,
  passCode,
  onLetterSent,
}: WriteLetterCardProps) {
  const [letter, setLetter] = useState<string>(() => loadSavedDraft())
  const [limitReachedNotice, setLimitReachedNotice] = useState(false)
  const [deliveryState, setDeliveryState] = useState<EmailDeliveryState>({
    status: 'idle',
    message: '',
  })

  const wordCount = countWords(letter)
  const isNearLimit = wordCount >= MAX_WORDS - 250
  const canSend = wordCount > 0 && deliveryState.status !== 'sending'

  const mailtoUrl = buildPersonalLetterMailtoUrl({
    letter,
    wordCount,
    friendName,
    friendEmail,
    senderName,
    ownerEmail,
    planName,
    passId: passCode,
  })

  const handleChangeLetter = (nextRaw: string) => {
    const { text, clamped } = clampToWordLimit(nextRaw, MAX_WORDS)
    setLetter(text)
    persistDraft(text)
    setLimitReachedNotice(clamped)
    if (deliveryState.status !== 'idle') {
      setDeliveryState({ status: 'idle', message: '' })
    }
  }

  const handleClearDraft = () => {
    setLetter('')
    persistDraft('')
    setLimitReachedNotice(false)
    setDeliveryState({ status: 'idle', message: '' })
  }

  const handleSendLetter = async () => {
    if (!letter.trim() || deliveryState.status === 'sending') return

    setDeliveryState({
      status: 'sending',
      message: `Delivering your letter to ${senderName}'s inbox...`,
    })

    const result = await sendPersonalLetterEmail({
      letter,
      wordCount,
      friendName,
      friendEmail,
      senderName,
      ownerEmail,
      planName,
      passId: passCode,
    })

    setDeliveryState(result)

    if (result.status === 'sent') {
      persistDraft('')
      onLetterSent?.(`Letter delivered straight to ${senderName}'s email! 💌`)
      confetti({
        particleCount: 45,
        spread: 65,
        origin: { y: 0.7 },
        colors: ['#FF6B8B', '#FFD166', '#4ECDC4', '#A78BFA'],
      })
    }
  }

  return (
    <section className="w-full flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6]">
              <PenLine className="w-3.5 h-3.5" /> Optional Letter For {senderName}
            </span>
            <span
              className={`font-mono text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${
                limitReachedNotice || wordCount >= MAX_WORDS
                  ? 'bg-[#FFE4E8] border-[#FF4D6D] text-[#B91C1C]'
                  : isNearLimit
                    ? 'bg-[#FFF3CD] border-[#FDBA74] text-[#9A3412]'
                    : 'bg-[#F6F2FF] border-[#D9CCFF] text-[#5B4794]'
              }`}
            >
              {wordCount.toLocaleString()} / {MAX_WORDS.toLocaleString()} words
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-[#2D1E2F] leading-tight">
            Want to Write a Letter Back to {senderName}? 💌
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[#5C495E]">
            Totally optional — write a note, memory, or roast (up to 3,000 words) and
            hit send to deliver it straight to {senderName}&apos;s email!
          </p>
        </div>

        <div className="shrink-0 hidden sm:block">
          <CuteSticker kind="love-letter" size={54} />
        </div>
      </div>

      {/* Letter Stationery Body */}
      {deliveryState.status === 'sent' ? (
        <div className="rounded-2xl bg-[#EAFCF7] border-2 border-[#4ECDC4] p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#176E63] shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <p className="text-sm sm:text-base font-extrabold text-[#176E63]">
                {deliveryState.message}
              </p>
              <p className="text-xs font-semibold text-[#245952] line-clamp-3 italic bg-white/80 rounded-xl border border-[#BFEFE4] px-3 py-2">
                &ldquo;{letter.trim()}&rdquo;
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleClearDraft}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F3FFFC] text-[#176E63] text-xs font-extrabold border-2 border-[#4ECDC4] cursor-pointer"
            >
              Write Another Letter ✍️
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <label htmlFor="bestie-reply-letter" className="sr-only">
              Write an optional letter to {senderName} (max 3,000 words)
            </label>
            <textarea
              id="bestie-reply-letter"
              data-lenis-prevent
              value={letter}
              onChange={(e) => handleChangeLetter(e.target.value)}
              placeholder={`Dear ${senderName},\n\nWrite whatever you want to say here — completely optional, up to 3,000 words ✨`}
              className="w-full h-40 sm:h-48 overflow-y-auto resize-none rounded-2xl border-2 border-[#E6CFD9] focus:border-[#FF6B8B] bg-[#FFFDFB] p-3.5 sm:p-4 text-xs sm:text-sm font-semibold text-[#2D1E2F] leading-relaxed outline-none shadow-inner transition-colors"
            />
            {limitReachedNotice && (
              <p className="text-xs font-extrabold text-[#D90429]">
                Word limit reached (3,000 words max) — extra text was trimmed cleanly!
              </p>
            )}
          </div>

          {(deliveryState.status === 'error' ||
            deliveryState.status === 'not_configured') && (
            <div className="rounded-2xl bg-[#FFF6E5] border-2 border-[#FDBA74] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[#9A3412]">
              <p className="text-xs font-bold">{deliveryState.message}</p>
              <a
                href={mailtoUrl}
                className="px-3.5 py-2 rounded-xl bg-[#2D1E2F] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-[#3F2C42] shrink-0"
              >
                <Mail className="w-3.5 h-3.5" /> Open Letter in Email App
              </a>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
            <span className="text-[11px] font-bold text-[#8B738E]">
              {wordCount === 0
                ? 'Skip anytime — or leave a sweet note 💖'
                : `Sends directly to ${ownerEmail}`}
            </span>

            <div className="flex items-center gap-2 ml-auto">
              {letter.length > 0 && deliveryState.status !== 'sending' && (
                <button
                  type="button"
                  onClick={handleClearDraft}
                  className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FFF4F8] text-[#6E5A6F] text-xs font-extrabold border-2 border-[#E6CFD9] cursor-pointer inline-flex items-center gap-1"
                >
                  <Eraser className="w-3.5 h-3.5" /> Clear
                </button>
              )}

              <motion.button
                type="button"
                disabled={!canSend}
                whileHover={canSend ? { scale: 1.03, y: -1 } : undefined}
                whileTap={canSend ? { scale: 0.97 } : undefined}
                onClick={() => {
                  void handleSendLetter()
                }}
                className={`px-5 py-2.5 rounded-xl font-display font-bold text-sm border-2 border-[#2D1E2F] inline-flex items-center gap-2 transition-all ${
                  canSend
                    ? 'bg-[#FF6B8B] hover:bg-[#FF577B] text-white btn-tactile-pink cursor-pointer'
                    : 'bg-[#F3EBF0] text-[#9E879F] border-[#DFD0DA] cursor-not-allowed'
                }`}
              >
                {deliveryState.status === 'sending' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Send to {senderName}
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
