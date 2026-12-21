import { useState } from 'react'
import confetti from 'canvas-confetti'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Eraser,
  Loader2,
  Mail,
  PenLine,
  Pencil,
  RefreshCw,
  Send,
} from 'lucide-react'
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

interface StoredLetterState {
  letter: string
  sent: boolean
  sentCount: number
}

function loadSavedLetterState(): StoredLetterState {
  if (typeof window === 'undefined') {
    return { letter: '', sent: false, sentCount: 0 }
  }
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return { letter: '', sent: false, sentCount: 0 }
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as Partial<StoredLetterState>
      return {
        letter: typeof parsed.letter === 'string' ? parsed.letter : '',
        sent: parsed.sent === true,
        sentCount: typeof parsed.sentCount === 'number' ? parsed.sentCount : 0,
      }
    }
    return { letter: raw, sent: false, sentCount: 0 }
  } catch {
    return { letter: '', sent: false, sentCount: 0 }
  }
}

function persistLetterState(state: StoredLetterState) {
  if (typeof window === 'undefined') return
  try {
    if (state.letter || state.sent) {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state))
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
  const [initialState] = useState<StoredLetterState>(() => loadSavedLetterState())
  const [letter, setLetter] = useState<string>(initialState.letter)
  const [hasSentLetter, setHasSentLetter] = useState<boolean>(
    initialState.sent && initialState.letter.trim().length > 0
  )
  const [sentCount, setSentCount] = useState<number>(initialState.sentCount)
  const [limitReachedNotice, setLimitReachedNotice] = useState(false)
  const [deliveryState, setDeliveryState] = useState<EmailDeliveryState>(() =>
    initialState.sent && initialState.letter.trim().length > 0
      ? {
          status: 'sent',
          message: `Sealed & delivered straight to ${senderName}'s inbox! 💌`,
        }
      : { status: 'idle', message: '' }
  )

  const wordCount = countWords(letter)
  const isNearLimit = wordCount >= MAX_WORDS - 250
  const isSending = deliveryState.status === 'sending'
  const canSend = wordCount > 0 && !isSending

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
    setHasSentLetter(false)
    persistLetterState({ letter: text, sent: false, sentCount })
    setLimitReachedNotice(clamped)
    if (deliveryState.status !== 'idle') {
      setDeliveryState({ status: 'idle', message: '' })
    }
  }

  const handleEditExisting = () => {
    setHasSentLetter(false)
    persistLetterState({ letter, sent: false, sentCount })
    setDeliveryState({ status: 'idle', message: '' })
  }

  const handleStartNewLetter = () => {
    setLetter('')
    setHasSentLetter(false)
    setSentCount(0)
    persistLetterState({ letter: '', sent: false, sentCount: 0 })
    setLimitReachedNotice(false)
    setDeliveryState({ status: 'idle', message: '' })
  }

  const handleSendLetter = async () => {
    if (!letter.trim() || isSending) return

    setDeliveryState({
      status: 'sending',
      message: hasSentLetter
        ? `Sending another copy to ${senderName}'s inbox...`
        : `Delivering your letter to ${senderName}'s inbox...`,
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
      const nextCount = sentCount + 1
      setHasSentLetter(true)
      setSentCount(nextCount)
      persistLetterState({ letter, sent: true, sentCount: nextCount })
      onLetterSent?.(
        nextCount > 1
          ? `Sent again to ${senderName}'s email! 💌✨`
          : `Letter delivered straight to ${senderName}'s email! 💌`
      )
      confetti({
        particleCount: 45,
        spread: 65,
        origin: { y: 0.7 },
        colors: ['#FF6B8B', '#FFD166', '#4ECDC4', '#A78BFA'],
      })
    }
  }

  return (
    <section className="w-full min-h-[520px] md:min-h-[400px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6]">
              <PenLine className="w-3.5 h-3.5" /> Letter For {senderName}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-[#2D1E2F] leading-tight">
            {hasSentLetter
              ? `Letter Sealed & Delivered to ${senderName}! 💌`
              : `Want to Write a Letter Back to ${senderName}? 💌`}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[#5C495E]">
            {hasSentLetter
              ? `Your message made ${senderName}'s day — resend anytime or write another note! 💖`
              : `If you send even a tiny note, ${senderName} will be super happy! 🥹💖`}
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-center">
          <CuteSticker
            kind="mochi"
            mood={hasSentLetter ? 'celebrating' : wordCount > 0 ? 'excited' : 'hopeful'}
            size={48}
            className="sm:!w-[58px] sm:!h-[58px]"
          />
        </div>
      </div>

      {/* Upgraded Post-Send Card Design */}
      {hasSentLetter ? (
        <div className="relative overflow-hidden rounded-2xl border-2 border-[#2D1E2F] bg-gradient-to-br from-[#FFF4F8] via-[#FFFFFF] to-[#EAFCF7] p-4 sm:p-5 space-y-3.5">
          <div className="holo-sheen pointer-events-none absolute inset-0 opacity-45" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <CuteSticker kind="love-letter" size={32} />
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9FBF2] border border-[#2B9D8F] text-[#176E63] text-[11px] font-extrabold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {sentCount > 1
                    ? `Delivered (${sentCount}× sent)`
                    : 'Delivered to Inbox'}
                </span>
              </div>
            </div>

            <span className="text-[11px] font-bold text-[#7D687F] truncate">
              To: <span className="text-[#2D1E2F]">{ownerEmail}</span>
            </span>
          </div>

          {/* Stationery Letter Preview */}
          <div
            data-lenis-prevent
            className="relative z-10 min-h-[12rem] sm:min-h-[9rem] max-h-56 sm:max-h-48 overflow-y-auto rounded-2xl bg-white/95 border-2 border-dashed border-[#E6C7D6] p-3.5 sm:p-4 space-y-2 shadow-2xs flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#D9466A]">
              <span>Dear {senderName},</span>
              <span className="font-mono text-[#8B738E] text-[10px]">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#2D1E2F] leading-relaxed whitespace-pre-wrap break-words">
              {letter.trim()}
            </p>
            <p className="text-right text-[11px] font-extrabold text-[#6E5A6F] pt-1">
              — {friendName} 💖
            </p>
          </div>

          {(deliveryState.status === 'error' ||
            deliveryState.status === 'not_configured') && (
            <div className="relative z-10 rounded-xl bg-[#FFF6E5] border border-[#FDBA74] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#9A3412]">
              <span>{deliveryState.message}</span>
              <a
                href={mailtoUrl}
                className="px-3 py-1 rounded-lg bg-[#2D1E2F] text-white text-[11px] font-extrabold inline-flex items-center gap-1"
              >
                <Mail className="w-3 h-3" /> Open Email App
              </a>
            </div>
          )}

          {/* Actions: Send Again + Edit + Write New Letter */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 pt-0.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <motion.button
                type="button"
                disabled={isSending}
                whileHover={!isSending ? { scale: 1.03, y: -1 } : undefined}
                whileTap={!isSending ? { scale: 0.97 } : undefined}
                onClick={() => {
                  void handleSendLetter()
                }}
                className="px-4 py-2.5 rounded-xl bg-[#FF6B8B] hover:bg-[#FF577B] disabled:opacity-60 text-white font-display font-bold text-sm border-2 border-[#2D1E2F] btn-tactile-pink cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {isSending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Sending Again...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" /> Send Again
                  </>
                )}
              </motion.button>

              <button
                type="button"
                disabled={isSending}
                onClick={handleEditExisting}
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FFF4F8] text-[#2D1E2F] text-xs font-extrabold border-2 border-[#E6CFD9] cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5 text-[#D9466A]" /> Edit Letter
              </button>
            </div>

            <button
              type="button"
              disabled={isSending}
              onClick={handleStartNewLetter}
              className="px-3.5 py-2.5 rounded-xl bg-[#EAFCF7] hover:bg-[#D5F7ED] text-[#176E63] text-xs font-extrabold border-2 border-[#4ECDC4] cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <PenLine className="w-3.5 h-3.5" /> Write New Letter
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <label htmlFor="bestie-reply-letter" className="sr-only">
              Write an optional letter to {senderName} (max 3,000 words)
            </label>
            <div className="relative">
              <span
                aria-live="polite"
                className={`pointer-events-none absolute top-2 right-2.5 z-10 font-mono text-[9.5px] sm:text-[10px] font-extrabold px-1.5 py-0.5 rounded-md border ${
                  limitReachedNotice || wordCount >= MAX_WORDS
                    ? 'bg-[#FFE4E8] border-[#FF4D6D] text-[#B91C1C]'
                    : isNearLimit
                      ? 'bg-[#FFF3CD] border-[#FDBA74] text-[#9A3412]'
                      : 'bg-[#FFF8FB]/95 border-[#EFE0E8] text-[#8B738E]'
                }`}
              >
                {wordCount.toLocaleString()} / {MAX_WORDS.toLocaleString()}
              </span>
              <textarea
                id="bestie-reply-letter"
                data-lenis-prevent
                value={letter}
                onChange={(e) => handleChangeLetter(e.target.value)}
                placeholder={`Dear ${senderName},\n\nWrite whatever makes you smile ✨`}
                className="w-full h-56 sm:h-48 overflow-y-auto resize-none rounded-2xl border-2 border-[#E6CFD9] focus:border-[#FF6B8B] bg-[#FFFDFB] pt-7 px-3.5 sm:px-4 pb-3.5 text-xs sm:text-sm font-semibold text-[#2D1E2F] leading-relaxed outline-none shadow-inner transition-colors"
              />
            </div>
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
              {letter.length > 0 && !isSending && (
                <button
                  type="button"
                  onClick={handleStartNewLetter}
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
                {isSending ? (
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
