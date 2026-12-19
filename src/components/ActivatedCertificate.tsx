import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { motion } from 'framer-motion'
import {
  Check,
  Copy,
  Download,
  Loader2,
  Mail,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react'
import brishtiBaddiePhoto from '../assets/brishti-baddie.jpg'
import {
  PERK_ADDONS,
  STICKER_CATALOG,
  SUBSCRIPTION_PLANS,
} from '../data/plans'
import { buildMailtoFallbackUrl } from '../services/emailService'
import type {
  EmailDeliveryState,
  PersonalizationConfig,
  PlacedSticker,
  PlanId,
  StickerKind,
} from '../types/friendship'
import { CuteSticker } from './Stickers'
import { StackCard } from './StackCard'

interface ActivatedCertificateProps {
  config: PersonalizationConfig
  friendEmail: string
  emailState: EmailDeliveryState
  passCode: string
  activationTime: string
  selectedPlan: PlanId
  selectedPerks: string[]
  onRetryEmail: () => void
  onUpgradePlan: (nextPlan: PlanId) => void
  onReplay: () => void
}

const DEFAULT_STAMPS: PlacedSticker[] = [
  { uid: 'stamp-1', kind: 'real-baddie', x: 92, y: 46, rotate: 10, scale: 0.9 },
  { uid: 'stamp-2', kind: 'disco-heart', x: 8, y: 84, rotate: -10, scale: 0.85 },
]

export function ActivatedCertificate({
  config,
  friendEmail,
  emailState,
  passCode,
  activationTime,
  selectedPlan,
  selectedPerks,
  onRetryEmail,
  onUpgradePlan,
  onReplay,
}: ActivatedCertificateProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [placedStickers, setPlacedStickers] =
    useState<PlacedSticker[]>(DEFAULT_STAMPS)
  const [copied, setCopied] = useState(false)

  const plan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan) ?? SUBSCRIPTION_PLANS[1]
  const isMiserMode = selectedPlan === 'starter'
  const activePerks = PERK_ADDONS.filter((p) => selectedPerks.includes(p.id))

  const mailtoUrl = buildMailtoFallbackUrl({
    friendEmail,
    friendName: config.friendName,
    senderName: config.senderName,
    ownerEmail: config.ownerEmail,
    yearsLabel: config.yearsLabel,
    planName: plan.name,
    planTagline: plan.tagline,
    planPrice: plan.priceLabel,
    paymentMethod: plan.paymentMethod,
    planAccentColor: plan.accentColor,
    planFeatures: plan.features,
    isMiserMode,
    selectedPerks: activePerks,
    totalPerksCount: PERK_ADDONS.length,
    passId: passCode,
    activatedDate: activationTime,
  })

  useEffect(() => {
    if (isMiserMode) {
      confetti({
        particleCount: 18,
        spread: 45,
        origin: { y: 0.6 },
        colors: ['#9CA3AF', '#D1D5DB', '#FDE68A'],
      })
      return
    }

    const colors = ['#FF6B8B', '#FFD166', '#4ECDC4', '#A78BFA', '#FF9F1C']
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors,
    })
    const timer = window.setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors,
      })
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors,
      })
    }, 320)
    return () => window.clearTimeout(timer)
  }, [isMiserMode])

  const handleStampSticker = (kind: StickerKind) => {
    const x = 14 + Math.round(Math.random() * 72)
    const y = 16 + Math.round(Math.random() * 68)
    const rotate = Math.round(Math.random() * 28 - 14)
    setPlacedStickers((prev) => [
      ...prev.slice(-11),
      {
        uid: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        x,
        y,
        rotate,
        scale: 0.85,
      },
    ])
  }

  const handleAutoDecorate = () => {
    const presets: PlacedSticker[] = [
      { uid: 'auto-1', kind: 'real-baddie', x: 92, y: 44, rotate: 12, scale: 0.92 },
      { uid: 'auto-2', kind: 'kinder-joy', x: 7, y: 22, rotate: -12, scale: 0.84 },
      { uid: 'auto-3', kind: 'chocolate-bar', x: 91, y: 82, rotate: -8, scale: 0.88 },
      { uid: 'auto-4', kind: 'disco-heart', x: 9, y: 84, rotate: 10, scale: 0.86 },
      { uid: 'auto-5', kind: 'star-trophy', x: 50, y: 88, rotate: -4, scale: 0.78 },
    ]
    setPlacedStickers(presets)
    confetti({ particleCount: 35, spread: 60, origin: { y: 0.55 } })
  }

  const handleRemoveSticker = (uid: string) => {
    setPlacedStickers((prev) => prev.filter((s) => s.uid !== uid))
  }

  const handleCopyReceipt = async () => {
    const perksText =
      activePerks.length > 0
        ? activePerks.map((p) => `${p.emoji} ${p.label}`).join(', ')
        : 'All standard Bestie vibes'

    const text = [
      `✨ OFFICIAL BESTIEPASS™ RENEWAL RECEIPT ✨`,
      `Status: ${isMiserMode ? 'ACTIVATED (MISER MODE 💸)' : 'ACTIVATED ✅'}`,
      `Member: ${config.friendName}`,
      `Issued By: ${config.senderName}`,
      `Plan: ${plan.name} (${plan.priceLabel})`,
      `Payment: ${plan.paymentMethod}`,
      ...(isMiserMode
        ? [
            `Cute Roast Poem: Roses are red, Kinder Joys are sweet / ${config.friendName} picked Free Tier and hid every treat / No chocolate for ${config.senderName}, not even one bite / Certified miser... yet still besties for life! 💖💸`,
          ]
        : []),
      `Perks: ${perksText}`,
      `Pass ID: ${passCode} • Activated ${activationTime}`,
      `Note: ${isMiserMode ? 'Zero snacks paid, still my favorite bestie 🥺🍫' : 'Auto-renews with good vibes & snacks 💖'}`,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // Fallback ignored if clipboard permissions restricted
    }
  }

  const handleDownloadCard = async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 760
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Warm cream background
    ctx.fillStyle = '#FFF7F2'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Soft pastel decorative circles
    ctx.fillStyle = 'rgba(255, 107, 139, 0.14)'
    ctx.beginPath()
    ctx.arc(140, 120, 180, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(78, 205, 196, 0.18)'
    ctx.beginPath()
    ctx.arc(1060, 640, 210, 0, Math.PI * 2)
    ctx.fill()

    // Card frame
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 8
    roundRect(ctx, 70, 70, 1060, 620, 42)
    ctx.fill()
    ctx.stroke()

    // Top banner pill
    ctx.fillStyle = '#4ECDC4'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 4
    roundRect(ctx, 120, 118, 330, 54, 27)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#172A2B'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('OFFICIAL BESTIEPASS™', 150, 153)

    // Activated Stamp
    ctx.fillStyle = isMiserMode ? '#FFF3CD' : '#FFE8F0'
    ctx.strokeStyle = isMiserMode ? '#EA580C' : '#FF6B8B'
    ctx.lineWidth = 4
    roundRect(ctx, 810, 115, 260, 60, 18)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = isMiserMode ? '#9A3412' : '#D9466A'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText(isMiserMode ? 'MISER MODE 💸' : 'ACTIVATED ✓', 845, 154)

    // Headings + Real Baddie VIP Member Photo
    try {
      const baddieImg = await loadImage(brishtiBaddiePhoto)
      ctx.save()
      roundRect(ctx, 120, 204, 112, 124, 20)
      ctx.clip()
      drawCoverImage(ctx, baddieImg, 120, 204, 112, 124, 0.25)
      ctx.restore()
      ctx.strokeStyle = '#2D1E2F'
      ctx.lineWidth = 4
      roundRect(ctx, 120, 204, 112, 124, 20)
      ctx.stroke()
    } catch {
      // Skip portrait if decode fails
    }

    ctx.fillStyle = '#2D1E2F'
    ctx.font = 'bold 50px sans-serif'
    ctx.fillText(`${config.friendName}'s Friendship Pass`, 254, 255)

    ctx.fillStyle = '#6E5A6F'
    ctx.font = '600 26px sans-serif'
    ctx.fillText(
      `Real Baddie Edition • Renewed with ${config.senderName}`,
      254,
      304
    )

    // Plan box
    ctx.fillStyle = '#FFF5F8'
    ctx.strokeStyle = '#F1D4DF'
    ctx.lineWidth = 3
    roundRect(ctx, 120, 355, 960, 130, 24)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#FF6B8B'
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText('ACTIVE TIER', 155, 398)

    ctx.fillStyle = '#2D1E2F'
    ctx.font = 'bold 34px sans-serif'
    ctx.fillText(`${plan.name} — ${plan.priceLabel}`, 155, 448)

    const hasPhoto = Boolean(plan.photoSrc)
    ctx.save()
    ctx.textAlign = 'right'
    ctx.fillStyle = '#6E5A6F'
    ctx.font = '600 22px sans-serif'
    ctx.fillText(plan.paymentMethod, hasPhoto ? 935 : 1045, 448)
    ctx.restore()

    if (plan.photoSrc) {
      try {
        const img = await loadImage(plan.photoSrc)
        ctx.save()
        roundRect(ctx, 960, 372, 96, 96, 16)
        ctx.clip()
        ctx.drawImage(img, 960, 372, 96, 96)
        ctx.restore()
        ctx.strokeStyle = '#2D1E2F'
        ctx.lineWidth = 2.5
        roundRect(ctx, 960, 372, 96, 96, 16)
        ctx.stroke()
      } catch {
        // Skip thumbnail on image decode failure
      }
    }

    // Perks summary
    ctx.fillStyle = isMiserMode ? '#9A3412' : '#2D1E2F'
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText(
      isMiserMode
        ? `CUTEST MISER NOTICE: ${config.senderName.toUpperCase()} GOT ZERO SNACKS!`
        : 'INCLUDED PERKS:',
      120,
      540
    )

    const perkLine = isMiserMode
      ? `No Kinder Joy or chocolate paid — certified stingy bestie, still loved forever!`
      : activePerks.length > 0
        ? activePerks.map((p) => `${p.emoji} ${p.label}`).join('  •  ')
        : 'All Bestie Pro Privileges Included'
    ctx.fillStyle = '#534154'
    ctx.font = '600 22px sans-serif'
    ctx.fillText(perkLine.slice(0, 78), 120, 580)

    // Footer Metadata
    ctx.fillStyle = '#8C768E'
    ctx.font = 'bold 20px monospace'
    ctx.fillText(`PASS ID: ${passCode}`, 120, 646)
    ctx.fillText(`ACTIVATED: ${activationTime}`, 760, 646)

    const link = document.createElement('a')
    link.download = `bestiepass-${config.friendName.toLowerCase().replace(/\s+/g, '-')}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      {/* Card 1: Celebration + Official Interactive Pass Card */}
      <StackCard index={1}>
        <div
          ref={cardRef}
          className="relative overflow-hidden rounded-[1.75rem] sm:rounded-[2.25rem] border-[2.5px] sm:border-[3px] border-[#2D1E2F] bg-gradient-to-br from-[#FFFFFF] via-[#FFF7FA] to-[#F3FFFC] p-5 sm:p-10 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_10px_0_#2D1E2F,0_25px_50px_-15px_rgba(255,107,139,0.28)]"
        >
          {/* Celebration Banner Header inside card */}
          <div className="relative z-10 text-center space-y-2 pb-6 mb-6 border-b-2 border-dashed border-[#EBD8E2]">
            {isMiserMode ? (
              <>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF3CD] text-[#9A3412] border-2 border-[#FDBA74] text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
                  💸 Cutest Miser Award • $0.00 Spent
                </span>
                <h2 className="text-2xl sm:text-4xl font-bold text-[#2D1E2F] leading-tight">
                  Free Renewal?! Still My Bestie (Just A Stingy One!) 🥺💖
                </h2>
                <p className="text-sm sm:text-base font-semibold text-[#6E5A6F] max-w-xl mx-auto">
                  <span className="text-[#2D1E2F] font-extrabold">{config.friendName}</span>{' '}
                  looked at 1 Kinder Joy &amp; 1 Chocolate and said{' '}
                  <span className="italic">&ldquo;bestie discount applies today, {config.senderName}!&rdquo;</span>{' '}
                  Still love you though, you adorable snack-hoarder 😭💕
                </p>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D9FBF2] text-[#176E63] border-2 border-[#4ECDC4] text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" /> Subscription Officially Activated!
                </span>
                <h2 className="text-2xl sm:text-4xl font-bold text-[#2D1E2F] leading-tight">
                  Yay!! BestiePass™ Renewed! 🎉💖
                </h2>
                <p className="text-sm sm:text-base font-semibold text-[#6E5A6F] max-w-xl mx-auto">
                  Thank you for renewing, <span className="text-[#2D1E2F] font-extrabold">{config.friendName}</span>!
                  Stamp cute animated stickers onto your official pass below!
                </p>
              </>
            )}
          </div>
        {/* Holographic Shimmer */}
        <div className="pointer-events-none absolute inset-0 holo-sheen opacity-65" />

        {/* Placed Draggable Stickers Layer (Desktop / Tablet only so mobile text is never overlapped) */}
        <div className="hidden sm:block absolute inset-0 pointer-events-none z-20">
          {placedStickers.map((s) => (
            <motion.div
              key={s.uid}
              drag
              dragConstraints={cardRef}
              dragElastic={0.15}
              initial={{ scale: 0, rotate: s.rotate - 20 }}
              animate={{ scale: s.scale, rotate: s.rotate }}
              whileHover={{ scale: s.scale * 1.15 }}
              whileDrag={{ scale: s.scale * 1.2, zIndex: 40 }}
              onDoubleClick={() => handleRemoveSticker(s.uid)}
              title="Drag to move • Double-click to peel off"
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
              }}
              className="pointer-events-auto absolute -ml-[38px] -mt-[38px] cursor-grab active:cursor-grabbing group"
            >
              <CuteSticker kind={s.kind} size={76} interactive={false} />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleRemoveSticker(s.uid)
                }}
                aria-label="Remove sticker"
                className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#2D1E2F] text-white text-[10px] font-bold flex items-center justify-center cursor-pointer shadow"
              >
                ×
              </button>
            </motion.div>
          ))}
        </div>

        {/* Card Content */}
        <div className="relative z-10 space-y-5 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[#2D1E2F] text-white font-display font-bold text-xs sm:text-sm">
                BestiePass™ VIP
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FFF3CD] text-[#7D5800] border border-[#FFE082] text-[11px] sm:text-xs font-extrabold">
                {config.yearsLabel}
              </span>
            </div>

            <motion.div
              initial={{ scale: 1.4, rotate: -10, opacity: 0 }}
              animate={{ scale: 1, rotate: -4, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 16 }}
              className={`px-3 py-1 sm:px-4 sm:py-1.5 rounded-xl border-2 font-mono font-extrabold text-xs sm:text-sm tracking-wider shadow-xs ${
                isMiserMode
                  ? 'bg-[#FFF3CD] border-[#EA580C] text-[#9A3412]'
                  : 'bg-[#D9FBF2] border-[#2B9D8F] text-[#176E63]'
              }`}
            >
              {isMiserMode ? '✓ MISER MODE ($0)' : '✓ ACTIVATED'}
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 sm:gap-5 items-center">
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={brishtiBaddiePhoto}
                  alt={`${config.friendName} real baddie VIP photo`}
                  className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl object-cover object-[50%_24%] border-[2.5px] border-[#2D1E2F] shadow-xs"
                />
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#2D1E2F] text-[#FFD166] text-[9px] font-extrabold tracking-wider whitespace-nowrap border border-white">
                  BADDIE
                </span>
              </div>

              <div className="space-y-1 min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF6B8B]">
                  Official Member Certificate
                </p>
                <h3 className="text-2xl sm:text-4xl font-bold text-[#2D1E2F] break-words">
                  {config.friendName}
                </h3>
                <p className="text-sm sm:text-base font-semibold text-[#6E5A6F]">
                  Subscribed to{' '}
                  <span className="font-extrabold text-[#2D1E2F]">
                    {config.senderName}
                  </span>{' '}
                  under the{' '}
                  <span className="font-extrabold text-[#FF6B8B]">{plan.name}</span>{' '}
                  tier
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-white/95 border-2 border-[#EEDCE5] px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-xs min-w-0">
              {plan.photoSrc && (
                <img
                  src={plan.photoSrc}
                  alt={plan.photoAlt ?? plan.name}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border-2 border-[#2D1E2F]/15 shrink-0"
                />
              )}
              <div className="text-left md:text-right min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7D687F]">
                  Renewal Fee
                </p>
                <p className="text-xl sm:text-2xl font-bold font-display text-[#2D1E2F] leading-tight">
                  {plan.priceLabel}
                </p>
                <p className="text-xs font-bold text-[#2B9D8F] break-words">
                  {plan.paymentMethod}
                </p>
              </div>
            </div>
          </div>

          {/* Cute Bestie Miser Roast & Poem Card when renewed on Free */}
          {isMiserMode && (
            <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#FFF7E8] to-[#FFF0F6] border-2 border-[#FDBA74] p-4 sm:p-6 flex flex-col sm:flex-row items-center gap-4 sm:gap-5 shadow-xs">
              <div className="shrink-0">
                <CuteSticker kind="rain-cloud" size={68} interactive={false} />
              </div>
              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5">
                <div>
                  <span className="inline-block text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFE4B5] text-[#9A3412] mb-1">
                    📜 Official Bestie Miser Poem
                  </span>
                  <p className="text-sm sm:text-base font-extrabold text-[#9A3412]">
                    A Little Poem for {config.friendName} (From a Very Hungry {config.senderName}) 🥺
                  </p>
                </div>

                <div className="rounded-2xl bg-white/90 border-2 border-dashed border-[#F7B98A] px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-bold text-[#3F2D42] leading-relaxed italic">
                  <p>Roses are red, Kinder Joys are sweet,</p>
                  <p>You picked the Free Tier and hid every treat.</p>
                  <p>No chocolate for {config.senderName}, not even one bite,</p>
                  <p>Certified miser… yet still my bestie for life! 💖🍫</p>
                </div>

                <p className="text-xs font-semibold text-[#7C2D12]">
                  Zero snacks paid, 100% best-friend privileges still unlocked — because
                  you&apos;re priceless (even if your snack wallet is locked tight 🐸💸).
                </p>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center sm:justify-start gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onUpgradePlan('bestie-pro')}
                    className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer shadow-xs"
                  >
                    Okay fine, 1 Kinder Joy for Bestie 🥚
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpgradePlan('soulmate-vip')}
                    className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-[#4ECDC4] hover:bg-[#3FC1B8] text-[#172A2B] text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer shadow-xs"
                  >
                    Fine, Here&apos;s 1 Chocolate Bar 🍫
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active Perks Badges */}
          <div className="rounded-2xl bg-white/80 border-2 border-dashed border-[#E6CFD9] p-3.5 sm:p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6E5A6F] mb-2">
              Unlocked Subscription Perks ({activePerks.length})
            </p>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {activePerks.length > 0 ? (
                activePerks.map((perk) => (
                  <span
                    key={perk.id}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#FFF4F8] border border-[#FFC4D6] text-[11px] sm:text-xs font-extrabold text-[#2D1E2F]"
                  >
                    <span>{perk.emoji}</span>
                    <span>{perk.label}</span>
                  </span>
                ))
              ) : (
                <span className="text-xs font-bold text-[#6E5A6F]">
                  Unlimited good vibes &amp; unconditional support included ✨
                </span>
              )}
            </div>
          </div>

          {/* Mobile Stamped Stickers Pinboard (Overlap-free on small screens) */}
          {placedStickers.length > 0 && (
            <div className="sm:hidden rounded-2xl bg-[#FFFDF9] border-2 border-[#EFE0E8] p-3.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E5A6F] mb-2">
                Your Stamped Stickers ({placedStickers.length}) · Tap × to peel
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {placedStickers.map((s) => (
                  <div key={s.uid} className="relative inline-flex">
                    <CuteSticker kind={s.kind} size={52} interactive={false} />
                    <button
                      type="button"
                      onClick={() => handleRemoveSticker(s.uid)}
                      aria-label="Remove sticker"
                      className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#2D1E2F] text-white text-[11px] font-bold flex items-center justify-center cursor-pointer shadow"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Receipt Line */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-1 sm:gap-2 pt-2 border-t border-[#EEDEE6] font-mono text-[11px] sm:text-xs font-bold text-[#7D687F]">
            <span>PASS ID: {passCode}</span>
            <span>ACTIVATED: {activationTime}</span>
            <span>NEXT BILLING: NEVER (AUTO-HYPE)</span>
          </div>
        </div>
        </div>
      </StackCard>

      {/* Card 2: Interactive Sticker Scrapbook Tray */}
      <StackCard index={2}>
        <div className="rounded-[1.75rem] sm:rounded-[2.25rem] bg-white border-[2.5px] border-[#2D1E2F] p-5 sm:p-7 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#2D1E2F]">
                Sticker Scrapbook Pack ✨
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-[#6E5A6F]">
                Tap any cute sticker to stamp it onto your BestiePass™!
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAutoDecorate}
                className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-[#FFF3CD] hover:bg-[#FFE8A3] text-[#6B4B00] text-xs font-extrabold border border-[#FFD166] cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5" /> Auto-Decorate
              </button>
              <button
                type="button"
                onClick={() => setPlacedStickers([])}
                className="px-3 py-2 rounded-xl bg-[#FFF5F8] hover:bg-[#FFE8F0] text-[#7D687F] text-xs font-extrabold border border-[#E6CFD9] cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-2.5">
            {STICKER_CATALOG.map((item) => (
              <motion.button
                key={item.kind}
                type="button"
                whileHover={{ scale: 1.08, y: -3 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => handleStampSticker(item.kind)}
                className="flex flex-col items-center p-2 sm:p-2.5 rounded-2xl bg-[#FFF9FB] hover:bg-[#FFF0F5] border-2 border-[#EFE0E8] hover:border-[#FF8FAB] transition-colors cursor-pointer"
              >
                <CuteSticker
                  kind={item.kind}
                  size={46}
                  mood="celebrating"
                  interactive={false}
                />
                <span className="text-[11px] font-extrabold text-[#2D1E2F] mt-1.5 text-center leading-tight">
                  {item.label}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </StackCard>

      {/* Card 3: Email Delivery Status & Share Actions */}
      <StackCard index={3} disableScale>
        <div className="rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-7 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] space-y-5">
          {emailState.status !== 'idle' && (
            <div
              className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                emailState.status === 'sent'
                  ? 'bg-[#EAFCF7] border-[#4ECDC4] text-[#176E63]'
                  : emailState.status === 'sending'
                    ? 'bg-[#EEF1FF] border-[#A5B4FC] text-[#354B8C]'
                    : 'bg-[#FFF6E5] border-[#FDBA74] text-[#9A3412]'
              }`}
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                {emailState.status === 'sending' ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin mt-0.5 sm:mt-0" />
                ) : (
                  <Mail className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                )}
                <div className="min-w-0 text-xs sm:text-sm font-bold break-words">
                  <p>{emailState.message}</p>
                </div>
              </div>

              {(emailState.status === 'error' ||
                emailState.status === 'not_configured') && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {emailState.status === 'error' && (
                    <button
                      type="button"
                      onClick={onRetryEmail}
                      className="px-3 py-1.5 rounded-xl bg-white border border-[#FDBA74] text-[#9A3412] text-xs font-extrabold cursor-pointer hover:bg-[#FFFDF9]"
                    >
                      Retry Email
                    </button>
                  )}
                  <a
                    href={mailtoUrl}
                    className="px-3 py-1.5 rounded-xl bg-[#2D1E2F] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#3F2C42]"
                  >
                    <Mail className="w-3.5 h-3.5" /> Open Draft in Email App
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Share & Save Actions */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleCopyReceipt}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#2D1E2F] hover:bg-[#3F2C42] text-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-2 shadow-md"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#4ECDC4]" /> Copied Receipt!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" /> Copy Friendship Receipt
                </>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleDownloadCard}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#4ECDC4] hover:bg-[#3FC1B8] text-[#172A2B] font-extrabold text-sm border-2 border-[#2D1E2F] btn-tactile-mint cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" /> Download Keepsake Card
            </motion.button>

            <button
              type="button"
              onClick={onReplay}
              className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-white hover:bg-[#FFF5F8] text-[#6E5A6F] font-bold text-sm border-2 border-[#E3CFD8] cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> Replay / Switch Plan
            </button>
          </div>
        </div>
      </StackCard>
    </div>
  )
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  yBias = 0.5
) {
  const scale = Math.max(w / img.width, h / img.height)
  const drawW = img.width * scale
  const drawH = img.height * scale
  const drawX = x + (w - drawW) / 2
  const drawY = y + (h - drawH) * yBias
  ctx.drawImage(img, drawX, drawY, drawW, drawH)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
