import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SlidersHorizontal, Sparkles } from 'lucide-react'
import brishtiBaddiePhoto from './assets/brishti-baddie.jpg'
import { ActivatedCertificate } from './components/ActivatedCertificate'
import { FloatingStickerField } from './components/FloatingStickerField'
import { FriendshipStats } from './components/FriendshipStats'
import { PersonalizeModal } from './components/PersonalizeModal'
import { PlanSelector } from './components/PlanSelector'
import { RenewalDecisionPanel } from './components/RenewalDecisionPanel'
import { CuteSticker, MochiMascotSticker } from './components/Stickers'
import { DEFAULT_PERSONALIZATION, PERK_ADDONS, SUBSCRIPTION_PLANS } from './data/plans'
import { sendRenewalEmails } from './services/emailService'
import type {
  EmailDeliveryState,
  FlowStage,
  MascotMood,
  PersonalizationConfig,
  PlanId,
} from './types/friendship'

const STORAGE_KEY = 'bestiepass_personalization_v2'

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
  const [config, setConfig] = useState<PersonalizationConfig>(getInitialConfig)
  const [friendEmail, setFriendEmail] = useState('')
  const [emailState, setEmailState] = useState<EmailDeliveryState>({
    status: 'idle',
    message: '',
  })
  const [passCode] = useState(
    () => `BST-${Math.floor(1000 + Math.random() * 9000)}-VIP`
  )
  const [activationTime] = useState(() =>
    new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  )
  const [isPersonalizeOpen, setIsPersonalizeOpen] = useState(false)
  const [stage, setStage] = useState<FlowStage>('review')
  const [hoverMood, setHoverMood] = useState<MascotMood | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('bestie-pro')
  const [selectedPerks, setSelectedPerks] = useState<string[]>(() =>
    PERK_ADDONS.slice(0, 4).map((p) => p.id)
  )
  const [stickerToast, setStickerToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setStickerToast(msg)
    window.setTimeout(() => {
      setStickerToast((current) => (current === msg ? null : current))
    }, 2200)
  }

  const mascotMood: MascotMood = useMemo(() => {
    if (stage === 'activated') {
      return selectedPlan === 'starter' ? 'pleading' : 'celebrating'
    }
    if (stage === 'paused') return 'paused'
    if (stage === 'cancel-1' || stage === 'cancel-2') return 'pleading'
    return hoverMood ?? 'hopeful'
  }, [stage, selectedPlan, hoverMood])

  const mascotQuip = useMemo(() => {
    if (stage === 'activated' && selectedPlan === 'starter') {
      return `Free tier?! Cute little miser ${config.friendName} kept all the snacks from ${config.senderName} 🥺💸`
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
        return 'Tap me! Mochi is waiting on your verdict~ 🍓'
    }
  }, [stage, selectedPlan, mascotMood, config.friendName, config.senderName])

  const statusBadge = useMemo(() => {
    if (stage === 'activated') {
      if (selectedPlan === 'starter') {
        return {
          label: 'ACTIVE • MISER MODE 💸',
          classes: 'bg-[#FFF3CD] text-[#9A3412] border-[#FDBA74]',
          dot: 'bg-[#EA580C]',
        }
      }
      return {
        label: 'ACTIVE • RENEWED',
        classes: 'bg-[#D9FBF2] text-[#176E63] border-[#4ECDC4]',
        dot: 'bg-[#2B9D8F]',
      }
    }
    if (stage === 'paused') {
      return {
        label: 'PAUSED 🥺',
        classes: 'bg-[#E5ECFF] text-[#354B8C] border-[#9BB3FF]',
        dot: 'bg-[#5A7BE0]',
      }
    }
    if (stage === 'cancel-1' || stage === 'cancel-2') {
      return {
        label: 'ALERT • WAIT!!',
        classes: 'bg-[#FFE8F0] text-[#C9365A] border-[#FF8FAB]',
        dot: 'bg-[#FF6B8B]',
      }
    }
    return {
      label: 'RENEWAL PENDING',
      classes: 'bg-[#FFF3CD] text-[#805B00] border-[#FFD166]',
      dot: 'bg-[#F59E0B]',
    }
  }, [stage, selectedPlan])

  const handleSaveConfig = (next: PersonalizationConfig) => {
    setConfig(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage failures
    }
    showToast('Personalization updated! ✨')
  }

  const handleTogglePerk = (id: string) => {
    setSelectedPerks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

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
      SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[1]
    const perksLabels = PERK_ADDONS.filter((p) =>
      selectedPerks.includes(p.id)
    ).map((p) => `${p.emoji} ${p.label}`)

    setEmailState({
      status: 'sending',
      message: `Sending renewal emails to ${friendEmail} & ${config.ownerEmail}...`,
    })

    const result = await sendRenewalEmails({
      friendEmail,
      friendName: config.friendName,
      senderName: config.senderName,
      ownerEmail: config.ownerEmail,
      planName: plan.name,
      planPrice: plan.priceLabel,
      paymentMethod: plan.paymentMethod,
      isMiserMode: planId === 'starter',
      perks: perksLabels,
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
    window.scrollTo({ top: 0, behavior: 'smooth' })
    void dispatchRenewalEmails(selectedPlan, false)
  }

  return (
    <div className="relative min-h-screen flex flex-col">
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
      <header className="relative z-10 w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5">
        <div className="rounded-full bg-white/90 backdrop-blur-md border-2 border-[#2D1E2F] px-3.5 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between gap-2 shadow-[0_4px_0_#2D1E2F]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FFE8F0] border-2 border-[#2D1E2F] flex items-center justify-center text-sm sm:text-base shrink-0">
              🍓
            </span>
            <span className="font-display font-bold text-base sm:text-lg text-[#2D1E2F] truncate">
              BestiePass<span className="text-[#FF6B8B]">™</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-mono font-bold ${statusBadge.classes}`}
            >
              <span className={`w-2 h-2 rounded-full animate-pulse ${statusBadge.dot}`} />
              {statusBadge.label}
            </span>

            <button
              type="button"
              onClick={() => setIsPersonalizeOpen(true)}
              className="px-3 sm:px-3.5 py-1.5 rounded-full bg-[#FFF5F8] hover:bg-[#FFE8F0] text-[#2D1E2F] text-xs font-extrabold border-2 border-[#E6CFD9] cursor-pointer inline-flex items-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B8B]" />
              <span>Customize</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-10 space-y-7 sm:space-y-10">
        {/* Hero Card */}
        <section className="relative rounded-[1.75rem] sm:rounded-[2.25rem] bg-white/90 backdrop-blur-md border-[2.5px] border-[#2D1E2F] p-5 sm:p-9 shadow-[0_6px_0_#2D1E2F,0_22px_45px_-18px_rgba(45,30,47,0.18)] sm:shadow-[0_8px_0_#2D1E2F,0_22px_45px_-18px_rgba(45,30,47,0.18)] overflow-hidden">
          {/* Decorative soft corner stickers inside hero */}
          <div className="hidden sm:block absolute -top-3 -right-3 rotate-12 opacity-90 pointer-events-auto">
            <CuteSticker
              kind="disco-heart"
              size={72}
              onClick={() => showToast('Heart sparkles activated! 💖')}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1.2fr_0.8fr] gap-5 sm:gap-6 items-center">
            <div className="space-y-3.5 sm:space-y-4 text-center md:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE8F0] text-[#D9466A] border border-[#FFC2D4] text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" /> For {config.friendName}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F2EDFF] text-[#5B4794] border border-[#D7CCFF] text-xs font-extrabold">
                  From {config.senderName}
                </span>
                <span
                  className={`inline-flex sm:hidden items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold ${statusBadge.classes}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${statusBadge.dot}`} />
                  {statusBadge.label}
                </span>
              </div>

              <h1 className="text-[1.75rem] sm:text-5xl font-bold text-[#2D1E2F] leading-[1.12] tracking-tight break-words">
                {stage === 'activated' && selectedPlan === 'starter' ? (
                  <>
                    Renewed on Free...{' '}
                    <span className="text-[#EA580C]">Okay Cutie Miser!</span> 🥺💸
                  </>
                ) : stage === 'activated' ? (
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

              <p className="text-sm sm:text-lg font-semibold text-[#5C495E] leading-relaxed max-w-xl mx-auto md:mx-0">
                {config.customNote}
              </p>

              {/* Cute Sticker Strip for mobile/tablet */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                <CuteSticker
                  kind="real-baddie"
                  size={48}
                  onClick={() => showToast('Certified Real Baddie energy! 😎🔥')}
                />
                <CuteSticker
                  kind="kinder-joy"
                  size={48}
                  onClick={() => showToast('Kinder Joy surprise unlocked! 🥚')}
                />
                <CuteSticker
                  kind="chocolate-bar"
                  size={48}
                  onClick={() => showToast('Chocolate tax approved! 🍫')}
                />
                <CuteSticker
                  kind="sparkle-cat"
                  size={48}
                  onClick={() => showToast('Purr-fect bestie energy! 🐱')}
                />
                <CuteSticker
                  kind="love-letter"
                  size={48}
                  onClick={() => showToast('You got bestie mail! 💌')}
                />
              </div>
            </div>

            {/* Hero Reactive Mascot + Real Baddie Polaroid Stage */}
            <div className="flex flex-col items-center justify-center">
              <div className="relative flex flex-col items-center w-full max-w-[330px]">
                <motion.div
                  key={mascotQuip}
                  initial={{ opacity: 0, y: 6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="mb-3 px-3.5 py-2 rounded-2xl bg-[#FFF6D6] border-2 border-[#2D1E2F] text-xs sm:text-sm font-extrabold text-[#2D1E2F] shadow-xs text-center w-full"
                >
                  {mascotQuip}
                </motion.div>

                <div className="flex items-center justify-center gap-2.5 sm:gap-4 w-full">
                  {/* Real Baddie Polaroid Card */}
                  <motion.button
                    type="button"
                    onClick={() => showToast('Real Baddie status: 100/10 😎✨')}
                    whileHover={{ scale: 1.05, rotate: 0 }}
                    whileTap={{ scale: 0.96 }}
                    className="w-[108px] sm:w-[144px] shrink-0 -rotate-3 rounded-2xl bg-white p-1.5 sm:p-2 pb-2 border-[2.5px] border-[#2D1E2F] shadow-[0_5px_0_#2D1E2F] cursor-pointer text-center"
                  >
                    <div className="aspect-[4/5] w-full rounded-xl overflow-hidden border border-[#2D1E2F]/15 bg-[#F7E8EE]">
                      <img
                        src={brishtiBaddiePhoto}
                        alt={`${config.friendName} real baddie portrait`}
                        className="w-full h-full object-cover object-[50%_24%]"
                      />
                    </div>
                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-[#2D1E2F] text-[#FFD166] text-[9px] sm:text-[10px] font-extrabold tracking-wider">
                      😎 REAL BADDIE
                    </span>
                  </motion.button>

                  {/* Reactive Mochi Mascot */}
                  <div className="relative flex items-center justify-center rounded-full bg-gradient-to-b from-[#FFF1F6] to-[#E6FAF5] border-2 border-dashed border-[#E6C5D3] p-2 sm:p-3 shrink-0">
                    <MochiMascotSticker
                      mood={mascotMood}
                      size={116}
                      className="sm:!w-[158px] sm:!h-[158px]"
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
        </section>

        {/* Flow Body */}
        {stage === 'activated' ? (
          <ActivatedCertificate
            config={config}
            friendEmail={friendEmail}
            emailState={emailState}
            passCode={passCode}
            activationTime={activationTime}
            selectedPlan={selectedPlan}
            selectedPerks={selectedPerks}
            onRetryEmail={() => {
              void dispatchRenewalEmails(selectedPlan, false)
            }}
            onUpgradePlan={(nextPlan) => {
              setSelectedPlan(nextPlan)
              showToast(
                nextPlan === 'bestie-pro'
                  ? 'Kinder Joy secured! Miser badge cleared 🥚✨'
                  : 'Chocolate VIP secured! Bestie fed 🍫💖'
              )
              void dispatchRenewalEmails(nextPlan, true)
            }}
            onReplay={() => {
              setStage('review')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        ) : (
          <>
            {stage === 'review' && (
              <>
                <FriendshipStats yearsLabel={config.yearsLabel} />
                <PlanSelector
                  selectedPlan={selectedPlan}
                  onSelectPlan={setSelectedPlan}
                  selectedPerks={selectedPerks}
                  onTogglePerk={handleTogglePerk}
                />
              </>
            )}

            <RenewalDecisionPanel
              stage={stage}
              selectedPlan={selectedPlan}
              selectedPerksCount={selectedPerks.length}
              friendName={config.friendName}
              senderName={config.senderName}
              friendEmail={friendEmail}
              onChangeFriendEmail={setFriendEmail}
              onHoverMood={setHoverMood}
              onActivate={handleActivate}
              onAdvanceCancel={handleAdvanceCancel}
              onResetToReview={() => setStage('review')}
            />
          </>
        )}
      </main>

      <footer className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 pb-8 pt-2 text-center">
        <p className="text-xs font-bold text-[#8B738E]">
          BestiePass™ Portal · Billing Currency: Free Vibes, 1 Kinder Joy &amp; 1
          Chocolate · Zero Unsubscribe Penalties (mostly) 💖
        </p>
      </footer>

      <PersonalizeModal
        open={isPersonalizeOpen}
        config={config}
        onClose={() => setIsPersonalizeOpen(false)}
        onSave={handleSaveConfig}
      />
    </div>
  )
}

export default App
