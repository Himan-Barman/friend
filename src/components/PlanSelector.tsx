import { motion } from 'framer-motion'
import { Check, Sparkles } from 'lucide-react'
import { PERK_ADDONS, SUBSCRIPTION_PLANS } from '../data/plans'
import type { PlanId } from '../types/friendship'
import { CuteSticker } from './Stickers'

interface TierSelectorCardProps {
  selectedPlan: PlanId
  onSelectPlan: (id: PlanId) => void
}

export function TierSelectorCard({
  selectedPlan,
  onSelectPlan,
}: TierSelectorCardProps) {
  return (
    <section className="w-full rounded-[1.75rem] sm:rounded-[2.25rem] bg-white border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F,0_22px_45px_-18px_rgba(45,30,47,0.14)] space-y-5">
      <div className="text-center sm:text-left">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2B9D8F] bg-[#E3FAF4] px-3 py-1 rounded-full border border-[#A6EBDC]">
          <Sparkles className="w-3.5 h-3.5" /> Step 1 · Pick Your Renewal Plan
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F] mt-2">
          Choose Your Friendship Tier
        </h2>
        <p className="text-sm sm:text-base text-[#6E5A6F] font-semibold">
          Zero cash needed — pick Free, 1 Kinder Joy, or 1 Chocolate with 100% unconditional hype.
        </p>
      </div>

      {/* Tier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isSelected = selectedPlan === plan.id
          return (
            <motion.button
              key={plan.id}
              type="button"
              onClick={() => onSelectPlan(plan.id)}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className={`group relative flex flex-col text-left rounded-3xl p-5 border-2 transition-all cursor-pointer bg-gradient-to-b ${plan.bgTint} ${
                isSelected
                  ? 'border-[#2D1E2F] shadow-[0_6px_0_#2D1E2F,0_16px_28px_-8px_rgba(45,30,47,0.18)]'
                  : 'border-[#E9DCE3] hover:border-[#C8B2BF] shadow-sm'
              }`}
            >
              {plan.badge && (
                <span
                  className="absolute -top-3 right-4 z-10 text-[11px] font-extrabold tracking-wider px-3 py-1 rounded-full text-white border-2 border-[#2D1E2F] shadow-sm"
                  style={{ backgroundColor: plan.accentColor }}
                >
                  {plan.badge}
                </span>
              )}

              {/* Visual Showcase Header (Real HQ Photo or Cute Mascot) */}
              <div className="relative w-full aspect-[4/3] sm:aspect-[6/5] rounded-2xl overflow-hidden border-2 border-[#2D1E2F]/15 bg-white mb-4 shadow-xs">
                {plan.photoSrc ? (
                  <>
                    <img
                      src={plan.photoSrc}
                      alt={plan.photoAlt ?? plan.name}
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs border border-[#2D1E2F]/15 text-[11px] font-extrabold text-[#2D1E2F] shadow-xs">
                      {plan.priceLabel}
                    </span>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#EEF1FF] to-[#F7F8FF] p-4">
                    <CuteSticker kind={plan.stickerType} size={102} interactive={false} />
                    <span className="mt-2 px-3 py-0.5 rounded-full bg-white border border-[#D4DCFF] text-[11px] font-extrabold text-[#5567B8]">
                      100% FREE TIER
                    </span>
                  </div>
                )}
              </div>

              <div className="mb-3">
                <h3 className="text-xl font-bold text-[#2D1E2F]">
                  {plan.name}
                </h3>
                <p className="text-xs font-bold text-[#6E5A6F] mt-0.5">
                  {plan.tagline}
                </p>
              </div>

              <div className="mb-4 pb-3 border-b border-[#EBDDE4]">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold font-display text-[#2D1E2F]">
                    {plan.priceLabel}
                  </span>
                </div>
                <span className="inline-block mt-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-white text-[#6E5A6F] border border-[#EBDDE4]">
                  {plan.paymentMethod}
                </span>
              </div>

              <ul className="space-y-2 mb-4">
                {plan.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-sm font-semibold text-[#3F2D42]"
                  >
                    <span
                      className="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: plan.accentColor }}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div
                className={`mt-auto w-full py-2 rounded-2xl text-center text-sm font-extrabold border-2 transition-colors ${
                  isSelected
                    ? 'bg-[#2D1E2F] text-white border-[#2D1E2F]'
                    : 'bg-white text-[#2D1E2F] border-[#E6D6DF]'
                }`}
              >
                {isSelected ? '✓ Selected Tier' : 'Select This Tier'}
              </div>
            </motion.button>
          )
        })}
      </div>
    </section>
  )
}

interface PerksSelectorCardProps {
  selectedPlan: PlanId
  selectedPerks: string[]
  onTogglePerk: (id: string) => void
}

export function PerksSelectorCard({
  selectedPlan,
  selectedPerks,
  onTogglePerk,
}: PerksSelectorCardProps) {
  const activePlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan) ?? SUBSCRIPTION_PLANS[1]

  return (
    <section className="w-full rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F,0_22px_45px_-18px_rgba(45,30,47,0.14)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B8B] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6] mb-2">
            ✨ Step 2 · Customize Perks
          </span>
          <h3 className="text-xl sm:text-2xl font-bold text-[#2D1E2F]">
            Bonus Free Perks Included ({selectedPerks.length}/{PERK_ADDONS.length} active)
          </h3>
          <p className="text-xs sm:text-sm text-[#6E5A6F] font-semibold">
            Toggle whichever perks you want stamped onto your renewal pass &amp; email:
          </p>
        </div>
        <span className="self-start sm:self-auto shrink-0 font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-[#FFF6D6] text-[#805B00] border border-[#FFE082] whitespace-nowrap">
          TOTAL DUE: {activePlan.priceLabel.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {PERK_ADDONS.map((perk) => {
          const active = selectedPerks.includes(perk.id)
          return (
            <motion.button
              key={perk.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onTogglePerk(perk.id)}
              className={`flex items-start gap-3 text-left p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                active
                  ? 'bg-[#FFF3F7] border-[#FF6B8B] shadow-xs'
                  : 'bg-[#FCFAFB] border-[#EFE3E9] opacity-75 hover:opacity-100'
              }`}
            >
              <span className="text-2xl leading-none mt-0.5 select-none">
                {perk.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-extrabold text-[#2D1E2F] truncate">
                    {perk.label}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                      active
                        ? 'bg-[#FF6B8B] border-[#FF6B8B] text-white'
                        : 'bg-white border-[#D6C3CE]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </div>
                <p className="text-xs text-[#6E5A6F] font-semibold mt-0.5">
                  {perk.description}
                </p>
                <span className="inline-block mt-1 text-[11px] font-bold text-[#FF6B8B]">
                  {perk.costNote}
                </span>
              </div>
            </motion.button>
          )
        })}
      </div>
    </section>
  )
}
