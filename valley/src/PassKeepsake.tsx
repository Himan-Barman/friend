import { useEffect, useState, type FormEvent } from 'react'
import confetti from 'canvas-confetti'
import { Download, Send } from 'lucide-react'
import { SUBSCRIPTION_PLANS } from './data/plans'
import { buildPersonalLetterMailtoUrl, sendPersonalLetterEmail } from './services/emailService'
import type { EmailDeliveryState, PersonalizationConfig, SavedSubscription } from './types/friendship'

interface PassDetails {
  pass: SavedSubscription
  config: PersonalizationConfig
}

const DRAFT_KEY = 'bestiepass_world_reply_v1'
const WORD_LIMIT = 3000

function loadDraft() {
  try { return window.localStorage.getItem(DRAFT_KEY) ?? '' } catch { return '' }
}

export function ReplyLetter({ pass, config, preview }: PassDetails & { preview: boolean }) {
  const [letter, setLetter] = useState(() => preview ? '' : loadDraft())
  const [delivery, setDelivery] = useState<EmailDeliveryState>({ status: 'idle', message: '' })
  const wordCount = letter.trim().match(/\S+/g)?.length ?? 0
  const planName = SUBSCRIPTION_PLANS.find(({ id }) => pass.selectedPlan === id)?.name ?? ''
  const payload = { ...config, friendEmail: pass.friendEmail, planName, passId: pass.passCode, wordCount, letter }

  useEffect(() => {
    if (preview) return
    try {
      if (letter) window.localStorage.setItem(DRAFT_KEY, letter)
      else window.localStorage.removeItem(DRAFT_KEY)
    } catch {
      // Continue editing when storage is unavailable.
    }
  }, [letter, preview])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!wordCount || wordCount > WORD_LIMIT || delivery.status === 'sending') return
    if (preview) {
      setDelivery({ status: 'idle', message: 'Preview complete. Your letter stayed in this session.' })
      return
    }
    setDelivery({ status: 'sending', message: 'Sending your letter…' })
    const result = await sendPersonalLetterEmail(payload)
    setDelivery(result)
    if (result.status === 'sent') {
      setLetter('')
      void confetti({ particleCount: 50, spread: 62, colors: ['#f6a2ce', '#a8e4bb', '#f7d390'], disableForReducedMotion: true })
    }
  }

  return (
    <form className="reply-form" onSubmit={(event) => void send(event)}>
      <label htmlFor="reply-letter">Your letter</label>
      <textarea id="reply-letter" rows={8} value={letter} placeholder={`Dear ${config.senderName},`} onChange={(event) => setLetter(event.target.value)} aria-describedby="word-count" />
      <p id="word-count" className={wordCount > WORD_LIMIT ? 'form-error' : 'word-count'}>{wordCount} / {WORD_LIMIT} words</p>
      <div className="form-actions">
        <button className="button button--emerald" type="submit" disabled={!wordCount || wordCount > WORD_LIMIT || delivery.status === 'sending'}><Send size={17} /> {preview ? 'Preview send' : 'Send letter'}</button>
        {!preview && wordCount > 0 && wordCount <= WORD_LIMIT && (delivery.status === 'not_configured' || delivery.status === 'error') && <a className="text-button" href={buildPersonalLetterMailtoUrl(payload)}>Open in email app</a>}
      </div>
      {delivery.message && <p role="status">{delivery.message}</p>}
    </form>
  )
}

export function PassKeepsake({ pass, config }: PassDetails) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  async function download() {
    setSaving(true)
    setError(false)
    try {
      const width = 1200
      const height = 720
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas unavailable')
      const artwork = new Image()
      artwork.src = `${import.meta.env.BASE_URL}valley/world/heart-valley.webp`
      await artwork.decode()
      await document.fonts.load('700 65px "Pixelify Sans Variable"')
      const imageHeight = artwork.height * width / artwork.width
      context.drawImage(artwork, 0, (height - imageHeight) / 2, width, imageHeight)
      const shade = context.createLinearGradient(0, 0, width, 0)
      shade.addColorStop(0, '#0d1020')
      shade.addColorStop(0.48, '#0d1020e8')
      shade.addColorStop(0.84, '#0d102024')
      context.fillStyle = shade
      context.fillRect(0, 0, width, height)
      context.strokeStyle = '#ed9ebc'
      context.lineWidth = 3
      context.strokeRect(25, 25, width - 50, height - 50)

      context.fillStyle = '#a8e4bb'
      context.font = '700 21px monospace'
      context.fillText('BESTIEPASS / 2027', 80, 126)
      context.fillStyle = '#fff5ec'
      context.font = '700 76px "Pixelify Sans Variable", monospace'
      context.fillText('Friendship', 76, 246)
      context.fillText('Activated', 76, 319)
      context.fillStyle = '#f6a2ce'
      context.font = '700 31px system-ui'
      context.fillText(`${config.friendName} & ${config.senderName}`, 80, 404, 540)
      context.fillStyle = '#fff5ec'
      context.font = '23px system-ui'
      const planName = SUBSCRIPTION_PLANS.find(({ id }) => pass.selectedPlan === id)?.name ?? ''
      context.fillText(`${planName} · ${pass.activationTime}`, 80, 473, 540)
      context.font = '700 22px monospace'
      context.fillText(pass.passCode, 80, 600)

      const file = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Export unavailable')), 'image/png'))
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `friendship-pass-${pass.passCode}.png`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError(true)
    } finally {
      setSaving(false)
    }
  }

  return <>
    <button className="button button--emerald" type="button" disabled={saving} onClick={() => void download()}><Download size={18} /> {saving ? 'Preparing…' : 'Download pass'}</button>
    {error && <span className="form-error" role="status">Couldn’t download the pass. Try again.</span>}
  </>
}
