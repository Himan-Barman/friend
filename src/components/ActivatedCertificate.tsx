import { useEffect, useState } from 'react'
import confetti from 'canvas-confetti'
import { motion } from 'framer-motion'
import {
  Download,
  Loader2,
  Mail,
  PlayCircle,
  RotateCcw,
} from 'lucide-react'
import brishtiBaddiePhoto from '../assets/brishti-baddie.jpg'
import { PERK_ADDONS, SUBSCRIPTION_PLANS } from '../data/plans'
import { buildMailtoFallbackUrl } from '../services/emailService'
import type {
  EmailDeliveryState,
  PersonalizationConfig,
  PlanId,
} from '../types/friendship'
import { PhotoGalleryCard } from './PhotoGalleryCard'
import { StackCard } from './StackCard'
import { CuteSticker } from './Stickers'
import { VideoSurpriseModal } from './VideoSurpriseModal'
import { WriteLetterCard } from './WriteLetterCard'

interface ActivatedCertificateProps {
  config: PersonalizationConfig
  friendEmail: string
  emailState: EmailDeliveryState
  passCode: string
  activationTime: string
  selectedPlan: PlanId
  selectedPerks: string[]
  isReturningMember?: boolean
  onRetryEmail: () => void
  onUpgradePlan: (nextPlan: PlanId) => void
  onReplay: () => void
  onLetterSent?: (message: string) => void
  onOpenVideo?: () => void
}

export function ActivatedCertificate({
  config,
  friendEmail,
  emailState,
  passCode,
  activationTime,
  selectedPlan,
  selectedPerks,
  isReturningMember = false,
  onRetryEmail,
  onUpgradePlan,
  onReplay,
  onLetterSent,
  onOpenVideo,
}: ActivatedCertificateProps) {
  const [videoOpen, setVideoOpen] = useState(false)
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
    if (isReturningMember) return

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
  }, [isMiserMode, isReturningMember])

  const handleDownloadCard = async () => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      try {
        await document.fonts.ready
      } catch {
        // Proceed with fallback fonts if font readiness check rejects
      }
    }

    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1920
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const displayFont = '"Fredoka", "Nunito", sans-serif'
    const bodyFont = '"Nunito", sans-serif'
    const monoFont = '"JetBrains Mono", monospace'

    // Dreamy pastel background with soft blobs & confetti dots
    ctx.fillStyle = '#FFF8F3'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.fillStyle = 'rgba(255, 107, 139, 0.14)'
    ctx.beginPath()
    ctx.arc(140, 210, 240, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(78, 205, 196, 0.18)'
    ctx.beginPath()
    ctx.arc(960, 1680, 270, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(255, 224, 130, 0.22)'
    ctx.beginPath()
    ctx.arc(930, 620, 210, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(255, 107, 139, 0.12)'
    for (let gx = 32; gx < canvas.width; gx += 44) {
      for (let gy = 32; gy < canvas.height; gy += 44) {
        ctx.beginPath()
        ctx.arc(gx, gy, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Hard comic shadow + Main Poster Card Frame
    ctx.fillStyle = '#2D1E2F'
    roundRect(ctx, 68, 82, 968, 1784, 52)
    ctx.fill()

    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 8
    roundRect(ctx, 56, 68, 968, 1784, 52)
    ctx.fill()
    ctx.stroke()

    // Dashed pastel inner trim
    ctx.save()
    ctx.strokeStyle = '#F7C6D6'
    ctx.lineWidth = 3
    ctx.setLineDash([10, 10])
    roundRect(ctx, 82, 94, 916, 1732, 38)
    ctx.stroke()
    ctx.restore()

    // Header Badges
    ctx.fillStyle = '#2D1E2F'
    roundRect(ctx, 114, 126, 395, 52, 26)
    ctx.fill()
    ctx.fillStyle = '#FFD166'
    ctx.font = `800 22px ${bodyFont}`
    ctx.textAlign = 'center'
    ctx.fillText('🍓 OFFICIAL BESTIEPASS™', 311, 160)

    ctx.fillStyle = isMiserMode ? '#FFF3CD' : '#D9FBF2'
    ctx.strokeStyle = isMiserMode ? '#EA580C' : '#2B9D8F'
    ctx.lineWidth = 3.5
    roundRect(ctx, 694, 126, 272, 52, 26)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = isMiserMode ? '#9A3412' : '#176E63'
    ctx.font = `800 21px ${monoFont}`
    ctx.fillText(isMiserMode ? 'MISER MODE 💸' : 'ACTIVATED ✓', 830, 160)

    // Funny Celebratory Title + Subtitle Pill
    const funnyHeading = isMiserMode
      ? 'CUTEST MISER AWARD 🏆'
      : selectedPlan === 'soulmate-vip'
        ? 'CHOCOLATE ROYALTY PASS 👑'
        : 'BESTIES FOR LIFE PASS 💖'
    ctx.fillStyle = '#2D1E2F'
    ctx.font = `700 54px ${displayFont}`
    ctx.textAlign = 'center'
    ctx.fillText(funnyHeading, 540, 252, 850)

    ctx.fillStyle = '#FFF0F6'
    ctx.strokeStyle = '#FFC2D4'
    ctx.lineWidth = 2.5
    roundRect(ctx, 150, 282, 780, 50, 25)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#D9466A'
    ctx.font = `800 22px ${bodyFont}`
    ctx.fillText(
      isMiserMode
        ? `Zero snacks paid... still stuck with ${config.senderName} forever! 😂`
        : `Officially tolerating ${config.senderName}'s chaos (no uninstall button!)`,
      540,
      315,
      740
    )

    // Decorative Sparkle Stars around Polaroids
    drawStarSparkle(ctx, 162, 415, 22, '#FFD166')
    drawStarSparkle(ctx, 902, 430, 24, '#FF6B8B')
    drawStarSparkle(ctx, 560, 835, 18, '#4ECDC4')

    // Big Tilted Real Baddie Polaroid Portrait
    ctx.save()
    ctx.translate(362, 620)
    ctx.rotate(-0.07)
    ctx.fillStyle = '#2D1E2F'
    roundRect(ctx, -187, -225, 390, 470, 32)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 6
    roundRect(ctx, -195, -235, 390, 470, 32)
    ctx.fill()
    ctx.stroke()

    try {
      const baddieImg = await loadImage(brishtiBaddiePhoto)
      ctx.save()
      roundRect(ctx, -173, -213, 346, 372, 22)
      ctx.clip()
      drawCoverImage(ctx, baddieImg, -173, -213, 346, 372, 0.24)
      ctx.restore()
      ctx.strokeStyle = '#2D1E2F'
      ctx.lineWidth = 3
      roundRect(ctx, -173, -213, 346, 372, 22)
      ctx.stroke()
    } catch {
      // Skip portrait if decode fails
    }

    ctx.fillStyle = '#2D1E2F'
    roundRect(ctx, -155, 174, 310, 44, 22)
    ctx.fill()
    ctx.fillStyle = '#FFD166'
    ctx.font = `800 20px ${bodyFont}`
    ctx.textAlign = 'center'
    ctx.fillText('😎 CERTIFIED REAL BADDIE', 0, 203)
    ctx.restore()

    // Tilted Companion Plan Gift Card (Kinder Joy / Chocolate / $0 Miser)
    ctx.save()
    ctx.translate(760, 665)
    ctx.rotate(0.08)
    ctx.fillStyle = '#2D1E2F'
    roundRect(ctx, -142, -168, 300, 360, 28)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 5
    roundRect(ctx, -150, -178, 300, 360, 28)
    ctx.fill()
    ctx.stroke()

    if (plan.photoSrc) {
      try {
        const treatImg = await loadImage(plan.photoSrc)
        ctx.save()
        roundRect(ctx, -130, -158, 260, 255, 20)
        ctx.clip()
        drawCoverImage(ctx, treatImg, -130, -158, 260, 255, 0.5)
        ctx.restore()
        ctx.strokeStyle = '#E6CFD9'
        ctx.lineWidth = 2.5
        roundRect(ctx, -130, -158, 260, 255, 20)
        ctx.stroke()
      } catch {
        // Skip gift image if decode fails
      }
    } else {
      ctx.fillStyle = '#EEF1FF'
      roundRect(ctx, -130, -158, 260, 255, 20)
      ctx.fill()
      ctx.fillStyle = '#4F46E5'
      ctx.font = `700 84px ${displayFont}`
      ctx.textAlign = 'center'
      ctx.fillText('$0', 0, -24)
      ctx.font = `800 24px ${bodyFont}`
      ctx.fillText('MISER TAX 🥺', 0, 32)
    }

    ctx.fillStyle = isMiserMode ? '#FFF3CD' : '#FFE8F0'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 2.5
    roundRect(ctx, -125, 114, 250, 44, 22)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#2D1E2F'
    ctx.font = `800 19px ${bodyFont}`
    ctx.textAlign = 'center'
    ctx.fillText(
      plan.photoSrc ? `🎁 ${plan.priceLabel.toUpperCase()} TAX` : '💸 ZERO SNACKS PAID',
      0,
      143,
      230
    )
    ctx.restore()

    // Identity & Membership Details Panel
    ctx.fillStyle = '#FFF7FA'
    ctx.strokeStyle = '#F2D2DF'
    ctx.lineWidth = 3.5
    roundRect(ctx, 114, 902, 852, 210, 30)
    ctx.fill()
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = '#D9466A'
    ctx.font = `800 20px ${bodyFont}`
    ctx.fillText('ACTIVE FRIENDSHIP LICENSE', 150, 948)

    ctx.fillStyle = '#2D1E2F'
    ctx.font = `700 40px ${displayFont}`
    ctx.fillText(
      `${config.friendName} & ${config.senderName}`,
      150,
      1000,
      780
    )

    ctx.fillStyle = '#5C495E'
    ctx.font = `700 25px ${bodyFont}`
    ctx.fillText(
      `Plan: ${plan.name} (${plan.priceLabel})  •  ${plan.paymentMethod}`,
      150,
      1046,
      780
    )

    ctx.fillStyle = '#7D687F'
    ctx.font = `700 21px ${bodyFont}`
    ctx.fillText(
      isMiserMode
        ? `Activated by ${config.friendName}  •  Besties with ${config.senderName} 💖`
        : `Activated by ${config.friendName}  •  Treat for ${config.senderName} 💖`,
      150,
      1088,
      780
    )

    // Funny Cute Clauses / Roast Poem Box
    ctx.fillStyle = '#FFFDF7'
    roundRect(ctx, 114, 1138, 852, 314, 30)
    ctx.fill()
    ctx.save()
    ctx.strokeStyle = isMiserMode ? '#FDBA74' : '#4ECDC4'
    ctx.lineWidth = 3.5
    ctx.setLineDash([8, 8])
    roundRect(ctx, 114, 1138, 852, 314, 30)
    ctx.stroke()
    ctx.restore()

    ctx.textAlign = 'left'
    ctx.fillStyle = isMiserMode ? '#9A3412' : '#176E63'
    ctx.font = `800 20px ${bodyFont}`
    ctx.fillText(
      isMiserMode
        ? `📜 MISER ROAST FOR ${config.friendName.toUpperCase()}`
        : '😂 SEALED FRIENDSHIP CLAUSES',
      150,
      1186,
      540
    )

    // Tilted Stamp Badge in top-right of Clauses Box
    ctx.save()
    ctx.translate(835, 1178)
    ctx.rotate(-0.08)
    ctx.fillStyle = '#FFE8F0'
    ctx.strokeStyle = '#FF4D6D'
    ctx.lineWidth = 3.5
    roundRect(ctx, -104, -24, 208, 48, 12)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#D90429'
    ctx.font = `800 19px ${monoFont}`
    ctx.textAlign = 'center'
    ctx.fillText('NO REFUNDS!', 0, 7)
    ctx.restore()

    const clauseLines = isMiserMode
      ? [
          'Roses are red, Kinder Joys are sweet,',
          `${config.friendName} picked Free Tier and hid every treat!`,
          `No chocolate for ${config.senderName}, not even one bite —`,
          'Certified cutest miser, yet besties for life! 💖🍫',
        ]
      : [
          `✓ Tolerate ${config.senderName}'s bakbak & terrible jokes forever`,
          '✓ Kailash Yatra bucket-list trip officially locked in! 🏔️',
          '✓ 2AM overthinking hotline + hype-squad 24/7 active',
          '✓ No Ghosting, Zero Expiry Date on Memories! 💖',
        ]

    ctx.textAlign = 'left'
    ctx.fillStyle = '#3F2D42'
    ctx.font = isMiserMode
      ? `italic 700 25px ${bodyFont}`
      : `700 25px ${bodyFont}`
    let clauseY = 1244
    for (const line of clauseLines) {
      clauseY = drawWrappedText(ctx, line, 150, clauseY, 760, 34) + 12
    }

    // Cute Funny Warning Pill
    ctx.fillStyle = '#FFF6D6'
    ctx.strokeStyle = '#FFE082'
    ctx.lineWidth = 3
    roundRect(ctx, 114, 1478, 852, 86, 24)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#6B4B00'
    ctx.font = `800 22px ${bodyFont}`
    ctx.textAlign = 'center'
    ctx.fillText(
      isMiserMode
        ? `Next time bring snacks pls — ${config.senderName} is waiting 🥺🍫`
        : `Warning: Accepting ${config.senderName}'s weirdness is now lifetime-binding! ⚖️💗`,
      540,
      1529,
      810
    )

    // Perforated Ticket Tear-Line & Semicircle Notches
    ctx.fillStyle = '#FFF8F3'
    ctx.beginPath()
    ctx.arc(56, 1608, 28, -Math.PI / 2, Math.PI / 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(1024, 1608, 28, Math.PI / 2, -Math.PI / 2)
    ctx.fill()

    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(56, 1608, 28, -Math.PI / 2, Math.PI / 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(1024, 1608, 28, Math.PI / 2, -Math.PI / 2)
    ctx.stroke()

    ctx.save()
    ctx.strokeStyle = '#D8C2CE'
    ctx.lineWidth = 3.5
    ctx.setLineDash([12, 12])
    ctx.beginPath()
    ctx.moveTo(96, 1608)
    ctx.lineTo(984, 1608)
    ctx.stroke()
    ctx.restore()

    // Bottom Barcode + Pass ID + Lifetime Footer
    drawBarcode(ctx, 122, 1646, 270, 92, passCode)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#2D1E2F'
    ctx.font = `800 24px ${monoFont}`
    ctx.fillText(`PASS ID: ${passCode}`, 956, 1676)
    ctx.fillStyle = '#6E5A6F'
    ctx.font = `700 22px ${monoFont}`
    ctx.fillText(`ACTIVATED: ${activationTime}`, 956, 1714)
    ctx.fillStyle = '#2B9D8F'
    ctx.font = `800 22px ${monoFont}`
    ctx.fillText('VALIDITY: LIFETIME ∞', 956, 1752)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#8B738E'
    ctx.font = `700 20px ${bodyFont}`
    ctx.fillText(
      'BESTIEPASS™ COLLECTIBLE • POWERED BY BAKBAK & MEMES ✨',
      540,
      1806
    )

    const link = document.createElement('a')
    link.download = `bestiepass-${config.friendName.toLowerCase().replace(/\s+/g, '-')}-portrait.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const lastCardContent = (
    <div className="w-full min-h-[590px] sm:min-h-0 flex flex-col justify-between sm:justify-center rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] px-4 py-7 sm:px-7 sm:py-[38px] shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] space-y-5 sm:space-y-4">
      {isReturningMember && (
        <div className="rounded-xl bg-[#E3FAF4] border border-[#4ECDC4] px-3.5 py-2 text-xs font-extrabold text-[#176E63] text-center">
          ✨ Already Activated for 2027 — No need to renew or purchase again!
        </div>
      )}

      {/* Clean VIP Pass Header with Baddie Photo & Plan Gift Photo */}
      <div
        className={`relative overflow-hidden rounded-2xl border-2 border-[#2D1E2F] p-5 sm:p-5 bg-gradient-to-br ${
          isMiserMode
            ? 'from-[#FFF8EA] via-[#FFFFFF] to-[#FFF2F6]'
            : 'from-[#FFF3F8] via-[#FFFFFF] to-[#EAFCF7]'
        }`}
      >
        <div className="holo-sheen pointer-events-none absolute inset-0 opacity-55" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-4">
          <div className="min-w-0 flex-1 space-y-2 sm:space-y-1.5 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
              <span
                className={`px-2.5 py-0.5 rounded-full border font-mono font-extrabold text-[10px] tracking-wider ${
                  isMiserMode
                    ? 'bg-[#FFF3CD] border-[#EA580C] text-[#9A3412]'
                    : 'bg-[#D9FBF2] border-[#2B9D8F] text-[#176E63]'
                }`}
              >
                {isMiserMode ? '✓ MISER MODE ($0)' : '✓ ACTIVATED'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E6CFD9] font-mono text-[10px] font-bold text-[#6E5A6F]">
                {passCode}
              </span>
            </div>

            <p className="text-xl sm:text-2xl font-bold font-display text-[#2D1E2F] leading-tight">
              {plan.name} · {plan.priceLabel}
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#5C495E]">
              Activated by {config.friendName} ·{' '}
              {isMiserMode
                ? `Besties with ${config.senderName}`
                : `Treat for ${config.senderName} 💖`}
            </p>
            <p className="text-[11px] font-semibold text-[#7D687F] truncate">
              {activationTime}
              {friendEmail ? ` · ${friendEmail}` : ''}
            </p>
          </div>

          {/* Baddie Photo + Animated Plan Gift Photo */}
          <div className="shrink-0 flex items-center justify-center gap-3.5 sm:gap-3">
            <motion.div
              whileHover={{ rotate: 0, scale: 1.04 }}
              className="relative -rotate-2 rounded-2xl bg-white p-1.5 sm:p-1 border-2 border-[#2D1E2F] shadow-[0_3px_0_#2D1E2F]"
            >
              <img
                src={brishtiBaddiePhoto}
                alt={`${config.friendName} real baddie`}
                className="w-20 h-24 sm:w-[76px] sm:h-[92px] rounded-xl object-cover object-[50%_24%]"
              />
              <span className="block mt-1 text-center text-[9.5px] sm:text-[9px] font-extrabold tracking-wider text-[#2D1E2F]">
                😎 BADDIE
              </span>
            </motion.div>

            {plan.photoSrc ? (
              <motion.div
                animate={{ y: [0, -4, 0], rotate: [2, -1, 2] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                className="relative rounded-2xl bg-white p-1.5 sm:p-1 border-2 border-[#2D1E2F] shadow-[0_3px_0_#2D1E2F]"
              >
                <img
                  src={plan.photoSrc}
                  alt={plan.photoAlt ?? plan.priceLabel}
                  className="w-20 h-24 sm:w-[76px] sm:h-[92px] rounded-xl object-cover"
                />
                <span className="block mt-1 text-center text-[9.5px] sm:text-[9px] font-extrabold tracking-tight text-[#D9466A] max-w-[82px] sm:max-w-[76px] truncate">
                  {plan.priceLabel}
                </span>
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center px-2">
                <CuteSticker kind={plan.stickerType} size={76} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cute Bestie Miser Poem & Quick Upgrade (only when renewed on Free) */}
      {isMiserMode && (
        <div className="rounded-2xl bg-gradient-to-br from-[#FFF7E8] to-[#FFF0F6] border-2 border-[#FDBA74] p-4 flex flex-col sm:flex-row items-center gap-3.5">
          <div className="shrink-0">
            <CuteSticker kind="rain-cloud" size={56} />
          </div>
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
            <p className="text-xs sm:text-sm font-extrabold text-[#9A3412]">
              📜 Miser Poem for {config.friendName} (From Hungry {config.senderName}) 🥺
            </p>
            <p className="rounded-xl bg-white border border-dashed border-[#F7B98A] px-3 py-2 text-xs font-bold text-[#3F2D42] italic leading-relaxed">
              Roses are red, Kinder Joys are sweet / You picked the Free Tier and hid
              every treat / No chocolate for {config.senderName}, not even one bite /
              Certified miser… yet still my bestie for life! 💖🍫
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => onUpgradePlan('bestie-pro')}
                className="px-3 py-1.5 rounded-xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer"
              >
                Okay fine, 1 Kinder Joy 🥚
              </button>
              <button
                type="button"
                onClick={() => onUpgradePlan('soulmate-vip')}
                className="px-3 py-1.5 rounded-xl bg-[#4ECDC4] hover:bg-[#3FC1B8] text-[#172A2B] text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer"
              >
                Fine, 1 Chocolate Bar 🍫
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Delivery Status Banner with Animated Flying Letter Sticker */}
      {emailState.status !== 'idle' && (
        <div
          className={`rounded-2xl border-2 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            emailState.status === 'sent'
              ? 'bg-[#EAFCF7] border-[#4ECDC4] text-[#176E63]'
              : emailState.status === 'sending'
                ? 'bg-[#EEF1FF] border-[#A5B4FC] text-[#354B8C]'
                : 'bg-[#FFF6E5] border-[#FDBA74] text-[#9A3412]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <CuteSticker kind="love-letter" size={44} />
              {emailState.status === 'sending' && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border border-[#A5B4FC] flex items-center justify-center shadow-xs">
                  <Loader2 className="w-3 h-3 animate-spin text-[#354B8C]" />
                </span>
              )}
            </div>
            <p className="min-w-0 text-xs sm:text-sm font-bold break-words">
              {emailState.message}
            </p>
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
                className="px-3.5 py-2 rounded-xl bg-[#2D1E2F] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#3F2C42] shadow-xs"
              >
                <Mail className="w-3.5 h-3.5" /> Open Draft in Email App
              </a>
            </div>
          )}
        </div>
      )}

      {/* Video & Save Actions */}
      <div className="flex flex-col items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            onOpenVideo?.()
            setVideoOpen(true)
          }}
          className="w-full sm:w-auto sm:min-w-[260px] px-6 py-3 rounded-2xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white font-display font-bold text-sm border-2 border-[#2D1E2F] btn-tactile-pink cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <PlayCircle className="w-4 h-4" /> Watch Special Bestie Video 🎬
        </motion.button>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 w-full">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleDownloadCard}
            className="w-full sm:w-auto sm:min-w-[260px] px-6 py-3 rounded-2xl bg-[#4ECDC4] hover:bg-[#3FC1B8] text-[#172A2B] font-extrabold text-sm border-2 border-[#2D1E2F] btn-tactile-mint cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" /> Download Keepsake Card
          </motion.button>

          {!isReturningMember && (
            <button
              type="button"
              onClick={onReplay}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-white hover:bg-[#FFF5F8] text-[#6E5A6F] font-bold text-sm border-2 border-[#E3CFD8] cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> Replay / Switch Plan
            </button>
          )}
        </div>
      </div>

      <VideoSurpriseModal
        open={videoOpen}
        friendName={config.friendName}
        onClose={() => setVideoOpen(false)}
        onDownloadStarted={onLetterSent}
      />
    </div>
  )

  if (isReturningMember) {
    return lastCardContent
  }

  return (
    <div className="w-full">
      {/* Middle Card (index 1): Interactive Bestie Photo Gallery */}
      <StackCard index={1}>
        <PhotoGalleryCard />
      </StackCard>

      {/* Card before Certificate (index 2): Optional Letter Back to Sender */}
      <StackCard index={2}>
        <WriteLetterCard
          friendName={config.friendName}
          friendEmail={friendEmail}
          senderName={config.senderName}
          ownerEmail={config.ownerEmail}
          planName={plan.name}
          passCode={passCode}
          onLetterSent={onLetterSent}
        />
      </StackCard>

      {/* Last Card (index 3): Email Status, Pass Receipt Summary & Actions */}
      <StackCard index={3} disableScale>
        {lastCardContent}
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

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ')
  let line = ''
  let currentY = y

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (ctx.measureText(candidate).width > maxWidth && line) {
      ctx.fillText(line, x, currentY)
      line = word
      currentY += lineHeight
    } else {
      line = candidate
    }
  }

  if (line) {
    ctx.fillText(line, x, currentY)
    currentY += lineHeight
  }

  return currentY
}

function drawStarSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill: string
) {
  ctx.save()
  ctx.fillStyle = fill
  ctx.strokeStyle = '#2D1E2F'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(cx, cy - radius)
  ctx.lineTo(cx + radius * 0.28, cy - radius * 0.28)
  ctx.lineTo(cx + radius, cy)
  ctx.lineTo(cx + radius * 0.28, cy + radius * 0.28)
  ctx.lineTo(cx, cy + radius)
  ctx.lineTo(cx - radius * 0.28, cy + radius * 0.28)
  ctx.lineTo(cx - radius, cy)
  ctx.lineTo(cx - radius * 0.28, cy - radius * 0.28)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: string
) {
  ctx.save()
  ctx.fillStyle = '#2D1E2F'
  let cursor = x
  let idx = 0
  while (cursor < x + w - 6) {
    const code = seed.charCodeAt(idx % Math.max(seed.length, 1)) || 65
    const barW = ((code + idx * 3) % 4) * 2 + 2
    const gapW = ((code + idx) % 3) * 2 + 3
    if (cursor + barW <= x + w) {
      ctx.fillRect(cursor, y, barW, h - 18)
    }
    cursor += barW + gapW
    idx += 1
  }
  ctx.font = 'bold 16px "JetBrains Mono", monospace'
  ctx.textAlign = 'left'
  ctx.fillText(`*${seed}*`, x, y + h)
  ctx.restore()
}
