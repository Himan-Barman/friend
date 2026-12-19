import { motion } from 'framer-motion'
import { FRIENDSHIP_WRAPPED_STATS } from '../data/plans'
import { CuteSticker } from './Stickers'

interface FriendshipStatsProps {
  yearsLabel: string
}

export function FriendshipStats({ yearsLabel }: FriendshipStatsProps) {
  return (
    <section className="w-full rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F,0_22px_45px_-18px_rgba(45,30,47,0.14)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B8B] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6]">
            ✨ Annual Usage Summary
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2D1E2F] mt-2">
            Your {yearsLabel} Bestie Wrapped
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#6E5A6F] font-semibold">
          Tap any sticker for extra luck ✨
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {FRIENDSHIP_WRAPPED_STATS.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.07, duration: 0.4 }}
            className={`relative rounded-2xl sm:rounded-3xl border-2 p-4 shadow-sm flex items-center gap-3.5 ${stat.bg}`}
          >
            <div className="shrink-0 -my-1">
              <CuteSticker kind={stat.sticker} size={60} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-[#6E5A6F]">
                {stat.label}
              </p>
              <p className="text-2xl font-bold text-[#2D1E2F] leading-tight font-display">
                {stat.value}
              </p>
              <p className="text-xs text-[#6E5A6F] font-semibold truncate">
                {stat.subtext}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
