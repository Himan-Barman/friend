import { CuteSticker } from './Stickers'

interface FloatingStickerFieldProps {
  isSadMode?: boolean
  onStickerPop?: (label: string) => void
}

export function FloatingStickerField({
  isSadMode = false,
  onStickerPop,
}: FloatingStickerFieldProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 hidden xl:block"
    >
      <div className="pointer-events-auto absolute top-24 left-8 rotate-[-10deg] opacity-90 hover:opacity-100">
        <CuteSticker
          kind={isSadMode ? 'rain-cloud' : 'boba'}
          size={86}
          onClick={() => onStickerPop?.('Boba cheers! 🧋')}
        />
      </div>

      <div className="pointer-events-auto absolute top-32 right-10 rotate-[9deg] opacity-90 hover:opacity-100">
        <CuteSticker
          kind={isSadMode ? 'rain-cloud' : 'sparkle-cat'}
          size={90}
          onClick={() => onStickerPop?.('Meow-velous vibes! 🐱')}
        />
      </div>

      <div className="pointer-events-auto absolute bottom-20 left-12 rotate-[7deg] opacity-85 hover:opacity-100">
        <CuteSticker
          kind="cozy-frog"
          size={82}
          onClick={() => onStickerPop?.('Ribbit! Stay hydrated 🌱')}
        />
      </div>

      <div className="pointer-events-auto absolute bottom-24 right-12 rotate-[-8deg] opacity-85 hover:opacity-100">
        <CuteSticker
          kind="love-letter"
          size={86}
          onClick={() => onStickerPop?.('Special bestie delivery! 💌')}
        />
      </div>
    </div>
  )
}
