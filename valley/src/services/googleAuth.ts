import { isValidEmail } from './emailService'

export interface GoogleAccountProfile {
  email: string
  emailVerified: boolean
  name?: string
  picture?: string
}

interface CredentialResponse {
  credential: string
  select_by?: string
}

interface GoogleButtonConfiguration {
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  logo_alignment?: 'left' | 'center'
  width?: number
}

interface GoogleIdConfiguration {
  client_id: string
  callback: (response: CredentialResponse) => void
  auto_select?: boolean
  cancel_on_tap_outside?: boolean
  use_fedcm_for_prompt?: boolean
  itp_support?: boolean
}

interface GoogleAccountsId {
  initialize: (config: GoogleIdConfiguration) => void
  prompt: () => void
  renderButton: (
    parent: HTMLElement,
    options: GoogleButtonConfiguration
  ) => void
  cancel: () => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId
      }
    }
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const SAVED_EMAILS_STORAGE_KEY = 'bestiepass_saved_emails_v1'
const LEGACY_SUB_STORAGE_KEY = 'bestiepass_active_subscription_v1'
const MAX_SAVED_EMAILS = 5
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || ''

let scriptLoadPromise: Promise<boolean> | null = null
let initializedClientId: string | null = null
let activeAccountHandler: ((profile: GoogleAccountProfile) => void) | null =
  null
let lastOneTapPromptAt = 0

export function isGoogleSignInConfigured(): boolean {
  return (
    GOOGLE_CLIENT_ID.length > 0 &&
    !GOOGLE_CLIENT_ID.startsWith('your_google_client_id')
  )
}

export function decodeGoogleCredential(
  credential: string
): GoogleAccountProfile | null {
  try {
    const parts = credential.split('.')
    if (parts.length < 2) return null
    const base64Url = parts[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '='
    )
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as Record<
      string,
      unknown
    >
    if (typeof payload.email !== 'string' || !payload.email.trim()) {
      return null
    }
    return {
      email: payload.email.trim(),
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === 'string' ? payload.name.trim() : undefined,
      picture:
        typeof payload.picture === 'string' ? payload.picture : undefined,
    }
  } catch {
    return null
  }
}

export function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false)
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(true)
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise
  }

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`
    )
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve(true)
        return
      }
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.id)), {
        once: true,
      })
      existing.addEventListener(
        'error',
        () => {
          scriptLoadPromise = null
          resolve(false)
        },
        { once: true }
      )
      return
    }

    const script = document.createElement('script')
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve(Boolean(window.google?.accounts?.id))
    script.onerror = () => {
      scriptLoadPromise = null
      resolve(false)
    }
    document.head.appendChild(script)
  })

  return scriptLoadPromise
}

function ensureGoogleInitialized(): boolean {
  if (!isGoogleSignInConfigured()) return false
  const gsi = window.google?.accounts?.id
  if (!gsi) return false

  if (initializedClientId !== GOOGLE_CLIENT_ID) {
    gsi.initialize({
      client_id: GOOGLE_CLIENT_ID,
      auto_select: false,
      cancel_on_tap_outside: true,
      use_fedcm_for_prompt: true,
      itp_support: true,
      callback: (response) => {
        const profile = decodeGoogleCredential(response.credential)
        if (profile && activeAccountHandler) {
          activeAccountHandler(profile)
        }
      },
    })
    initializedClientId = GOOGLE_CLIENT_ID
  }
  return true
}

export function registerGoogleAccountHandler(
  handler: (profile: GoogleAccountProfile) => void
): () => void {
  activeAccountHandler = handler
  return () => {
    if (activeAccountHandler === handler) {
      activeAccountHandler = null
    }
  }
}

export async function triggerGoogleOneTap(): Promise<boolean> {
  if (!isGoogleSignInConfigured()) return false
  const now = Date.now()
  if (now - lastOneTapPromptAt < 1200) return false
  lastOneTapPromptAt = now

  const loaded = await loadGoogleIdentityScript()
  if (!loaded || !ensureGoogleInitialized()) return false

  try {
    window.google?.accounts?.id?.prompt()
    return true
  } catch {
    return false
  }
}

export async function renderGoogleSignInButton(
  container: HTMLElement
): Promise<boolean> {
  if (!isGoogleSignInConfigured()) return false
  const loaded = await loadGoogleIdentityScript()
  if (!loaded || !ensureGoogleInitialized()) return false

  try {
    container.replaceChildren()
    const measuredWidth = Math.round(container.getBoundingClientRect().width)
    const width = Math.min(320, Math.max(210, measuredWidth || 260))
    window.google?.accounts?.id?.renderButton(container, {
      theme: 'outline',
      size: 'medium',
      shape: 'pill',
      text: 'continue_with',
      logo_alignment: 'left',
      width,
    })
    return true
  } catch {
    return false
  }
}

function normalizeEmailList(candidates: unknown[]): string[] {
  const seen = new Set<string>()
  const valid: string[] = []

  for (const item of candidates) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    const key = trimmed.toLowerCase()
    if (!isValidEmail(trimmed) || seen.has(key)) continue
    seen.add(key)
    valid.push(trimmed)
    if (valid.length >= MAX_SAVED_EMAILS) break
  }

  return valid
}

export function loadSavedEmails(): string[] {
  if (typeof window === 'undefined') return []
  const candidates: unknown[] = []

  try {
    const raw = window.localStorage.getItem(SAVED_EMAILS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        candidates.push(...parsed)
      }
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const subRaw = window.localStorage.getItem(LEGACY_SUB_STORAGE_KEY)
    if (subRaw) {
      const subParsed = JSON.parse(subRaw) as { friendEmail?: unknown }
      if (subParsed.friendEmail) {
        candidates.push(subParsed.friendEmail)
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return normalizeEmailList(candidates)
}

export function rememberSavedEmail(email: string): string[] {
  const trimmed = email.trim()
  if (!isValidEmail(trimmed) || typeof window === 'undefined') {
    return loadSavedEmails()
  }

  const next = normalizeEmailList([trimmed, ...loadSavedEmails()])
  try {
    window.localStorage.setItem(SAVED_EMAILS_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage write errors
  }
  return next
}

export function removeSavedEmail(email: string): string[] {
  const target = email.trim().toLowerCase()
  const next = loadSavedEmails().filter((item) => item.toLowerCase() !== target)
  try {
    window.localStorage.setItem(SAVED_EMAILS_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage write errors
  }
  return next
}
