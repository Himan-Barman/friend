import { useEffect, useState } from 'react'
import confetti from 'canvas-confetti'
import { motion } from 'framer-motion'
import {
  Check,
  Copy,
  Download,
  Loader2,
  Mail,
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
}: ActivatedCertificateProps) {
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
            `Cute Roast Poem: Roses are red, Kinder Joys are sweet / ${config.friendName} picked Free Tier and hid every treat / No chocolate for ${config.senderName}, not even one bite / Certified miser… yet still besties for life! 💖💸`,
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

    ctx.fillStyle = '#FFF7F2'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.fillStyle = 'rgba(255, 107, 139, 0.14)'
    ctx.beginPath()
    ctx.arc(140, 120, 180, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(78, 205, 196, 0.18)'
    ctx.beginPath()
    ctx.arc(1060, 640, 210, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 8
    roundRect(ctx, 70, 70, 1060, 620, 42)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#4ECDC4'
    ctx.strokeStyle = '#2D1E2F'
    ctx.lineWidth = 4
    roundRect(ctx, 120, 118, 330, 54, 27)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#172A2B'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText('OFFICIAL BESTIEPASS™', 150, 153)

    ctx.fillStyle = isMiserMode ? '#FFF3CD' : '#FFE8F0'
    ctx.strokeStyle = isMiserMode ? '#EA580C' : '#FF6B8B'
    ctx.lineWidth = 4
    roundRect(ctx, 810, 115, 260, 60, 18)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = isMiserMode ? '#9A3412' : '#D9466A'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText(isMiserMode ? 'MISER MODE 💸' : 'ACTIVATED ✓', 845, 154)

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

    ctx.fillStyle = '#8C768E'
    ctx.font = 'bold 20px monospace'
    ctx.fillText(`PASS ID: ${passCode}`, 120, 646)
    ctx.fillText(`ACTIVATED: ${activationTime}`, 760, 646)

    const link = document.createElement('a')
    link.download = `bestiepass-${config.friendName.toLowerCase().replace(/\s+/g, '-')}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const lastCardContent = (
    <div className="w-full min-h-[480px] md:min-h-[380px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-4 sm:p-7 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] space-y-3.5 sm:space-y-4">
      {isReturningMember && (
        <div className="rounded-xl bg-[#E3FAF4] border border-[#4ECDC4] px-3.5 py-2 text-xs font-extrabold text-[#176E63] text-center">
          ✨ Already Activated for 2027 — No need to renew or purchase again!
        </div>
      )}

      {/* Holographic Official Pass Ticket */}
      <div
        className={`relative overflow-hidden rounded-2xl border-2 border-[#2D1E2F] p-3.5 sm:p-5 bg-gradient-to-br ${
          isMiserMode
            ? 'from-[#FFF8EA] via-[#FFFFFF] to-[#FFF2F6]'
            : 'from-[#FFF3F8] via-[#FFFFFF] to-[#EAFCF7]'
        }`}
      >
        <div className="holo-sheen pointer-events-none absolute inset-0 opacity-65" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-[#2D1E2F] text-[#FFD166] text-[10px] font-extrabold tracking-wider">
                OFFICIAL BESTIEPASS™
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border font-mono font-extrabold text-[10px] tracking-wider ${
                  isMiserMode
                    ? 'bg-[#FFF3CD] border-[#EA580C] text-[#9A3412]'
                    : 'bg-[#D9FBF2] border-[#2B9D8F] text-[#176E63]'
                }`}
              >
                {isMiserMode ? '✓ MISER MODE ($0)' : '✓ ACTIVATED'}
              </span>
            </div>

            <div className="flex items-center gap-3 min-w-0">
              <img
                src={brishtiBaddiePhoto}
                alt={`${config.friendName} VIP`}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover object-[50%_24%] border-2 border-[#2D1E2F] shrink-0 shadow-xs"
              />
              <div className="min-w-0">
                <p className="text-base sm:text-xl font-bold font-display text-[#2D1E2F] truncate">
                  {plan.name} · {plan.priceLabel}
                </p>
                <p className="text-xs font-bold text-[#5C495E] truncate">
                  For {config.friendName} · Issued by {config.senderName}
                </p>
                <p className="text-[11px] font-mono font-bold text-[#7D687F]">
                  {passCode} • {activationTime}
                </p>
              </div>
            </div>
          </div>

          {/* Animated Tier Treat Sticker */}
          <div className="shrink-0 flex flex-col items-center">
            <CuteSticker kind={plan.stickerType} size={64} className="sm:!w-[74px] sm:!h-[74px]" />
          </div>
        </div>
      </div>

      {/* Tier Achievement / Miser Poem Middle Panel */}
      {isMiserMode ? (
        <div className="rounded-2xl bg-gradient-to-br from-[#FFF7E8] to-[#FFF0F6] border-2 border-[#FDBA74] p-4 flex flex-col sm:flex-row items-center gap-3.5">
          <div className="shrink-0">
            <CuteSticker kind="rain-cloud" size={60} />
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
      ) : (
        <div className="rounded-2xl bg-[#FFF9FB] border-2 border-[#EFE0E8] p-3.5 sm:p-4 flex flex-col sm:flex-row items-center gap-3.5">
          {/* Meaningful Animated VIP Trophy Sticker */}
          <div className="shrink-0 flex flex-col items-center justify-center rounded-2xl bg-white border border-[#F0DCE6] px-3 py-2">
            <CuteSticker kind="star-trophy" size={58} />
            <span className="mt-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#9A6800]">
              VIP Unlocked
            </span>
          </div>

          <div className="flex-1 min-w-0 w-full space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <p className="text-xs sm:text-sm font-extrabold text-[#2D1E2F]">
                Included {plan.name} Keepsake Perks ✨
              </p>
              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E6CFD9] text-[10px] font-extrabold text-[#6E5A6F]">
                {plan.paymentMethod}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {plan.features.map((feature) => (
                <div
                  key={feature}
                  className="flex items-start gap-1.5 rounded-xl bg-white border border-[#F1E2EA] px-2.5 py-1.5 text-[11px] font-bold text-[#3F2D42]"
                >
                  <span
                    className="w-4 h-4 rounded-full text-white flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: plan.accentColor }}
                  >
                    <Check className="w-2.5 h-2.5" strokeWidth={3} />
                  </span>
                  <span className="leading-snug">{feature}</span>
                </div>
              ))}
            </div>

            {friendEmail && (
              <p className="text-[11px] font-bold text-[#7D687F] truncate">
                Registered Email: <span className="text-[#2D1E2F]">{friendEmail}</span>
              </p>
            )}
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
              <CuteSticker kind="love-letter" size={48} />
              {emailState.status === 'sending' && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border border-[#A5B4FC] flex items-center justify-center shadow-xs">
                  <Loader2 className="w-3 h-3 animate-spin text-[#354B8C]" />
                </span>
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                {emailState.status === 'sent'
                  ? 'Pass Delivered via Email'
                  : emailState.status === 'sending'
                    ? 'Sending Pass Confirmation...'
                    : 'Pass Ready via Email App'}
              </p>
              <p className="min-w-0 text-xs sm:text-sm font-bold break-words">
                {emailState.message}
              </p>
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
                className="px-3.5 py-2 rounded-xl bg-[#2D1E2F] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#3F2C42] shadow-xs"
              >
                <Mail className="w-3.5 h-3.5" /> Open Draft in Email App
              </a>
            </div>
          )}
        </div>
      )}

      {/* Share & Save Actions */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-0.5">
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleCopyReceipt}
          className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#2D1E2F] hover:bg-[#3F2C42] text-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-2 shadow-md"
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
          className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#4ECDC4] hover:bg-[#3FC1B8] text-[#172A2B] font-extrabold text-sm border-2 border-[#2D1E2F] btn-tactile-mint cursor-pointer inline-flex items-center justify-center gap-2"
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

      {/* Last Card (index 2): Email Status, Pass Receipt Summary & Actions */}
      <StackCard index={2} disableScale>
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
