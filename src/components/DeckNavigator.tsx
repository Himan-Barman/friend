import { useEffect, useMemo, useState } from 'react'
import { useLenis } from 'lenis/react'
import { SUBSCRIPTION_PLANS } from '../data/plans'
import type { FlowStage, PlanId } from '../types/friendship'

interface DeckNavigatorProps {
  stage: FlowStage
  selectedPlan: PlanId
  disabled?: boolean
}

interface NavStop {
  id: string
  label: string
}

export function DeckNavigator({
  stage,
  selectedPlan,
  disabled = false,
}: DeckNavigatorProps) {
  const lenis = useLenis()
  const [activeId, setActiveId] = useState('welcome')

  const planShortLabel = useMemo(() => {
    const found = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan)
    return found ? found.name : 'Plan'
  }, [selectedPlan])

  const stops: NavStop[] = useMemo(() => {
    if (stage === 'member') {
      return [
        { id: 'welcome', label: 'Welcome' },
        { id: 'letter', label: 'Letter' },
        { id: 'perks', label: 'Perks' },
        { id: 'renew', label: 'My Pass' },
      ]
    }
    if (stage === 'review') {
      return [
        { id: 'welcome', label: 'Welcome' },
        { id: 'letter', label: 'Letter' },
        { id: 'plans', label: `Plans · ${planShortLabel}` },
        { id: 'perks', label: 'Perks' },
        { id: 'renew', label: 'Activate' },
      ]
    }
    return [
      { id: 'welcome', label: 'Welcome' },
      { id: 'renew', label: 'Decision' },
    ]
  }, [stage, planShortLabel])

  useEffect(() => {
    if (disabled || typeof window === 'undefined') return

    const updateActive = () => {
      const offset = 140
      let current = stops[0]?.id ?? 'welcome'
      for (const stop of stops) {
        const el = document.getElementById(stop.id)
        if (!el) continue
        const top = el.getBoundingClientRect().top
        if (top <= offset) {
          current = stop.id
        }
      }
      setActiveId(current)
    }

    updateActive()
    window.addEventListener('scroll', updateActive, { passive: true })
    return () => window.removeEventListener('scroll', updateActive)
  }, [stops, disabled])

  if (disabled || stage === 'activated') {
    return null
  }

  const jumpTo = (id: string) => {
    setActiveId(id)
    const target = document.getElementById(id)
    if (!target) return
    if (lenis) {
      lenis.scrollTo(target, { offset: -14, duration: 0.75 })
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <nav
      aria-label="Section quick navigation"
      className="mb-3.5 sm:mb-5 flex items-center justify-center md:justify-start"
    >
      <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-white/85 backdrop-blur-sm border-2 border-[#2D1E2F] px-2.5 py-1.5 shadow-[0_3px_0_#2D1E2F]">
        {stops.map((stop) => {
          const isActive = activeId === stop.id
          return (
            <button
              key={stop.id}
              type="button"
              onClick={() => jumpTo(stop.id)}
              className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#FF6B8B] text-white border border-[#2D1E2F]'
                  : 'bg-[#FFF7FA] hover:bg-[#FFE8F0] text-[#5C495E] hover:text-[#2D1E2F] border border-transparent'
              }`}
            >
              {stop.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
