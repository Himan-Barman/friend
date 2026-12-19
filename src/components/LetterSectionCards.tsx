import { useEffect, useState } from 'react'
import { useLenis } from 'lenis/react'
import { Check, Heart, ScrollText, Sparkles } from 'lucide-react'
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

export function RenewalLetterCard() {
  return (
    <section className="w-full rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6]">
          💌 The Official Friendship Renewal Letter – 2027
        </span>
        <CuteSticker kind="love-letter" size={44} interactive={false} />
      </div>

      <div className="space-y-2 mb-4">
        <h2 className="text-xl sm:text-3xl font-bold text-[#2D1E2F]">
          Dear Future Advocate Kuchupuchu, ⚖️💗
        </h2>
        <p className="text-sm sm:text-base font-extrabold text-[#FF6B8B]">
          Happy New Year! 🎀
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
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
      </div>

      <div className="rounded-2xl bg-white border-2 border-[#EFE0E8] p-4 sm:p-5 space-y-2.5 text-xs sm:text-sm font-semibold text-[#3F2D42] leading-relaxed">
        {RENEWAL_LETTER_PARAGRAPHS.map((para, i) => (
          <p key={i}>{para}</p>
        ))}

        <div className="rounded-xl bg-[#FFF6D6] border border-[#FFE082] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-[#6B4B00]">
          {LETTER_RULE}
        </div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-dashed border-[#E6CFD9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs sm:text-sm font-bold text-[#2D1E2F] leading-snug">
          <p>With lots of affection,</p>
          <p className="text-[#FF6B8B] font-extrabold">
            Your officially appointed Trouble Department,
          </p>
          <p className="text-[#6E5A6F] text-xs">
            whose resignation from your friendship is never going to be approved! 🫶
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFF4F8] border border-[#FFC4D6] px-3.5 py-2.5 text-[11px] sm:text-xs font-semibold text-[#4D384F] max-w-md">
          {LETTER_PS}
        </div>
      </div>
    </section>
  )
}

export function PrivilegesCard() {
  return (
    <section className="w-full min-h-[480px] md:min-h-[360px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-white border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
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

type TermsPage = '1-5' | '6-10' | '11-15' | 'all'

export function TermsConditionsCard() {
  const [page, setPage] = useState<TermsPage>('1-5')
  const [smiled, setSmiled] = useState(true)
  const lenis = useLenis()

  useEffect(() => {
    if (!lenis) return
    const rafId = window.requestAnimationFrame(() => lenis.resize())
    return () => window.cancelAnimationFrame(rafId)
  }, [lenis, page])

  const visibleTerms =
    page === '1-5'
      ? TERMS_AND_CONDITIONS.slice(0, 5)
      : page === '6-10'
        ? TERMS_AND_CONDITIONS.slice(5, 10)
        : page === '11-15'
          ? TERMS_AND_CONDITIONS.slice(10, 15)
          : TERMS_AND_CONDITIONS

  const tabs: { id: TermsPage; label: string }[] = [
    { id: '1-5', label: 'Clauses 1–5' },
    { id: '6-10', label: 'Clauses 6–10' },
    { id: '11-15', label: 'Clauses 11–15' },
    { id: 'all', label: 'All 15' },
  ]

  return (
    <section className="w-full min-h-[480px] md:min-h-[360px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#354B8C] bg-[#EEF1FF] px-3 py-1 rounded-full border border-[#C3CEFF]">
              <ScrollText className="w-3.5 h-3.5" /> Official Fine Print
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F] mt-1.5">
              📜 Terms &amp; Conditions
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#6E5A6F]">
              Please read carefully. Your smile while reading is part of the agreement! 😂
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPage(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer transition-colors ${
                  page === tab.id
                    ? 'bg-[#2D1E2F] text-white border-[#2D1E2F]'
                    : 'bg-white text-[#2D1E2F] border-[#E6CFD9] hover:bg-[#FFF4F8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid gap-2 mt-3 ${
            page === 'all' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {visibleTerms.map((clause) => (
            <div
              key={clause.number}
              className="flex items-start gap-2.5 rounded-2xl bg-white border border-[#EDE0E7] px-3.5 py-2.5"
            >
              <span className="w-6 h-6 rounded-full bg-[#FFE8F0] border border-[#FFC4D6] text-[#D9466A] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                {clause.number}
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#3F2D42] leading-snug">
                {clause.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#EDE0E7] flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSmiled((s) => !s)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-colors ${
            smiled
              ? 'bg-[#D9FBF2] border-[#2B9D8F] text-[#176E63]'
              : 'bg-white border-[#E6CFD9] text-[#6E5A6F]'
          }`}
        >
          <span
            className={`w-4 h-4 rounded-md flex items-center justify-center border ${
              smiled
                ? 'bg-[#2B9D8F] border-[#2B9D8F] text-white'
                : 'bg-white border-[#C8B2BF]'
            }`}
          >
            {smiled && <Check className="w-3 h-3 stroke-[3]" />}
          </span>
          I am smiling &amp; agree to all 15 clauses 😊
        </button>

        {page !== 'all' && (
          <button
            type="button"
            onClick={() =>
              setPage((prev) =>
                prev === '1-5' ? '6-10' : prev === '6-10' ? '11-15' : '1-5'
              )
            }
            className="px-3.5 py-2 rounded-xl bg-[#FFF3CD] hover:bg-[#FFE8A3] text-[#6B4B00] text-xs font-extrabold border border-[#FFD166] cursor-pointer"
          >
            Next Clauses →
          </button>
        )}
      </div>
    </section>
  )
}

export function PromiseCard() {
  return (
    <section className="w-full min-h-[480px] md:min-h-[360px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-gradient-to-br from-[#FFF8FB] via-[#FFFFFF] to-[#F3FFFC] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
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

      <div className="space-y-2.5 text-xs sm:text-sm font-semibold text-[#3F2D42] leading-relaxed my-auto">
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
