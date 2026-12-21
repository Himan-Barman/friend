import { motion } from 'framer-motion'
import { Check, Sparkles } from 'lucide-react'
import type { PlanId, SubscriptionPlan } from '../types/friendship'
import { CuteSticker } from './Stickers'

interface SubscriptionTierCardProps {
  plan: SubscriptionPlan
  tierNumber: number
  totalTiers: number
  isSelected: boolean
  onSelect: (id: PlanId) => void
}

export function SubscriptionTierCard({
  plan,
  tierNumber,
  totalTiers,
  isSelected,
  onSelect,
}: SubscriptionTierCardProps) {
  return (
    <motion.button
      type="button"
      onClick={() => onSelect(plan.id)}
      aria-pressed={isSelected}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      className={`subscription-tier group relative w-full min-h-[510px] md:min-h-[400px] flex flex-col justify-center text-left rounded-[1.75rem] sm:rounded-[2.25rem] p-4 sm:p-7 border-[2.5px] transition-colors cursor-pointer bg-gradient-to-br ${plan.bgTint} ${
        isSelected
          ? 'border-[#2D1E2F] ring-4 ring-[#FF6B8B]/20 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]'
          : 'border-[#2D1E2F] shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]'
      }`}
    >
      <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] lg:grid-cols-[320px_1fr] gap-3.5 sm:gap-7 items-center">
        {isSelected && <span className="tier-selected-marker" aria-hidden="true"><Check className="w-3 h-3" /> YOUR PICK</span>}
        {/* Visual Showcase Frame */}
        <div className="relative w-full h-40 sm:h-auto sm:aspect-[6/5] rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-[#2D1E2F]/20 bg-white shadow-xs">
          {plan.photoSrc ? (
            <>
              <img
                src={plan.photoSrc}
                alt={plan.photoAlt ?? plan.name}
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute bottom-2.5 left-2.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs border border-[#2D1E2F]/15 text-xs font-extrabold text-[#2D1E2F] shadow-xs">
                {plan.priceLabel}
              </span>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#EEF1FF] to-[#F7F8FF] p-4">
              <CuteSticker kind={plan.stickerType} size={108} interactive={false} />
              <span className="mt-2 px-3 py-0.5 rounded-full bg-white border border-[#D4DCFF] text-xs font-extrabold text-[#5567B8]">
                100% FREE TIER
              </span>
            </div>
          )}
        </div>

        {/* Tier Details */}
        <div className="flex flex-col min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 sm:mb-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#2B9D8F] bg-white px-3 py-1 rounded-full border border-[#A6EBDC]">
              <Sparkles className="w-3 h-3" /> Plan {tierNumber} of {totalTiers}
            </span>

            {plan.badge && (
              <span
                className="text-[11px] font-extrabold tracking-wider px-3 py-1 rounded-full text-white border-2 border-[#2D1E2F] shadow-xs"
                style={{ backgroundColor: plan.accentColor }}
              >
                {plan.badge}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 sm:pb-3 mb-3 sm:mb-4 border-b border-[#E5D6DF]">
            <div className="min-w-0">
              <h2 className="text-xl sm:text-3xl font-bold text-[#2D1E2F]">
                {plan.name}
              </h2>
              <p className="text-xs sm:text-sm font-bold text-[#6E5A6F] mt-0.5">
                {plan.tagline}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="block text-xl sm:text-3xl font-extrabold font-display text-[#2D1E2F] leading-none">
                {plan.priceLabel}
              </span>
              <span className="inline-block mt-1 text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full bg-white text-[#6E5A6F] border border-[#EBDDE4]">
                {plan.paymentMethod}
              </span>
            </div>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2.5 mb-3.5 sm:mb-5">
            {plan.features.map((feat) => (
              <li
                key={feat}
                className="flex items-start gap-2 text-[13px] sm:text-sm font-semibold text-[#3F2D42] leading-snug"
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
            className={`w-full sm:w-auto sm:self-start px-6 py-2.5 rounded-2xl text-center text-sm font-extrabold border-2 transition-colors ${
              isSelected
                ? 'bg-[#2D1E2F] text-white border-[#2D1E2F]'
                : 'bg-white text-[#2D1E2F] border-[#2D1E2F]'
            }`}
          >
            {isSelected ? '✓ Selected Tier' : `Choose ${plan.name}`}
          </div>
        </div>
      </div>
    </motion.button>
  )
}
