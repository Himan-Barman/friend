import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLenis } from 'lenis/react'
import { ArrowLeft, Camera, Sparkles, Volume2, VolumeX } from 'lucide-react'
import brishtiBaddiePhoto from './assets/brishti-baddie.jpg'
import { ActivatedCertificate } from './components/ActivatedCertificate'
import { FloatingStickerField } from './components/FloatingStickerField'
import {
  PrivilegesCard,
  PromiseCard,
  RenewalLetterCard,
  TermsConditionsCard,
} from './components/LetterSectionCards'
import { NewYearCountdownGate } from './components/NewYearCountdownGate'
import { OpeningSplash } from './components/OpeningSplash'
import { PhotoGalleryCard } from './components/PhotoGalleryCard'
import { SubscriptionTierCard } from './components/PlanSelector'
import { RenewalDecisionPanel } from './components/RenewalDecisionPanel'
import { StackCard } from './components/StackCard'
import { CuteSticker, MochiMascotSticker } from './components/Stickers'
import { WriteLetterCard } from './components/WriteLetterCard'
import { DEFAULT_PERSONALIZATION, PERK_ADDONS, SUBSCRIPTION_PLANS } from './data/plans'
import { sendRenewalEmails } from './services/emailService'
import { rememberSavedEmail } from './services/googleAuth'
import { fetchServerNowMs, UNLOCK_TARGET_MS } from './services/newYearClock'
import type {
  EmailDeliveryState,
  FlowStage,
  MascotMood,
  PersonalizationConfig,
  PlanId,
  SavedSubscription,
} from './types/friendship'

const STORAGE_KEY = 'bestiepass_personalization_v2'
const SUBSCRIPTION_STORAGE_KEY = 'bestiepass_active_subscription_v1'
const MUSIC_SRC = '/audio/pascal-friendships.mp3'
const MUSIC_LOOP_START_SEC = 44

const HERO_STICKERS = [
  {
    kind: 'disco-heart' as const,
    label: 'Sparkle',
    toast: 'Heart sparkles activated! 💖',
  },
  {
    kind: 'kinder-joy' as const,
    label: 'Kinder Joy',
    toast: 'Kinder Joy surprise unlocked! 🥚',
  },
  {
    kind: 'chocolate-bar' as const,
    label: 'Chocolate',
    toast: 'Chocolate tax approved! 🍫',
  },
  {
    kind: 'sparkle-cat' as const,
    label: 'Bestie Cat',
    toast: 'Purr-fect bestie energy! 🐱',
  },
  {
    kind: 'love-letter' as const,
    label: 'Bestie Mail',
    toast: 'You got bestie mail! 💌',
  },
]

function getSavedSubscription(): SavedSubscription | null {
  try {
    const raw = window.localStorage.getItem(SUBSCRIPTION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SavedSubscription>
    if (parsed.selectedPlan && parsed.passCode && parsed.activationTime) {
      return {
        friendEmail: parsed.friendEmail || '',
        selectedPlan: parsed.selectedPlan,
        selectedPerks: Array.isArray(parsed.selectedPerks)
          ? parsed.selectedPerks
          : PERK_ADDONS.slice(0, 4).map((p) => p.id),
        passCode: parsed.passCode,
        activationTime: parsed.activationTime,
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return null
}

function saveSubscriptionToStorage(sub: SavedSubscription) {
  try {
    window.localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(sub))
  } catch {
    // Ignore storage write errors
  }
  rememberSavedEmail(sub.friendEmail)
}

function getInitialConfig(): PersonalizationConfig {
  const params = new URLSearchParams(window.location.search)
  const hasUrlParams =
    params.has('to') ||
    params.has('from') ||
    params.has('owner') ||
    params.has('note') ||
    params.has('years')

  if (hasUrlParams) {
    return {
      friendName: params.get('to') || DEFAULT_PERSONALIZATION.friendName,
      senderName: params.get('from') || DEFAULT_PERSONALIZATION.senderName,
      ownerEmail: params.get('owner') || DEFAULT_PERSONALIZATION.ownerEmail,
      yearsLabel: params.get('years') || DEFAULT_PERSONALIZATION.yearsLabel,
      customNote: params.get('note') || DEFAULT_PERSONALIZATION.customNote,
    }
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved) {
      return { ...DEFAULT_PERSONALIZATION, ...JSON.parse(saved) }
    }
  } catch {
    // Fallback to defaults if localStorage unavailable
  }
  return DEFAULT_PERSONALIZATION
}

export function App() {
  const [config] = useState<PersonalizationConfig>(getInitialConfig)
  const [devBypassed, setDevBypassed] = useState(false)
  const [serverSynced, setServerSynced] = useState(false)
  const [verifyingTime, setVerifyingTime] = useState(
    () => import.meta.env.PROD && Date.now() >= UNLOCK_TARGET_MS
  )
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, UNLOCK_TARGET_MS - Date.now())
  )
  const clockAnchorRef = useRef<{ baseMs: number; perfMs: number } | null>(null)
  const bouquetTimeRef = useRef(0)

  useEffect(() => {
    clockAnchorRef.current = {
      baseMs: Date.now(),
      perfMs: performance.now(),
    }

    let cancelled = false

    const syncServerTime = async () => {
      const serverMs = await fetchServerNowMs()
      if (cancelled) return
      if (serverMs !== null) {
        clockAnchorRef.current = {
          baseMs: serverMs,
          perfMs: performance.now(),
        }
        setServerSynced(true)
        setRemainingMs(Math.max(0, UNLOCK_TARGET_MS - serverMs))
      }
      setVerifyingTime(false)
    }

    void syncServerTime()

    const tickInterval = window.setInterval(() => {
      const anchor = clockAnchorRef.current
      const nowMs = anchor
        ? anchor.baseMs + (performance.now() - anchor.perfMs)
        : Date.now()
      const nextRemaining = Math.max(0, UNLOCK_TARGET_MS - nowMs)
      setRemainingMs(nextRemaining)
      if (nextRemaining <= 0) {
        window.clearInterval(tickInterval)
      }
    }, 250)

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncServerTime()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelled = true
      window.clearInterval(tickInterval)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  const isBypassed = import.meta.env.DEV && devBypassed
  const isLocked = !isBypassed && (verifyingTime || remainingMs > 0)

  if (isLocked) {
    return (
      <NewYearCountdownGate
        friendName={config.friendName}
        senderName={config.senderName}
        bouquetTimeRef={bouquetTimeRef}
        remainingMs={remainingMs}
        serverSynced={serverSynced}
        verifyingTime={verifyingTime}
        allowDevBypass={import.meta.env.DEV}
        onDevBypass={() => {
          if (import.meta.env.DEV) {
            setDevBypassed(true)
          }
        }}
      />
    )
  }

  return <PortalContent config={config} bouquetTimeRef={bouquetTimeRef} />
}

function PortalContent({ config, bouquetTimeRef }: { config: PersonalizationConfig; bouquetTimeRef: RefObject<number> }) {
  const [initialSub] = useState<SavedSubscription | null>(getSavedSubscription)
  const [friendEmail, setFriendEmail] = useState(
    () => initialSub?.friendEmail ?? ''
  )
  const [emailState, setEmailState] = useState<EmailDeliveryState>({
    status: 'idle',
    message: '',
  })
  const [passCode, setPassCode] = useState(
    () =>
      initialSub?.passCode ??
      `BST-${Math.floor(1000 + Math.random() * 9000)}-VIP`
  )
  const [activationTime, setActivationTime] = useState(
    () =>
      initialSub?.activationTime ??
      new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
  )
  const [stage, setStage] = useState<FlowStage>(() =>
    initialSub ? 'member' : 'review'
  )
  const [showOpening, setShowOpening] = useState(true)
  const [showGalleryOnly, setShowGalleryOnly] = useState(false)
  const [hoverMood, setHoverMood] = useState<MascotMood | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(
    () => initialSub?.selectedPlan ?? 'soulmate-vip'
  )
  const [selectedPerks] = useState<string[]>(
    () =>
      initialSub?.selectedPerks ?? PERK_ADDONS.map((p) => p.id)
  )
  const [stickerToast, setStickerToast] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const attemptedAutoplayRef = useRef(false)
  const [audioReady, setAudioReady] = useState(false)
  const [isMusicPlaying, setIsMusicPlaying] = useState(false)

  const lenis = useLenis()

  const getMusicLoopStart = (el: HTMLAudioElement) =>
    Number.isFinite(el.duration) && el.duration > MUSIC_LOOP_START_SEC
      ? MUSIC_LOOP_START_SEC
      : 0

  const startMusicFromLoopPoint = useCallback(() => {
    const el = audioRef.current
    if (!el || el.error) return
    const loopStart = getMusicLoopStart(el)
    if (el.currentTime < loopStart) {
      el.currentTime = loopStart
    }
    if (el.paused) {
      el.play()
        .then(() => setIsMusicPlaying(true))
        .catch(() => setIsMusicPlaying(false))
    }
  }, [])

  const pauseBackgroundMusic = useCallback(() => {
    const el = audioRef.current
    if (el && !el.paused) {
      el.pause()
      setIsMusicPlaying(false)
    }
  }, [])

  const toggleMusic = () => {
    const el = audioRef.current
    if (!el || !audioReady) return
    if (el.paused) {
      startMusicFromLoopPoint()
    } else {
      el.pause()
      setIsMusicPlaying(false)
    }
  }

  const handleCloseOpening = useCallback(() => {
    setShowOpening(false)
  }, [])

  useEffect(() => {
    if (!lenis) return
    if (showOpening) {
      lenis.stop()
    } else {
      lenis.start()
      lenis.resize()
    }
  }, [lenis, showOpening])

  useEffect(() => {
    if (!lenis) return
    const rafId = window.requestAnimationFrame(() => {
      lenis.resize()
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [lenis, stage, selectedPlan, showGalleryOnly])

  const scrollToTop = useCallback(() => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 0.9 })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [lenis])

  const showToast = (msg: string) => {
    setStickerToast(msg)
    window.setTimeout(() => {
      setStickerToast((current) => (current === msg ? null : current))
    }, 2200)
  }

  const mascotMood: MascotMood = useMemo(() => {
    if (stage === 'activated' || stage === 'member') {
      return selectedPlan === 'starter' ? 'pleading' : 'celebrating'
    }
    if (stage === 'paused') return 'paused'
    if (stage === 'cancel-1' || stage === 'cancel-2') return 'pleading'
    if (stage === 'review' && selectedPlan === 'starter') return 'pleading'
    return hoverMood ?? 'hopeful'
  }, [stage, selectedPlan, hoverMood])

  const mascotQuip = useMemo(() => {
    if (
      (stage === 'activated' || stage === 'member') &&
      selectedPlan === 'starter'
    ) {
      return `Free tier?! Cute little miser ${config.friendName} kept all the snacks from ${config.senderName} 🥺💸`
    }
    if (stage === 'review' && selectedPlan === 'starter') {
      return `Free Tier?! ${config.senderName} is sad & angry — not talking to you if you pick this! 🥺😠`
    }
    switch (mascotMood) {
      case 'excited':
        return 'YESSS!! Click that shiny button!! ✨💖'
      case 'pleading':
        return 'Wait pls don’t cancel me!! I have snacks 🥺💧'
      case 'paused':
        return 'Sitting in the corner waiting for u... 🌧️'
      case 'celebrating':
        return 'BESTIE STATUS SECURED!! 🎉🍫✨'
      default:
        return null
    }
  }, [stage, selectedPlan, mascotMood, config.friendName, config.senderName])

  const isActivated = stage === 'activated' || stage === 'member'
  const activePlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan) ?? SUBSCRIPTION_PLANS[2]

  const heroSubtext = useMemo(() => {
    if (isActivated) {
      if (selectedPlan === 'starter') {
        return `Officially locked in for 2027, ${config.friendName}! Even though ${config.senderName} got zero snacks on Free Tier, our friendship pass is active for life — unlimited memes, 2AM rants, and lifelong chaos included (treats owed anytime 😉).`
      }
      if (selectedPlan === 'bestie-pro') {
        return `Woohoo, ${config.friendName}! You activated ${activePlan.name} (${activePlan.priceLabel} 🥚) — nonstop 2AM bakbak, overly dramatic poems, terrible jokes, and lifelong memories with ${config.senderName} are officially locked in forever!`
      }
      return `Sweetest VIP unlocked, ${config.friendName}! You activated ${activePlan.name} (${activePlan.priceLabel} 🍫) — breaking-news gossip, random surprises, full craziness, Kailash Yatra promises, and lifetime bestie privileges with ${config.senderName} are officially active!`
    }
    if (stage === 'paused') {
      return `All your inside jokes, memes, and snack credits with ${config.senderName} are safely waiting whenever you're ready to hit reactivate, ${config.friendName}! 🥺`
    }
    return config.customNote
  }, [
    isActivated,
    selectedPlan,
    stage,
    config.friendName,
    config.senderName,
    config.customNote,
    activePlan.name,
    activePlan.priceLabel,
  ])

  const handleAdvanceCancel = () => {
    setHoverMood(null)
    setStage((prev) => {
      if (prev === 'review') return 'cancel-1'
      if (prev === 'cancel-1') return 'cancel-2'
      return 'paused'
    })
  }

  const dispatchRenewalEmails = async (planId: PlanId, isUpgrade = false) => {
    const plan =
      SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[2]
    const chosenPerks = PERK_ADDONS.filter((p) => selectedPerks.includes(p.id))

    setEmailState({
      status: 'sending',
      message: `Sending renewal emails to ${friendEmail} & ${config.ownerEmail}...`,
    })

    const result = await sendRenewalEmails({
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
      isMiserMode: planId === 'starter',
      selectedPerks: chosenPerks,
      totalPerksCount: PERK_ADDONS.length,
      passId: passCode,
      activatedDate: activationTime,
      isUpgrade,
    })

    setEmailState(result)
    if (result.status === 'sent') {
      showToast('Renewal emails delivered! 💌')
    }
  }

  const handleActivate = () => {
    setHoverMood(null)
    setStage('activated')
    saveSubscriptionToStorage({
      friendEmail,
      selectedPlan,
      selectedPerks,
      passCode,
      activationTime,
    })
    scrollToTop()
    void dispatchRenewalEmails(selectedPlan, false)
  }

  const handleResetSavedPass = () => {
    try {
      window.localStorage.removeItem(SUBSCRIPTION_STORAGE_KEY)
    } catch {
      // Ignore storage failures
    }
    setPassCode(`BST-${Math.floor(1000 + Math.random() * 9000)}-VIP`)
    setActivationTime(
      new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    )
    setEmailState({ status: 'idle', message: '' })
    setStage('review')
    scrollToTop()
  }

  return (
    <div className="bestie-portal relative min-h-screen flex flex-col">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <audio
        ref={audioRef}
        src={MUSIC_SRC}
        preload="auto"
        onCanPlay={(e) => {
          const el = e.currentTarget
          setAudioReady(true)
          if (!attemptedAutoplayRef.current) {
            attemptedAutoplayRef.current = true
            startMusicFromLoopPoint()
          }
          if (el.currentTime < getMusicLoopStart(el) && el.paused) {
            el.currentTime = getMusicLoopStart(el)
          }
        }}
        onEnded={(e) => {
          const el = e.currentTarget
          el.currentTime = getMusicLoopStart(el)
          el.play()
            .then(() => setIsMusicPlaying(true))
            .catch(() => setIsMusicPlaying(false))
        }}
        onPause={() => setIsMusicPlaying(false)}
        onPlay={() => setIsMusicPlaying(true)}
        onError={() => {
          setAudioReady(false)
          setIsMusicPlaying(false)
        }}
      />

      <AnimatePresence>
        {showOpening && (
          <OpeningSplash
            senderName={config.senderName}
            bouquetTimeRef={bouquetTimeRef}
            alreadyActive={stage === 'member'}
            onUserInteract={startMusicFromLoopPoint}
            onComplete={handleCloseOpening}
          />
        )}
      </AnimatePresence>

      <FloatingStickerField
        isSadMode={stage === 'cancel-1' || stage === 'cancel-2' || stage === 'paused'}
        onStickerPop={showToast}
      />

      {/* Floating Sticker Toast */}
      <AnimatePresence>
        {stickerToast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.9 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] text-center px-4 py-2 rounded-full bg-[#2D1E2F] text-white text-xs sm:text-sm font-bold shadow-lg pointer-events-none"
          >
            {stickerToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Navigation Pill Bar */}
      <header inert={showOpening} className="portal-header relative z-10 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5">
        <div className="rounded-full bg-white/90 backdrop-blur-md border-2 border-[#2D1E2F] px-3.5 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between gap-2 shadow-[0_4px_0_#2D1E2F]">
          <button
            type="button"
            onClick={() => setShowGalleryOnly(false)}
            className="flex items-center gap-2 min-w-0 cursor-pointer text-left"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFE8F0] border-2 border-[#2D1E2F] flex items-center justify-center text-sm sm:text-base shrink-0">
              🍓
            </span>
            <span className="font-display font-bold text-base sm:text-lg text-[#2D1E2F] truncate">
              BestiePass<span className="text-[#FF6B8B]">™</span>
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {audioReady && (
              <button
                type="button"
                onClick={toggleMusic}
                aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-2 border-[#2D1E2F] bg-[#FFF4F8] hover:bg-[#FFE4EE] text-[#2D1E2F] text-[10px] sm:text-[11px] font-extrabold cursor-pointer transition-colors"
              >
                {isMusicPlaying ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#FF6B8B]" />
                    <span className="hidden sm:inline">Music</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#7D687F]" />
                    <span className="hidden sm:inline">Muted</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowGalleryOnly((prev) => !prev)
                scrollToTop()
              }}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full border-2 border-[#2D1E2F] text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors ${
                showGalleryOnly
                  ? 'bg-[#2D1E2F] text-white'
                  : 'bg-[#FFF3CD] hover:bg-[#FFE8A3] text-[#2D1E2F]'
              }`}
            >
              {showGalleryOnly ? (
                <>
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-[#D9466A]" />
                  <span>Photo Gallery</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (Scroll-Stacking Deck or Photo Gallery Only) */}
      <main id="main-content" inert={showOpening} className="portal-deck relative z-10 flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-8">
        {showGalleryOnly ? (
          <PhotoGalleryCard />
        ) : (
          <>
            <div className="w-full">
              {/* Card 0: Hero Card */}
              <StackCard index={0} id="welcome" label="Your friendship renewal" className="hero-stack">
          <section className="relative min-h-[480px] md:min-h-[360px] flex flex-col justify-center rounded-[1.75rem] sm:rounded-[2.25rem] bg-white border-[2.5px] border-[#2D1E2F] p-4 sm:p-7 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F] overflow-hidden space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-[1.12fr_0.88fr] gap-4 sm:gap-7 items-center my-auto">
            {/* Vertically Centered Hero Text Block */}
            <div className="flex flex-col justify-center items-center md:items-start text-center md:text-left space-y-2.5 sm:space-y-3.5 min-w-0">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE8F0] text-[#D9466A] border border-[#FFC2D4] text-[11px] sm:text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" />{' '}
                  {isActivated ? `Activated by ${config.friendName}` : `For ${config.friendName}`}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F2EDFF] text-[#5B4794] border border-[#D7CCFF] text-[11px] sm:text-xs font-extrabold">
                  {isActivated ? `Besties with ${config.senderName}` : `Made by ${config.senderName}`}
                </span>
                {isActivated && (
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full border text-[11px] sm:text-xs font-extrabold ${
                      selectedPlan === 'starter'
                        ? 'bg-[#FFF3CD] text-[#9A3412] border-[#FDBA74]'
                        : 'bg-[#D9FBF2] text-[#176E63] border-[#4ECDC4]'
                    }`}
                  >
                    {selectedPlan === 'starter'
                      ? '💸 Miser Mode Active'
                      : `✓ ${activePlan.name} Active`}
                  </span>
                )}
              </div>

              <h1 className="text-[1.85rem] sm:text-[2.75rem] font-bold text-[#2D1E2F] leading-[1.1] tracking-tight break-words">
                {isActivated && selectedPlan === 'starter' ? (
                  <>
                    Renewed on Free...{' '}
                    <span className="text-[#EA580C]">Okay Cutie Miser!</span> 🥺💸
                  </>
                ) : isActivated ? (
                  <>
                    Friendship <span className="text-[#2B9D8F]">Activated</span> for
                    Life!
                  </>
                ) : stage === 'paused' ? (
                  <>
                    Wait... Your Pass Is <span className="text-[#5A7BE0]">On Pause</span>
                  </>
                ) : (
                  <>
                    Renew Your{' '}
                    <span className="text-[#FF6B8B]">Friendship</span>{' '}
                    Subscription?
                  </>
                )}
              </h1>

              <p className="text-xs sm:text-[15px] font-semibold text-[#5C495E] leading-relaxed max-w-xl">
                {heroSubtext}
              </p>
            </div>

            {/* Single Big Real Baddie Photo + Reactive Mochi Stage */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex flex-col items-center justify-center w-full max-w-[340px]">
                {mascotQuip && (
                  <motion.div
                    key={mascotQuip}
                    initial={{ opacity: 0, y: 6, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="mb-2.5 px-3 py-1.5 rounded-2xl bg-[#FFF6D6] border-2 border-[#2D1E2F] text-[11px] sm:text-xs font-extrabold text-[#2D1E2F] shadow-xs text-center w-full"
                  >
                    {mascotQuip}
                  </motion.div>
                )}

                <div className="flex items-center justify-center gap-3 sm:gap-4 w-full">
                  {/* Single Big Real Baddie Polaroid Portrait */}
                  <motion.button
                    type="button"
                    onClick={() => showToast('Real Baddie status: 100/10 😎✨')}
                    whileHover={{ scale: 1.04, rotate: 0 }}
                    whileTap={{ scale: 0.97 }}
                    className="w-[142px] sm:w-[174px] shrink-0 -rotate-2 rounded-2xl bg-white p-2 border-[2.5px] border-[#2D1E2F] shadow-[0_5px_0_#2D1E2F] cursor-pointer text-center"
                  >
                    <div className="aspect-[4/5] w-full rounded-xl overflow-hidden border border-[#2D1E2F]/15 bg-[#F7E8EE]">
                      <img
                        src={brishtiBaddiePhoto}
                        alt={`${config.friendName} real baddie portrait`}
                        className="w-full h-full object-cover object-[50%_24%]"
                      />
                    </div>
                    <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-[#2D1E2F] text-[#FFD166] text-[9px] sm:text-[10px] font-extrabold tracking-wider">
                      😎 REAL BADDIE
                    </span>
                  </motion.button>

                  {/* Reactive Mochi Mascot */}
                  <div className="relative flex items-center justify-center rounded-full bg-gradient-to-b from-[#FFF1F6] to-[#E6FAF5] border-2 border-dashed border-[#E6C5D3] p-2 sm:p-2.5 shrink-0">
                    <MochiMascotSticker
                      mood={mascotMood}
                      size={90}
                      className="sm:!w-[126px] sm:!h-[126px]"
                      onPoke={() =>
                        showToast(
                          mascotMood === 'pleading' || mascotMood === 'paused'
                            ? 'Mochi appreciates the headpat 🥺'
                            : 'Mochi sends 1000 sparkles! ✨'
                        )
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Organized Cute Sticker Dock */}
          <div className="rounded-2xl bg-[#FFF8FB] border-2 border-dashed border-[#EED5E1] px-2.5 py-2 sm:px-4 sm:py-2.5">
            <div className="grid grid-cols-5 gap-1.5 sm:gap-3 items-center">
              {HERO_STICKERS.map((item) => (
                <motion.button
                  key={item.kind}
                  type="button"
                  aria-label={item.label}
                  whileHover={{ y: -2, scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => showToast(item.toast)}
                  className="flex flex-col items-center justify-center gap-0.5 rounded-xl bg-white hover:bg-[#FFF0F6] border border-[#F0DCE6] hover:border-[#FF6B8B] py-1.5 px-1 sm:py-2 sm:px-2 shadow-2xs cursor-pointer transition-colors"
                >
                  <CuteSticker kind={item.kind} size={32} interactive={false} />
                  <span className="hidden sm:block text-[10px] font-extrabold text-[#6E5A6F] truncate max-w-full">
                    {item.label}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
          </section>
        </StackCard>

        {stage === 'activated' && (
          <>
            <StackCard index={1}>
              <PhotoGalleryCard />
            </StackCard>
            <StackCard index={2} id="write-letter" label="Write a letter back">
              <WriteLetterCard
                friendName={config.friendName}
                friendEmail={friendEmail}
                senderName={config.senderName}
                ownerEmail={config.ownerEmail}
                planName={activePlan.name}
                passCode={passCode}
                onLetterSent={showToast}
              />
            </StackCard>
          </>
        )}

        {stage === 'member' && (
          <>
            <StackCard index={1}>
              <PhotoGalleryCard />
            </StackCard>
            <StackCard index={2} id="letter" label="A letter for you">
              <RenewalLetterCard />
            </StackCard>
            <StackCard index={3} id="perks" label="Your friendship privileges">
              <PrivilegesCard />
            </StackCard>
            <StackCard index={4}>
              <TermsConditionsCard />
            </StackCard>
            <StackCard index={5}>
              <PromiseCard isActivated planName={activePlan.name} />
            </StackCard>
            <StackCard index={6} id="write-letter" label="Write a letter back">
              <WriteLetterCard
                friendName={config.friendName}
                friendEmail={friendEmail}
                senderName={config.senderName}
                ownerEmail={config.ownerEmail}
                planName={activePlan.name}
                passCode={passCode}
                onLetterSent={showToast}
              />
            </StackCard>
          </>
        )}

        {stage === 'review' && (
          <>
            <StackCard index={1} id="letter" label="A letter for you">
              <RenewalLetterCard />
            </StackCard>
            {SUBSCRIPTION_PLANS.map((plan, idx) => (
              <StackCard key={plan.id} index={2 + idx} id={idx === 0 ? 'plans' : undefined} label={`${plan.name} plan`}>
                <SubscriptionTierCard
                  plan={plan}
                  tierNumber={idx + 1}
                  totalTiers={SUBSCRIPTION_PLANS.length}
                  isSelected={selectedPlan === plan.id}
                  onSelect={setSelectedPlan}
                />
              </StackCard>
            ))}
            <StackCard index={2 + SUBSCRIPTION_PLANS.length} id="perks" label="Your friendship privileges">
              <PrivilegesCard />
            </StackCard>
            <StackCard index={3 + SUBSCRIPTION_PLANS.length}>
              <TermsConditionsCard />
            </StackCard>
            <StackCard index={4 + SUBSCRIPTION_PLANS.length}>
              <PromiseCard />
            </StackCard>
          </>
        )}

        {/* Final Decision / Active Pass Card stacked seamlessly as top deck card */}
        {isActivated ? (
          <StackCard
            index={stage === 'member' ? 7 : 3}
            id="renew"
            label="Your active pass"
            disableScale
          >
            <ActivatedCertificate
              config={config}
              friendEmail={friendEmail}
              emailState={emailState}
              passCode={passCode}
              activationTime={activationTime}
              selectedPlan={selectedPlan}
              selectedPerks={selectedPerks}
              isReturningMember={stage === 'member'}
              onRetryEmail={() => {
                void dispatchRenewalEmails(selectedPlan, false)
              }}
              onUpgradePlan={(nextPlan) => {
                setSelectedPlan(nextPlan)
                saveSubscriptionToStorage({
                  friendEmail,
                  selectedPlan: nextPlan,
                  selectedPerks,
                  passCode,
                  activationTime,
                })
                showToast(
                  nextPlan === 'bestie-pro'
                    ? 'Kinder Joy secured! Miser badge cleared 🥚✨'
                    : 'Chocolate VIP secured! Bestie fed 🍫💖'
                )
                void dispatchRenewalEmails(nextPlan, true)
              }}
              onReplay={() => {
                if (stage === 'member') {
                  handleResetSavedPass()
                } else {
                  setStage('review')
                  scrollToTop()
                }
              }}
              onLetterSent={showToast}
              onOpenVideo={pauseBackgroundMusic}
            />
          </StackCard>
        ) : (
          <StackCard
            index={stage === 'review' ? 5 + SUBSCRIPTION_PLANS.length : 1}
            id="renew"
            label="Confirm your renewal"
            disableScale
          >
            <RenewalDecisionPanel
              stage={stage}
              selectedPlan={selectedPlan}
              friendName={config.friendName}
              senderName={config.senderName}
              friendEmail={friendEmail}
              onChangeFriendEmail={setFriendEmail}
              onHoverMood={setHoverMood}
              onActivate={handleActivate}
              onAdvanceCancel={handleAdvanceCancel}
              onResetToReview={() => setStage('review')}
            />
          </StackCard>
        )}
            </div>
          </>
        )}
      </main>

      <footer
        inert={showOpening}
        className="portal-footer relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 pb-8 pt-2 text-center"
      >
        <p className="text-xs font-bold text-[#8B738E] leading-relaxed">
          BestiePass™ Portal · Billing Currency: Free Vibes, 1 Kinder Joy &amp; 1
          Chocolate · Zero Unsubscribe Penalties (mostly) 💖
          {(stage === 'activated' || stage === 'member') && (
            <button
              type="button"
              onClick={handleResetSavedPass}
              className="ml-2 underline opacity-45 hover:opacity-100 cursor-pointer"
            >
              Reset pass
            </button>
          )}
        </p>
      </footer>
    </div>
  )
}

export default App
