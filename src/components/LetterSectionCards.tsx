import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Heart, ScrollText, Sparkles } from 'lucide-react'
import {
  LETTER_PS,
  LETTER_ROLES,
  LETTER_RULE,
  PROMISE_PARAGRAPHS,
  RENEWAL_LETTER_PARAGRAPHS,
  SPECIAL_PRIVILEGES,
  TERMS_AND_CONDITIONS,
} from '../data/letter'
import { CuteSticker } from './Stickers'

const LETTER_STEPS = [
  { id: 0, label: 'Part 1 · The Verdict' },
  { id: 1, label: 'Part 2 · Pure Madness' },
  { id: 2, label: 'Part 3 · 2027 Rule' },
]

export function RenewalLetterCard() {
  const [step, setStep] = useState(0)

  return (
    <section className="w-full min-h-[500px] md:min-h-[390px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
      <div>
        {/* Header + Step Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6]">
            💌 Renewal Letter – 2027
          </span>

          <div className="flex items-center gap-1.5">
            {LETTER_STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border-2 cursor-pointer transition-colors ${
                  step === s.id
                    ? 'bg-[#2D1E2F] text-white border-[#2D1E2F]'
                    : 'bg-white text-[#2D1E2F] border-[#E6CFD9] hover:bg-[#FFF4F8]'
                }`}
              >
                {s.id + 1}/3
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#2D1E2F] leading-tight">
              Dear Future Advocate Kuchupuchu, ⚖️💗
            </h2>
            <p className="text-xs sm:text-sm font-extrabold text-[#FF6B8B]">
              Happy New Year! 🎀 · {LETTER_STEPS[step].label}
            </p>
          </div>
          <div className="shrink-0 hidden sm:block">
            <CuteSticker kind="love-letter" size={46} interactive={false} />
          </div>
        </div>
      </div>

      {/* Step Content */}
      <div className="my-auto">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="letter-0"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              <div className="flex flex-wrap gap-1.5">
                {LETTER_ROLES.map((role) => (
                  <span
                    key={role.label}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF4F8] border border-[#FFD2E0] text-[11px] sm:text-xs font-extrabold text-[#2D1E2F]"
                  >
                    <span>{role.emoji}</span>
                    <span>{role.label}</span>
                  </span>
                ))}
              </div>
              <div className="rounded-2xl bg-white border-2 border-[#EFE0E8] p-4 space-y-2.5 text-xs sm:text-sm font-semibold text-[#3F2D42] leading-relaxed">
                <p>{RENEWAL_LETTER_PARAGRAPHS[0]}</p>
                <p>{RENEWAL_LETTER_PARAGRAPHS[1]}</p>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="letter-1"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl bg-white border-2 border-[#EFE0E8] p-4 space-y-3 text-xs sm:text-sm font-semibold text-[#3F2D42] leading-relaxed"
            >
              <p>{RENEWAL_LETTER_PARAGRAPHS[2]}</p>
              <p>{RENEWAL_LETTER_PARAGRAPHS[3]}</p>
              <div className="rounded-xl bg-[#FFF6D6] border border-[#FFE082] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-[#6B4B00]">
                {LETTER_RULE}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="letter-2"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              <div className="rounded-2xl bg-white border-2 border-[#EFE0E8] p-4 space-y-2 text-xs sm:text-sm font-semibold text-[#3F2D42] leading-relaxed">
                <p>{RENEWAL_LETTER_PARAGRAPHS[4]}</p>
                <p>{RENEWAL_LETTER_PARAGRAPHS[5]}</p>
                <div className="pt-2 border-t border-dashed border-[#E6CFD9] text-xs font-bold text-[#2D1E2F]">
                  <p>
                    With lots of affection,{' '}
                    <span className="text-[#FF6B8B] font-extrabold">
                      Your officially appointed Trouble Department
                    </span>{' '}
                    — whose resignation from your friendship is never going to be
                    approved! 🫶
                  </p>
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFF4F8] border border-[#FFC4D6] px-3.5 py-2.5 text-[11px] sm:text-xs font-semibold text-[#4D384F]">
                {LETTER_PS}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Step Footer Navigation */}
      <div className="mt-4 pt-3 border-t border-[#EDE0E7] flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFF4F8] disabled:opacity-40 disabled:cursor-not-allowed text-[#2D1E2F] text-xs font-extrabold border-2 border-[#E6CFD9] cursor-pointer inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>

        <span className="text-[11px] sm:text-xs font-mono font-bold text-[#7D687F]">
          Page {step + 1} of 3
        </span>

        {step < 2 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(2, s + 1))}
            className="px-3.5 py-2 rounded-xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer inline-flex items-center gap-1 shadow-xs"
          >
            Read Next <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setStep(0)}
            className="px-3.5 py-2 rounded-xl bg-[#D9FBF2] hover:bg-[#C2F5E7] text-[#176E63] text-xs font-extrabold border-2 border-[#2B9D8F] cursor-pointer"
          >
            Replay Letter 💌
          </button>
        )}
      </div>
    </section>
  )
}

export function PrivilegesCard() {
  return (
    <section className="w-full min-h-[500px] md:min-h-[390px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-white border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6]">
            <Heart className="w-3.5 h-3.5 fill-current" /> VIP Benefits Included
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F] mt-2">
            ❤️ Special Friendship Privileges
          </h2>
        </div>
        <CuteSticker kind="disco-heart" size={50} interactive={false} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 my-auto">
        {SPECIAL_PRIVILEGES.map((item) => (
          <div
            key={item.title}
            className="flex items-center gap-3 rounded-2xl bg-[#FFF8FB] border-2 border-[#F4D8E3] px-4 py-3.5 shadow-xs"
          >
            <span className="text-2xl leading-none shrink-0">{item.emoji}</span>
            <span className="text-sm font-extrabold text-[#2D1E2F] leading-snug">
              {item.title}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

const TERMS_STEPS = [
  { id: 0, label: '1–5', title: 'Bakbak & Poems', start: 0, end: 5 },
  { id: 1, label: '6–10', title: 'Memes & Kailash', start: 5, end: 10 },
  { id: 2, label: '11–15', title: 'VIP Promises', start: 10, end: 15 },
]

export function TermsConditionsCard() {
  const [step, setStep] = useState(0)
  const [smiled, setSmiled] = useState(true)

  const currentBatch = TERMS_STEPS[step]
  const visibleTerms = TERMS_AND_CONDITIONS.slice(
    currentBatch.start,
    currentBatch.end
  )

  return (
    <section className="w-full min-h-[500px] md:min-h-[390px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#354B8C] bg-[#EEF1FF] px-3 py-1 rounded-full border border-[#C3CEFF]">
            <ScrollText className="w-3.5 h-3.5" /> Terms · {currentBatch.title}
          </span>

          <div className="flex items-center gap-1.5">
            {TERMS_STEPS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStep(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border-2 cursor-pointer transition-colors ${
                  step === tab.id
                    ? 'bg-[#2D1E2F] text-white border-[#2D1E2F]'
                    : 'bg-white text-[#2D1E2F] border-[#E6CFD9] hover:bg-[#FFF4F8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-[#2D1E2F] leading-tight">
          📜 Terms &amp; Conditions
        </h2>
        <p className="text-xs font-semibold text-[#6E5A6F] mb-3">
          Your smile while reading is part of the agreement! 😂
        </p>
      </div>

      {/* Fixed 5-clause view per step to preserve uniform card height */}
      <div className="my-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-1.5 sm:gap-2"
          >
            {visibleTerms.map((clause) => (
              <div
                key={clause.number}
                className="flex items-start gap-2.5 rounded-xl bg-white border border-[#EDE0E7] px-3 py-2"
              >
                <span className="w-5 h-5 rounded-full bg-[#FFE8F0] border border-[#FFC4D6] text-[#D9466A] text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {clause.number}
                </span>
                <p className="text-xs sm:text-[13px] font-semibold text-[#3F2D42] leading-snug">
                  {clause.text}
                </p>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Navigation + Smile Agree (single row on mobile & desktop) */}
      <div className="mt-3 pt-3 border-t border-[#EDE0E7] flex items-center justify-between gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setSmiled((s) => !s)}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border-2 text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            smiled
              ? 'bg-[#D9FBF2] border-[#2B9D8F] text-[#176E63]'
              : 'bg-white border-[#E6CFD9] text-[#6E5A6F]'
          }`}
        >
          <span
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-md flex items-center justify-center border shrink-0 ${
              smiled
                ? 'bg-[#2B9D8F] border-[#2B9D8F] text-white'
                : 'bg-white border-[#C8B2BF]'
            }`}
          >
            {smiled && <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />}
          </span>
          <span>Smiling &amp; Agree 😊</span>
        </button>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            disabled={step === 0}
            aria-label="Previous clauses"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-[#FFF4F8] disabled:opacity-40 disabled:cursor-not-allowed text-[#2D1E2F] text-[11px] sm:text-xs font-extrabold border-2 border-[#E6CFD9] cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <button
            type="button"
            onClick={() => setStep((s) => (s + 1) % TERMS_STEPS.length)}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#FFF3CD] hover:bg-[#FFE8A3] text-[#6B4B00] text-[11px] sm:text-xs font-extrabold border-2 border-[#FFD166] cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
          >
            {step < 2 ? (
              <>
                Next<span className="hidden sm:inline"> 5</span>
              </>
            ) : (
              '1–5'
            )}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  )
}

export function PromiseCard() {
  return (
    <section className="w-full min-h-[500px] md:min-h-[390px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-gradient-to-br from-[#FFF8FB] via-[#FFFFFF] to-[#F3FFFC] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#2B9D8F] bg-[#E3FAF4] px-3 py-1 rounded-full border border-[#A6EBDC]">
            <Sparkles className="w-3.5 h-3.5" /> From Trouble Department
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F] mt-1.5">
            🌷 One Last Little Promise
          </h2>
        </div>
        <CuteSticker kind="sparkle-cat" size={52} interactive={false} />
      </div>

      <div className="space-y-2 text-xs sm:text-sm font-semibold text-[#3F2D42] leading-relaxed my-auto">
        {PROMISE_PARAGRAPHS.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        <div className="rounded-2xl bg-[#FFF6D6] border border-[#FFE082] px-4 py-2.5 text-[11px] sm:text-xs font-bold text-[#6B4B00]">
          By selecting any plan, you agree to tolerate one exceptionally talkative,
          occasionally dramatic, poetry-writing human for an indefinite period.
        </div>

        <div className="rounded-2xl bg-[#2D1E2F] text-white px-4 py-3 text-center font-display font-bold text-sm sm:text-lg tracking-wide">
          Happy Friendship Renewal 2027, Kuchupuchu! 🎀
        </div>
      </div>
    </section>
  )
}
