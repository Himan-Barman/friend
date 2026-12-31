import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function WorldDialog({ title, children, onClose, wide = false }: {
  title: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const trigger = document.activeElement
    dialog.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className={`world-dialog${wide ? ' world-dialog--wide' : ''}`}
      aria-labelledby={headingId}
      onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="dialog-interior">
        <header className="dialog-head">
          <h2 id={headingId}>{title}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog" autoFocus><X size={20} /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
