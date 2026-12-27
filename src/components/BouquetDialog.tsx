import { useId, useLayoutEffect, useRef, type RefObject } from 'react'
import { X } from 'lucide-react'
import { BouquetCard } from './BouquetCard'

interface BouquetDialogProps {
  timeRef: RefObject<number>
  senderName: string
  onClose: () => void
}

export function BouquetDialog({ timeRef, senderName, onClose }: BouquetDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()

  useLayoutEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="bouquet-dialog"
      aria-labelledby={title}
      onClose={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <BouquetCard
        timeRef={timeRef}
        senderName={senderName}
        titleId={title}
        headerAction={
          <button type="button" className="bouquet-icon" autoFocus aria-label="Close bouquet" onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        }
      />
    </dialog>
  )
}
