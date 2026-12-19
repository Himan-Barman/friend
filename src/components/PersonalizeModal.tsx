import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Link2, Sparkles, X } from 'lucide-react'
import type { PersonalizationConfig } from '../types/friendship'

interface PersonalizeModalProps {
  open: boolean
  config: PersonalizationConfig
  onClose: () => void
  onSave: (next: PersonalizationConfig) => void
}

export function PersonalizeModal({
  open,
  config,
  onClose,
  onSave,
}: PersonalizeModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <PersonalizeDialog
          config={config}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </AnimatePresence>
  )
}

function PersonalizeDialog({
  config,
  onClose,
  onSave,
}: Omit<PersonalizeModalProps, 'open'>) {
  const [draft, setDraft] = useState<PersonalizationConfig>(config)
  const [linkCopied, setLinkCopied] = useState(false)

  const buildShareUrl = (c: PersonalizationConfig) => {
    const params = new URLSearchParams()
    if (c.friendName.trim()) params.set('to', c.friendName.trim())
    if (c.senderName.trim()) params.set('from', c.senderName.trim())
    if (c.ownerEmail.trim()) params.set('owner', c.ownerEmail.trim())
    if (c.yearsLabel.trim()) params.set('years', c.yearsLabel.trim())
    if (c.customNote.trim()) params.set('note', c.customNote.trim())
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`
  }

  const normalizeDraft = (): PersonalizationConfig => ({
    friendName: draft.friendName.trim() || 'Brishti',
    senderName: draft.senderName.trim() || 'Himan',
    ownerEmail: draft.ownerEmail.trim() || 'srhimonbarman@gmail.com',
    yearsLabel: draft.yearsLabel.trim() || 'Official Bestie',
    customNote: draft.customNote.trim() || config.customNote,
  })

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(normalizeDraft())
    onClose()
  }

  const handleCopyShareLink = async () => {
    const clean = normalizeDraft()
    onSave(clean)
    const shareUrl = buildShareUrl(clean)
    try {
      await navigator.clipboard.writeText(shareUrl)
      setLinkCopied(true)
      window.setTimeout(() => setLinkCopied(false), 2500)
    } catch {
      // Ignore if clipboard unavailable
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D1E2F]/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-[1.75rem] sm:rounded-[2rem] bg-[#FFFDFB] border-2 border-[#2D1E2F] p-5 sm:p-7 shadow-[0_8px_0_#2D1E2F]"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-2xl bg-[#FFE8F0] text-[#FF6B8B] flex items-center justify-center border border-[#FFC4D6]">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-xl font-bold text-[#2D1E2F]">
                Personalize BestiePass™
              </h3>
              <p className="text-xs font-semibold text-[#6E5A6F]">
                Make it custom &amp; copy a shareable link to send to her!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-[#FFF0F5] hover:bg-[#FFE0EB] text-[#2D1E2F] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#6E5A6F]">
                Friend&apos;s Name
              </span>
              <input
                type="text"
                value={draft.friendName}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, friendName: e.target.value }))
                }
                placeholder="e.g. Brishti"
                className="mt-1 w-full rounded-xl border-2 border-[#E9D7E0] focus:border-[#FF6B8B] bg-white px-3.5 py-2.5 text-sm font-bold text-[#2D1E2F] outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#6E5A6F]">
                Your Name
              </span>
              <input
                type="text"
                value={draft.senderName}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, senderName: e.target.value }))
                }
                placeholder="e.g. Himan"
                className="mt-1 w-full rounded-xl border-2 border-[#E9D7E0] focus:border-[#FF6B8B] bg-white px-3.5 py-2.5 text-sm font-bold text-[#2D1E2F] outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#6E5A6F]">
                Your Notification Email
              </span>
              <input
                type="email"
                value={draft.ownerEmail}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, ownerEmail: e.target.value }))
                }
                placeholder="srhimonbarman@gmail.com"
                className="mt-1 w-full rounded-xl border-2 border-[#E9D7E0] focus:border-[#FF6B8B] bg-white px-3.5 py-2.5 text-sm font-bold text-[#2D1E2F] outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#6E5A6F]">
                Friendship Streak Label
              </span>
              <input
                type="text"
                value={draft.yearsLabel}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, yearsLabel: e.target.value }))
                }
                placeholder="e.g. Official Bestie"
                className="mt-1 w-full rounded-xl border-2 border-[#E9D7E0] focus:border-[#FF6B8B] bg-white px-3.5 py-2.5 text-sm font-bold text-[#2D1E2F] outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#6E5A6F]">
              Renewal Note
            </span>
            <textarea
              rows={3}
              value={draft.customNote}
              onChange={(e) =>
                setDraft((d) => ({ ...d, customNote: e.target.value }))
              }
              className="mt-1 w-full rounded-xl border-2 border-[#E9D7E0] focus:border-[#FF6B8B] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#2D1E2F] outline-none resize-none"
            />
          </label>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#EEF1FF] hover:bg-[#DFE5FF] text-[#354B8C] font-extrabold text-xs border border-[#C3CEFF] cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              {linkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#2B9D8F]" /> Share Link Copied!
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" /> Save &amp; Copy Share Link
                </>
              )}
            </button>

            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white font-display font-bold text-sm border-2 border-[#2D1E2F] btn-tactile-pink cursor-pointer"
            >
              Apply Changes ✨
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}
