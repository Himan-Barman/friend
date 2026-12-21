import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Check, CheckCircle2, Mail, X } from 'lucide-react'
import {
  isGoogleSignInConfigured,
  loadSavedEmails,
  registerGoogleAccountHandler,
  rememberSavedEmail,
  removeSavedEmail,
  renderGoogleSignInButton,
  triggerGoogleOneTap,
} from '../services/googleAuth'
import type { GoogleAccountProfile } from '../services/googleAuth'

const QUICK_DOMAINS = ['gmail.com', 'outlook.com', 'yahoo.com'] as const

interface EmailPickerFieldProps {
  friendName: string
  senderName: string
  value: string
  error: string | null
  compact?: boolean
  inputRef?: RefObject<HTMLInputElement | null>
  onChange: (email: string) => void
  onClearError: () => void
}

export function EmailPickerField({
  friendName,
  senderName,
  value,
  error,
  compact = false,
  inputRef,
  onChange,
  onClearError,
}: EmailPickerFieldProps) {
  const localInputRef = useRef<HTMLInputElement>(null)
  const resolvedInputRef = inputRef ?? localInputRef
  const wrapperRef = useRef<HTMLDivElement>(null)
  const googleBtnRef = useRef<HTMLDivElement>(null)
  const blurTimerRef = useRef<number | null>(null)

  const googleConfigured = isGoogleSignInConfigured()
  const [isFocused, setIsFocused] = useState(false)
  const [savedEmails, setSavedEmails] = useState<string[]>(() => loadSavedEmails())
  const [googleProfile, setGoogleProfile] = useState<GoogleAccountProfile | null>(null)

  const onChangeRef = useRef(onChange)
  const onClearErrorRef = useRef(onClearError)

  useEffect(() => {
    onChangeRef.current = onChange
    onClearErrorRef.current = onClearError
  }, [onChange, onClearError])

  useEffect(() => {
    const unregister = registerGoogleAccountHandler((profile) => {
      onChangeRef.current(profile.email)
      onClearErrorRef.current()
      setSavedEmails(rememberSavedEmail(profile.email))
      setGoogleProfile(profile)
      setIsFocused(false)
    })

    return unregister
  }, [])

  useEffect(() => {
    if (!googleConfigured) return
    const container = googleBtnRef.current
    if (!container) return
    void renderGoogleSignInButton(container)
  }, [googleConfigured])

  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current)
      }
    }
  }, [])

  const clearPendingBlur = () => {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current)
      blurTimerRef.current = null
    }
  }

  const handleOpenSuggestions = () => {
    clearPendingBlur()
    setSavedEmails(loadSavedEmails())
    setIsFocused(true)
    if (googleConfigured && !value.trim()) {
      void triggerGoogleOneTap()
    }
  }

  const handleWrapperBlur = () => {
    clearPendingBlur()
    blurTimerRef.current = window.setTimeout(() => {
      const active = document.activeElement
      if (wrapperRef.current && active && wrapperRef.current.contains(active)) {
        return
      }
      setIsFocused(false)
    }, 180)
  }

  const handleSelectEmail = (email: string) => {
    clearPendingBlur()
    onChange(email)
    onClearError()
    setSavedEmails(rememberSavedEmail(email))
    setGoogleProfile((prev) =>
      prev?.email.toLowerCase() === email.toLowerCase() ? prev : null
    )
    setIsFocused(false)
  }

  const handleRemoveSaved = (email: string) => {
    clearPendingBlur()
    setSavedEmails(removeSavedEmail(email))
    resolvedInputRef.current?.focus()
  }

  const handleClearInput = () => {
    clearPendingBlur()
    onChange('')
    onClearError()
    setGoogleProfile(null)
    setSavedEmails(loadSavedEmails())
    setIsFocused(true)
    resolvedInputRef.current?.focus()
    if (googleConfigured) {
      void triggerGoogleOneTap()
    }
  }

  const trimmedValue = value.trim()
  const lowerValue = trimmedValue.toLowerCase()

  const domainSuggestions =
    isFocused &&
    trimmedValue.length > 0 &&
    !trimmedValue.includes('@') &&
    !/\s/.test(trimmedValue)
      ? QUICK_DOMAINS.map((domain) => `${trimmedValue}@${domain}`)
      : []

  const showSavedStrip = isFocused && savedEmails.length > 0
  const isGoogleMatched =
    googleProfile !== null &&
    googleProfile.email.toLowerCase() === lowerValue

  return (
    <div
      ref={wrapperRef}
      onBlur={handleWrapperBlur}
      className={`rounded-2xl border-2 transition-colors text-left ${
        error
          ? 'bg-[#FFF3F6] border-[#FF4D6D]'
          : 'bg-[#FFF9FB] border-[#EFE0E8]'
      } ${compact ? 'p-3.5 max-w-md mx-auto mb-5' : 'p-4'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="email"
          className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2D1E2F] cursor-pointer"
        >
          <Mail className="w-3.5 h-3.5 text-[#FF6B8B] shrink-0" />
          <span>{friendName}&apos;s Email Address (Required for Pass Delivery)</span>
        </label>

        {isGoogleMatched && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6FAF7] border border-[#4ECDC4] text-[#175B56] text-[10px] font-extrabold">
            {googleProfile.picture && (
              <img
                src={googleProfile.picture}
                alt={googleProfile.name || googleProfile.email}
                referrerPolicy="no-referrer"
                className="w-3.5 h-3.5 rounded-full object-cover"
              />
            )}
            <CheckCircle2 className="w-3 h-3 text-[#2B8A7E]" />
            <span>Picked from Google</span>
          </span>
        )}
      </div>

      <div className="relative mt-2 flex items-center">
        <input
          ref={resolvedInputRef}
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          value={value}
          onFocus={handleOpenSuggestions}
          onClick={handleOpenSuggestions}
          onChange={(e) => {
            const nextVal = e.target.value
            onChange(nextVal)
            if (
              googleProfile &&
              nextVal.trim().toLowerCase() !== googleProfile.email.toLowerCase()
            ) {
              setGoogleProfile(null)
            }
          }}
          placeholder="Tap to pick or type your Gmail..."
          className={`w-full rounded-xl border-2 border-[#E6CFD9] focus:border-[#FF6B8B] bg-white py-2.5 pl-3.5 text-sm font-bold text-[#2D1E2F] outline-none transition-colors ${
            value.length > 0 ? 'pr-9' : 'pr-3.5'
          }`}
        />

        {value.length > 0 && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClearInput}
            aria-label="Clear email"
            className="absolute right-2.5 w-6 h-6 rounded-full bg-[#FFF0F5] hover:bg-[#FFE0EB] text-[#6E5A6F] hover:text-[#2D1E2F] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {(showSavedStrip || domainSuggestions.length > 0) && (
        <div className="mt-2.5 space-y-2 rounded-xl bg-white border border-[#EFE0E8] p-2.5">
          {showSavedStrip && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C748D]">
                Saved Emails on This Device (Tap to Select)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {savedEmails.map((saved) => {
                  const isActive = saved.toLowerCase() === lowerValue
                  const initial = saved.charAt(0).toUpperCase() || 'B'
                  return (
                    <div
                      key={saved}
                      className={`inline-flex items-center max-w-full rounded-full border text-xs font-bold transition-colors ${
                        isActive
                          ? 'bg-[#FFE8F0] border-[#FF6B8B] text-[#2D1E2F]'
                          : 'bg-[#FFF9FB] hover:bg-[#FFEFF5] border-[#E6CFD9] text-[#2D1E2F]'
                      }`}
                    >
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleSelectEmail(saved)}
                        className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 min-w-0 cursor-pointer"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#FF6B8B] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                          {isActive ? <Check className="w-3 h-3" /> : initial}
                        </span>
                        <span className="truncate max-w-[190px] sm:max-w-[240px]">
                          {saved}
                        </span>
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleRemoveSaved(saved)}
                        aria-label={`Remove saved email ${saved}`}
                        className="pr-2 pl-0.5 py-1 text-[#9E879F] hover:text-[#D90429] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {domainSuggestions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C748D]">
                Quick Complete
              </p>
              <div className="flex flex-wrap gap-1.5">
                {domainSuggestions.map((candidate) => (
                  <button
                    key={candidate}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelectEmail(candidate)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF9FB] hover:bg-[#FFE8F0] border border-[#E6CFD9] hover:border-[#FF6B8B] text-xs font-bold text-[#2D1E2F] max-w-full cursor-pointer transition-colors"
                  >
                    <span className="truncate max-w-[220px]">{candidate}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {googleConfigured && (
        <div className="mt-2.5 pt-2.5 border-t border-[#F2E4EB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span className="text-[11px] font-bold text-[#6E5A6F]">
            Choose a signed-in Google email directly:
          </span>
          <div ref={googleBtnRef} className="min-h-[34px] flex items-center" />
        </div>
      )}

      {error ? (
        <p className="mt-1.5 text-xs font-extrabold text-[#D90429]">{error}</p>
      ) : (
        <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#6E5A6F]">
          When you click Activate, confirmation emails go to your inbox and{' '}
          {senderName}&apos;s! ✨
        </p>
      )}
    </div>
  )
}
