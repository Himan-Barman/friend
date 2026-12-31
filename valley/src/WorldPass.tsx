import { useEffect, useRef, useState, type FormEvent } from 'react'
import confetti from 'canvas-confetti'
import { ArrowRight, Check, CheckCircle2, Gem, Heart, LockKeyhole, Mail, Pickaxe, Sparkles } from 'lucide-react'
import { PERK_ADDONS, SUBSCRIPTION_PLANS } from './data/plans'
import { buildMailtoFallbackUrl, isValidEmail, sendRenewalEmails, type RenewalEmailPayload } from './services/emailService'
import { isGoogleSignInConfigured, loadSavedEmails, registerGoogleAccountHandler, rememberSavedEmail, renderGoogleSignInButton } from './services/googleAuth'
import { getCountdownParts } from './services/newYearClock'
import type { EmailDeliveryState, PersonalizationConfig, PlanId, SavedSubscription } from './types/friendship'
import { PassKeepsake, ReplyLetter } from './PassKeepsake'
import { WorldDialog } from './WorldDialog'

const STORAGE_KEY = 'bestiepass_world_pass_v1'
const PLAN_ICONS = { starter: Pickaxe, 'bestie-pro': Sparkles, 'soulmate-vip': Gem }
const DEFAULT_PLAN = SUBSCRIPTION_PLANS[2]
const EMPTY_DELIVERY: EmailDeliveryState = { status: 'idle', message: '' }

function readPass(): SavedSubscription | null {
  try {
    const pass = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as SavedSubscription | null
    if (pass && typeof pass.passCode === 'string' && typeof pass.activationTime === 'string' && typeof pass.friendEmail === 'string' && Array.isArray(pass.selectedPerks) && SUBSCRIPTION_PLANS.some((plan) => plan.id === pass.selectedPlan)) return pass
  } catch {
    return null
  }
  return null
}

function storePass(pass: SavedSubscription | null) {
  try {
    if (pass) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pass))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // The pass remains available in this session when storage is unavailable.
  }
  if (pass) rememberSavedEmail(pass.friendEmail)
}

function renewalPayload(config: PersonalizationConfig, pass: SavedSubscription): RenewalEmailPayload {
  const plan = SUBSCRIPTION_PLANS.find(({ id }) => id === pass.selectedPlan) ?? DEFAULT_PLAN
  return {
    ...config,
    friendEmail: pass.friendEmail,
    planName: plan.name,
    planTagline: plan.tagline,
    planPrice: plan.priceLabel,
    paymentMethod: plan.paymentMethod,
    planAccentColor: plan.accentColor,
    planFeatures: plan.features,
    selectedPerks: PERK_ADDONS.filter(({ id }) => pass.selectedPerks.includes(id)),
    totalPerksCount: PERK_ADDONS.length,
    passId: pass.passCode,
    activatedDate: pass.activationTime,
    isMiserMode: pass.selectedPlan === 'starter',
  }
}

function GoogleEmailButton({ onChoose }: { onChoose: (email: string) => void }) {
  const mount = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = mount.current
    if (!element) return
    const unregister = registerGoogleAccountHandler(({ email }) => onChoose(email))
    void renderGoogleSignInButton(element)
    return unregister
  }, [onChoose])

  return <div ref={mount} className="google-email" />
}

function Countdown({ remainingMs }: { remainingMs: number }) {
  const { days, hours, minutes, seconds } = getCountdownParts(remainingMs)
  return (
    <div className="countdown" role="timer" aria-label="Time until pass activation">
      {Object.entries({ days, hours, minutes, seconds }).map(([label, value]) => (
        <div key={label}><span>{String(value).padStart(2, '0')}</span><small>{label}</small></div>
      ))}
    </div>
  )
}

export function WorldPass({ config, initialPlan, remainingMs, checkingTime, locked, preview, onPreview, onCelebrate }: {
  config: PersonalizationConfig
  initialPlan?: PlanId
  remainingMs: number
  checkingTime: boolean
  locked: boolean
  preview: boolean
  onPreview?: () => void
  onCelebrate?: () => void
}) {
  const [pass, setPass] = useState(readPass)
  const [selected, setSelected] = useState<PlanId>(() => initialPlan ?? pass?.selectedPlan ?? DEFAULT_PLAN.id)
  const [email, setEmail] = useState(() => pass?.friendEmail ?? '')
  const [savedEmails] = useState(loadSavedEmails)
  const [emailError, setEmailError] = useState(false)
  const [delivery, setDelivery] = useState(EMPTY_DELIVERY)
  const [decision, setDecision] = useState(0)
  const [memberDialog, setMemberDialog] = useState<'reply' | 'video' | 'reset' | null>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const activeHeading = useRef<HTMLHeadingElement>(null)
  const pendingFocus = useRef(false)
  const inFlight = useRef(false)
  const plan = SUBSCRIPTION_PLANS.find(({ id }) => id === selected) ?? DEFAULT_PLAN
  const isUpgrade = Boolean(pass && pass.selectedPlan !== selected)

  useEffect(() => {
    if (pass && pendingFocus.current) {
      pendingFocus.current = false
      activeHeading.current?.focus()
    }
  }, [pass])

  async function deliver(nextPass: SavedSubscription, upgrade: boolean) {
    if (preview || inFlight.current) return
    inFlight.current = true
    setDelivery({ status: 'sending', message: 'Sending your renewal emails…' })
    try {
      setDelivery(await sendRenewalEmails({ ...renewalPayload(config, nextPass), isUpgrade: upgrade }))
    } finally {
      inFlight.current = false
    }
  }

  function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked || inFlight.current) return
    if (!isValidEmail(email)) {
      setEmailError(true)
      emailInput.current?.focus()
      return
    }
    const nextPass: SavedSubscription = {
      selectedPlan: selected,
      selectedPerks: pass?.selectedPerks ?? PERK_ADDONS.map(({ id }) => id),
      friendEmail: email.trim(),
      passCode: pass?.passCode ?? `BST-${crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase()}`,
      activationTime: pass?.activationTime ?? new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'Asia/Kolkata' }).format(new Date()),
    }
    if (!preview) storePass(nextPass)
    pendingFocus.current = true
    setPass(nextPass)
    if (!pass) onCelebrate?.()
    setDecision(0)
    void confetti({ particleCount: 56, spread: 72, origin: { y: 0.64 }, shapes: ['square'], colors: ['#f6a2ce', '#a8e4bb', '#e8d1ff'], disableForReducedMotion: true })
    void confetti({ particleCount: 22, startVelocity: 30, spread: 92, angle: 65, origin: { x: .18, y: .74 }, colors: ['#ffe3ab', '#ffd0e5', '#fbeccd'], disableForReducedMotion: true })
    void confetti({ particleCount: 22, startVelocity: 30, spread: 92, angle: 115, origin: { x: .82, y: .74 }, colors: ['#ffe3ab', '#ffd0e5', '#fbeccd'], disableForReducedMotion: true })
    void deliver(nextPass, isUpgrade)
  }

  function reset() {
    if (inFlight.current) return
    if (!preview) storePass(null)
    setPass(null)
    setSelected(DEFAULT_PLAN.id)
    setDelivery(EMPTY_DELIVERY)
    setMemberDialog(null)
  }

  return (
    <section className="pass-section" id="pass" aria-labelledby="pass-title">
      <div className="shell section-space">
        <div className="section-heading">
          <div><p className="eyebrow eyebrow--emerald"><Gem size={16} /> THE 2027 RENEWAL</p><h2 id="pass-title">Craft your friendship pass.</h2></div>
          <p>Three tiers, another year of inside jokes, and one very important snack decision.</p>
        </div>

        <fieldset className="plan-grid">
          <legend className="sr-only">Choose a friendship tier</legend>
          {SUBSCRIPTION_PLANS.map((tier) => {
            const Icon = PLAN_ICONS[tier.id]
            const selectedTier = selected === tier.id
            return (
              <label className={`plan-card plan-card--${tier.id}`} key={tier.id}>
                <input className="sr-only" type="radio" name="friendship-tier" value={tier.id} checked={selectedTier} onChange={() => { setSelected(tier.id); setDecision(0) }} />
                <div className="plan-top"><span className="plan-icon"><Icon size={23} /></span><span className="plan-check" aria-hidden="true">{selectedTier && <Check size={14} />}</span></div>
                <h3>{tier.name}</h3>
                <p className="plan-price">{tier.priceLabel}</p>
                <ul>{tier.features.map((feature) => <li key={feature}><Check size={13} />{feature}</li>)}</ul>
              </label>
            )
          })}
        </fieldset>

        {locked ? (
          <div className="pass-panel unlock-panel">
            <div><p className="eyebrow eyebrow--emerald"><LockKeyhole size={14} /> ACTIVATION LOCKED</p><h3>{checkingTime ? 'Checking the time…' : 'Opens at midnight.'}</h3><p>January 1, 2027 · India Standard Time</p>{onPreview && <button className="text-button" type="button" onClick={onPreview}>Preview renewal <ArrowRight size={15} /></button>}</div>
            {!checkingTime && <Countdown remainingMs={remainingMs} />}
          </div>
        ) : (
          <>
            {pass && (
              <div className="pass-panel active-panel">
                <div>
                  <p className="eyebrow eyebrow--emerald"><CheckCircle2 size={16} /> {preview ? 'PREVIEW PASS' : 'PASS ACTIVATED'}</p>
                  <h3 ref={activeHeading} tabIndex={-1}>{config.friendName}’s friendship pass.</h3>
                  <p>{SUBSCRIPTION_PLANS.find(({ id }) => id === pass.selectedPlan)?.name} · {pass.passCode} · {pass.activationTime}</p>
                  {pass.selectedPlan === 'starter' && <blockquote className="miser-poem">No Kinder Joy, no chocolate bar,<br />yet somehow you’re my favourite by far.<br />Keep your snacks, you little miser.<br />A year with you? I’m none the wiser.</blockquote>}
                  <div className="member-actions">
                    <PassKeepsake pass={pass} config={config} />
                    <button className="button button--glass" type="button" onClick={() => setMemberDialog('reply')}><Mail size={17} /> Write back</button>
                    <button className="button button--glass" type="button" onClick={() => setMemberDialog('video')}>Watch the surprise <ArrowRight size={17} /></button>
                  </div>
                </div>
                <div className="pass-status">
                  <p role="status">{delivery.message}</p>
                  {!preview && (delivery.status === 'error' || delivery.status === 'not_configured') && <a className="text-button" href={buildMailtoFallbackUrl(renewalPayload(config, pass))}>Open email draft <ArrowRight size={15} /></a>}
                  {delivery.status === 'error' && <button className="text-button" type="button" onClick={() => void deliver(pass, false)}>Retry emails</button>}
                  <button className="text-button" type="button" disabled={delivery.status === 'sending'} onClick={() => setMemberDialog('reset')}>Reset saved pass</button>
                </div>
              </div>
            )}
            {(!pass || isUpgrade) && (
              <div className="pass-panel renewal-panel">
                <div>
                  <p className="eyebrow eyebrow--emerald"><Heart size={15} /> {preview ? 'DEVELOPMENT PREVIEW' : plan.name}</p>
                  <h3>{decision === 3 ? 'Your pass is paused.' : decision === 2 ? 'One last offer.' : decision === 1 ? 'Heading out already?' : isUpgrade ? 'Change your tier.' : 'Ready to renew?'}</h3>
                  <p>{decision === 3 ? 'The memories and inside jokes will be here when you return.' : decision === 2 ? 'Bonus chocolate and unlimited bakbak are still on the table.' : decision === 1 ? 'Think of the inside jokes and the snack deliveries!' : `${plan.priceLabel} gets you another year of adventures together.`}</p>
                  {preview && <p>Preview activations stay in this session and skip email delivery.</p>}
                </div>
                {decision === 3 ? <button className="button button--emerald" type="button" onClick={() => setDecision(0)}>Return to renewal <ArrowRight size={17} /></button> : (
                  <form className="renewal-form" onSubmit={activate} noValidate>
                    <label htmlFor="pass-email">Your email</label>
                    <input ref={emailInput} id="pass-email" type="email" autoComplete="email" value={email} placeholder="you@example.com" aria-invalid={emailError} aria-describedby={emailError ? 'email-error' : undefined} list={savedEmails.length ? 'saved-emails' : undefined} onChange={(event) => { setEmail(event.target.value); setEmailError(false) }} />
                    {savedEmails.length > 0 && <datalist id="saved-emails">{savedEmails.map((saved) => <option key={saved} value={saved} />)}</datalist>}
                    {emailError && <p className="form-error" id="email-error">Enter a valid email address to continue.</p>}
                    {!preview && isGoogleSignInConfigured() && <GoogleEmailButton onChoose={setEmail} />}
                    <div className="form-actions">
                      <button className="button button--emerald" type="submit" disabled={delivery.status === 'sending'}>{isUpgrade ? 'Confirm tier' : 'Activate pass'} <ArrowRight size={17} /></button>
                      {!pass && <button className="text-button" type="button" onClick={() => setDecision(decision + 1)}>{decision === 2 ? 'Pause pass' : decision === 1 ? 'Continue pausing' : 'Maybe later'}</button>}
                    </div>
                  </form>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {pass && memberDialog && (
        <WorldDialog title={memberDialog === 'reply' ? `Write to ${config.senderName}` : memberDialog === 'video' ? 'A little surprise' : 'Reset your saved pass?'} onClose={() => setMemberDialog(null)} wide={memberDialog === 'video'}>
          {memberDialog === 'reply' && <ReplyLetter config={config} pass={pass} preview={preview} />}
          {memberDialog === 'video' && <video className="surprise-video" controls playsInline preload="metadata" src={`${import.meta.env.BASE_URL}video/kuchu%20puchu.mp4`} />}
          {memberDialog === 'reset' && <div className="reset-panel"><p>This clears the pass saved in this browser so you can choose a tier again.</p><button className="button button--primary" type="button" onClick={reset}>Reset pass</button></div>}
        </WorldDialog>
      )}
    </section>
  )
}
