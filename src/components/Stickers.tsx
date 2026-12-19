import { useId, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import brishtiBaddiePhoto from '../assets/brishti-baddie.jpg'
import chocolatePhoto from '../assets/chocolate.jpg'
import kinderJoyPhoto from '../assets/kinder-joy.jpg'
import type { MascotMood, StickerKind } from '../types/friendship'

interface MascotProps {
  mood: MascotMood
  size?: number
  className?: string
  onPoke?: () => void
}

/**
 * Mochi the Strawberry-Cream Bear/Cat Hero Sticker
 * Reacts dynamically to hopeful, excited, pleading, paused, and celebrating states.
 */
export function MochiMascotSticker({
  mood,
  size = 188,
  className = '',
  onPoke,
}: MascotProps) {
  const [pokeCount, setPokeCount] = useState(0)
  const uid = useId()
  const bodyGradId = `mochiBody-${uid}`
  const earGradId = `mochiEarInner-${uid}`
  const hatGradId = `hatGrad-${uid}`

  const handleClick = () => {
    setPokeCount((c) => c + 1)
    onPoke?.()
  }

  const bodyBounce =
    mood === 'celebrating'
      ? { y: [0, -14, 0, -8, 0], rotate: [0, -4, 4, -2, 0] }
      : mood === 'excited'
        ? { y: [0, -10, 0], scale: [1, 1.04, 1] }
        : mood === 'pleading'
          ? { x: [0, -2, 2, -2, 0], y: [0, 2, 0] }
          : mood === 'paused'
            ? { y: [0, 3, 0], rotate: [-1.5, 1.5, -1.5] }
            : { y: [0, -6, 0], rotate: [-1, 1, -1] }

  const transitionDuration =
    mood === 'celebrating'
      ? 1.5
      : mood === 'excited'
        ? 0.9
        : mood === 'pleading'
          ? 1.1
          : 3.2

  return (
    <motion.div
      className={`relative inline-flex select-none cursor-pointer touch-manipulation max-w-full ${className}`}
      style={{ width: size, height: size }}
      onClick={handleClick}
      whileHover={{ scale: 1.07, rotate: 2 }}
      whileTap={{ scale: 0.92, rotate: -4 }}
      animate={bodyBounce}
      transition={{
        duration: transitionDuration,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      title="Boop Mochi!"
    >
      {/* Interactive pop hearts when clicked */}
      <AnimatePresence>
        {pokeCount > 0 && (
          <motion.span
            key={pokeCount}
            initial={{ opacity: 1, y: 0, scale: 0.6 }}
            animate={{ opacity: 0, y: -42, scale: 1.3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 text-2xl z-20"
          >
            {mood === 'pleading' || mood === 'paused' ? '🥺' : '💖'}
          </motion.span>
        )}
      </AnimatePresence>

      <svg
        viewBox="0 0 220 220"
        className="w-full h-full sticker-cutout overflow-visible"
        aria-label={`Mochi mascot sticker looking ${mood}`}
      >
        <defs>
          <linearGradient id={bodyGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFDFB" />
            <stop offset="100%" stopColor="#FFE8EE" />
          </linearGradient>
          <linearGradient id={earGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFA8BF" />
            <stop offset="100%" stopColor="#FF7A9A" />
          </linearGradient>
          <linearGradient id={hatGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFD166" />
            <stop offset="100%" stopColor="#FF6B8B" />
          </linearGradient>
        </defs>

        {/* Celebration Party Hat */}
        {mood === 'celebrating' && (
          <motion.g
            initial={{ scale: 0, y: 12 }}
            animate={{ scale: 1, y: 0, rotate: [-5, 5, -5] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            style={{ transformOrigin: '110px 44px' }}
          >
            <polygon
              points="110,8 84,54 136,54"
              fill={`url(#${hatGradId})`}
              stroke="#2D1E2F"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="102" cy="36" r="4" fill="#FFF" opacity="0.85" />
            <circle cx="117" cy="42" r="4" fill="#A0F0E0" opacity="0.9" />
            <circle cx="110" cy="8" r="8" fill="#4ECDC4" stroke="#2D1E2F" strokeWidth="3.5" />
          </motion.g>
        )}

        {/* Rain cloud puff when pleading / paused */}
        {(mood === 'pleading' || mood === 'paused') && (
          <motion.g
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          >
            <path
              d="M150 32c-5 0-9 3-11 7-6 0-11 5-11 11 0 6 5 11 11 11h34c6 0 10-4 10-10 0-5-4-9-9-10-1-5-6-9-12-9-5 0-9 2-12 0z"
              fill="#CFE8FF"
              stroke="#2D1E2F"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <motion.circle
              cx="148"
              cy="68"
              r="3"
              fill="#5AA9E6"
              animate={{ y: [0, 12], opacity: [1, 0] }}
              transition={{ duration: 0.9, repeat: Infinity }}
            />
            <motion.circle
              cx="162"
              cy="68"
              r="3"
              fill="#5AA9E6"
              animate={{ y: [0, 12], opacity: [1, 0] }}
              transition={{ duration: 0.9, delay: 0.45, repeat: Infinity }}
            />
          </motion.g>
        )}

        {/* Left & Right Round Ears */}
        <motion.g
          animate={
            mood === 'excited' || mood === 'celebrating'
              ? { rotate: [-6, 6, -6] }
              : { rotate: [-2, 2, -2] }
          }
          transition={{ duration: 1.4, repeat: Infinity }}
          style={{ transformOrigin: '62px 62px' }}
        >
          <circle cx="60" cy="60" r="24" fill={`url(#${bodyGradId})`} stroke="#2D1E2F" strokeWidth="4.5" />
          <circle cx="61" cy="61" r="13" fill={`url(#${earGradId})`} />
        </motion.g>

        <motion.g
          animate={
            mood === 'excited' || mood === 'celebrating'
              ? { rotate: [6, -6, 6] }
              : { rotate: [2, -2, 2] }
          }
          transition={{ duration: 1.4, repeat: Infinity }}
          style={{ transformOrigin: '158px 62px' }}
        >
          <circle cx="160" cy="60" r="24" fill={`url(#${bodyGradId})`} stroke="#2D1E2F" strokeWidth="4.5" />
          <circle cx="159" cy="61" r="13" fill={`url(#${earGradId})`} />
        </motion.g>

        {/* Plump Head + Body */}
        <path
          d="M 46 118 C 46 66, 74 48, 110 48 C 146 48, 174 66, 174 118 C 174 166, 150 184, 110 184 C 70 184, 46 166, 46 118 Z"
          fill={`url(#${bodyGradId})`}
          stroke="#2D1E2F"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />

        {/* Belly Patch */}
        <ellipse cx="110" cy="154" rx="34" ry="22" fill="#FFF7FA" opacity="0.9" />

        {/* Rosy Cheeks */}
        <ellipse
          cx="69"
          cy="118"
          rx="12"
          ry="7.5"
          fill={mood === 'excited' || mood === 'celebrating' ? '#FF7597' : '#FF9FB7'}
          opacity={mood === 'pleading' ? 0.55 : 0.85}
        />
        <ellipse
          cx="151"
          cy="118"
          rx="12"
          ry="7.5"
          fill={mood === 'excited' || mood === 'celebrating' ? '#FF7597' : '#FF9FB7'}
          opacity={mood === 'pleading' ? 0.55 : 0.85}
        />

        {/* EYES by Mood */}
        {mood === 'celebrating' ? (
          <g stroke="#2D1E2F" strokeWidth="4.5" strokeLinecap="round" fill="none">
            <path d="M 73 105 Q 83 92 93 105" />
            <path d="M 127 105 Q 137 92 147 105" />
          </g>
        ) : mood === 'excited' ? (
          <g>
            {/* Starry Sparkling Eyes */}
            <circle cx="83" cy="103" r="10.5" fill="#2D1E2F" />
            <circle cx="137" cy="103" r="10.5" fill="#2D1E2F" />
            {/* Twinkling 4-point star inside eyes */}
            <path
              d="M 83 95 L 85.2 100.8 L 91 103 L 85.2 105.2 L 83 111 L 80.8 105.2 L 75 103 L 80.8 100.8 Z"
              fill="#FFE066"
            />
            <path
              d="M 137 95 L 139.2 100.8 L 145 103 L 139.2 105.2 L 137 111 L 134.8 105.2 L 129 103 L 134.8 100.8 Z"
              fill="#FFE066"
            />
          </g>
        ) : mood === 'pleading' || mood === 'paused' ? (
          <g>
            {/* Big Shimmering Puppy Eyes */}
            <circle cx="83" cy="105" r="11.5" fill="#2D1E2F" />
            <circle cx="137" cy="105" r="11.5" fill="#2D1E2F" />
            <motion.circle
              cx="87"
              cy="100"
              r="4.2"
              fill="#FFF"
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
            />
            <circle cx="79" cy="109" r="2.2" fill="#FFF" />
            <motion.circle
              cx="141"
              cy="100"
              r="4.2"
              fill="#FFF"
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
            />
            <circle cx="133" cy="109" r="2.2" fill="#FFF" />
            {/* Worried eyebrows */}
            <path
              d="M 70 88 Q 80 86 90 81"
              stroke="#2D1E2F"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 150 88 Q 140 86 130 81"
              stroke="#2D1E2F"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            {/* Shimmering Tear Drop */}
            <motion.path
              d="M 72 114 C 69 119 69 124 73 125 C 77 125 77 119 72 114 Z"
              fill="#72C6FF"
              animate={{ y: [0, 5, 0], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 1.3, repeat: Infinity }}
            />
          </g>
        ) : (
          /* Hopeful Blinking Eyes */
          <motion.g
            animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
            transition={{
              duration: 4.2,
              times: [0, 0.45, 0.48, 0.51, 1],
              repeat: Infinity,
            }}
            style={{ transformOrigin: '110px 103px' }}
          >
            <circle cx="83" cy="103" r="8.5" fill="#2D1E2F" />
            <circle cx="86" cy="99.5" r="3" fill="#FFF" />
            <circle cx="137" cy="103" r="8.5" fill="#2D1E2F" />
            <circle cx="140" cy="99.5" r="3" fill="#FFF" />
          </motion.g>
        )}

        {/* Cute Nose & Mouth */}
        <ellipse cx="110" cy="112" rx="4.5" ry="3.2" fill="#FF6B8B" />
        {mood === 'pleading' || mood === 'paused' ? (
          <path
            d="M 101 124 Q 105.5 119 110 123 Q 114.5 119 119 124"
            stroke="#2D1E2F"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        ) : mood === 'excited' || mood === 'celebrating' ? (
          <path
            d="M 98 119 Q 110 135 122 119 Z"
            fill="#FF7597"
            stroke="#2D1E2F"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M 101 120 Q 105.5 125 110 120 Q 114.5 125 119 120"
            stroke="#2D1E2F"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Waving Left Paw */}
        <motion.g
          animate={
            mood === 'hopeful' || mood === 'excited' || mood === 'celebrating'
              ? { rotate: [-12, 16, -12] }
              : { rotate: [0, -4, 0] }
          }
          transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '56px 142px' }}
        >
          <ellipse
            cx="42"
            cy="132"
            rx="14"
            ry="11"
            transform="rotate(-24 42 132)"
            fill={`url(#${bodyGradId})`}
            stroke="#2D1E2F"
            strokeWidth="4"
          />
          <circle cx="40" cy="131" r="4.5" fill="#FFB2C6" />
        </motion.g>

        {/* Right Paw holding a prop based on mood */}
        {mood === 'paused' ? (
          <g>
            <ellipse
              cx="172"
              cy="142"
              rx="13"
              ry="10"
              fill={`url(#${bodyGradId})`}
              stroke="#2D1E2F"
              strokeWidth="4"
            />
            {/* Tiny "MISS U" sign */}
            <rect
              x="148"
              y="108"
              width="54"
              height="30"
              rx="8"
              fill="#FFFDF5"
              stroke="#2D1E2F"
              strokeWidth="3.5"
            />
            <text
              x="175"
              y="127"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="800"
              fill="#FF6B8B"
              fontFamily="Fredoka, sans-serif"
            >
              MISS U
            </text>
          </g>
        ) : (
          <motion.g
            animate={mood === 'celebrating' ? { y: [0, -6, 0] } : undefined}
            transition={{ duration: 0.8, repeat: Infinity }}
          >
            <ellipse
              cx="174"
              cy="142"
              rx="13"
              ry="10"
              transform="rotate(20 174 142)"
              fill={`url(#${bodyGradId})`}
              stroke="#2D1E2F"
              strokeWidth="4"
            />
            {/* Little Heart Held or Floating */}
            {(mood === 'hopeful' || mood === 'excited' || mood === 'celebrating') && (
              <motion.path
                d="M 183 122 C 183 117 176 115 174 119 C 172 115 165 117 165 122 C 165 129 174 134 174 134 C 174 134 183 129 183 122 Z"
                fill="#FF6B8B"
                stroke="#2D1E2F"
                strokeWidth="3"
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 1.1, repeat: Infinity }}
                style={{ transformOrigin: '174px 124px' }}
              />
            )}
          </motion.g>
        )}

        {/* Tiny Floating Sparkles */}
        {(mood === 'excited' || mood === 'celebrating' || mood === 'hopeful') && (
          <>
            <motion.path
              d="M 28 74 L 31 81 L 38 84 L 31 87 L 28 94 L 25 87 L 18 84 L 25 81 Z"
              fill="#FFD166"
              stroke="#2D1E2F"
              strokeWidth="2"
              animate={{ scale: [0.8, 1.2, 0.8], rotate: [0, 15, 0] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              style={{ transformOrigin: '28px 84px' }}
            />
            <motion.path
              d="M 192 78 L 194.5 83.5 L 200 86 L 194.5 88.5 L 192 94 L 189.5 88.5 L 184 86 L 189.5 83.5 Z"
              fill="#4ECDC4"
              stroke="#2D1E2F"
              strokeWidth="2"
              animate={{ scale: [1.1, 0.75, 1.1], rotate: [0, -15, 0] }}
              transition={{ duration: 2.1, repeat: Infinity }}
              style={{ transformOrigin: '192px 86px' }}
            />
          </>
        )}
      </svg>
    </motion.div>
  )
}

export function BobaBuddySticker({ size = 84 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="sticker-cutout overflow-visible"
      animate={{ y: [0, -5, 0], rotate: [-2, 2, -2] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Straw */}
      <path
        d="M 66 12 L 58 46"
        stroke="#FF6B8B"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M 66 12 L 58 46"
        stroke="#2D1E2F"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
        opacity="0.12"
      />
      <line
        x1="62"
        y1="11"
        x2="54"
        y2="45"
        stroke="#2D1E2F"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <line
        x1="70"
        y1="13"
        x2="62"
        y2="47"
        stroke="#2D1E2F"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Cup Body */}
      <path
        d="M 32 42 L 88 42 L 80 100 C 79 105 74 108 69 108 L 51 108 C 46 108 41 105 40 100 Z"
        fill="#FFE6C7"
        stroke="#2D1E2F"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Milk Tea swirl */}
      <path
        d="M 35 60 Q 60 54 85 60 L 80 100 C 79 105 74 108 69 108 L 51 108 C 46 108 41 105 40 100 Z"
        fill="#F5C79B"
      />
      {/* Lid */}
      <rect
        x="26"
        y="34"
        width="68"
        height="11"
        rx="5.5"
        fill="#FFF5FA"
        stroke="#2D1E2F"
        strokeWidth="4"
      />
      {/* Pearls */}
      <motion.g
        animate={{ y: [0, -2, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <circle cx="48" cy="96" r="5" fill="#3B232E" />
        <circle cx="60" cy="98" r="5" fill="#3B232E" />
        <circle cx="72" cy="95" r="5" fill="#3B232E" />
        <circle cx="54" cy="87" r="4.5" fill="#3B232E" />
        <circle cx="67" cy="88" r="4.5" fill="#3B232E" />
      </motion.g>
      {/* Cute Face */}
      <circle cx="49" cy="68" r="3.5" fill="#2D1E2F" />
      <circle cx="71" cy="68" r="3.5" fill="#2D1E2F" />
      <ellipse cx="43" cy="73" rx="4.5" ry="2.5" fill="#FF8FA8" />
      <ellipse cx="77" cy="73" rx="4.5" ry="2.5" fill="#FF8FA8" />
      <path
        d="M 55 72 Q 60 77 65 72"
        stroke="#2D1E2F"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </motion.svg>
  )
}

export function RealBaddieSticker({ size = 84 }: { size?: number }) {
  return (
    <motion.div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center select-none"
      animate={{ y: [0, -5, 0], rotate: [-3, 2.5, -3] }}
      transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div className="w-full h-full rounded-[22%] p-[3px] bg-white border-[3px] border-[#2D1E2F] shadow-[0_6px_14px_rgba(45,30,47,0.2)] overflow-hidden">
        <img
          src={brishtiBaddiePhoto}
          alt="Brishti real baddie sticker"
          draggable={false}
          className="w-full h-full object-cover object-[50%_26%] rounded-[16%]"
        />
      </div>
      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded-full bg-[#2D1E2F] text-[#FFD166] text-[8px] font-extrabold tracking-wider whitespace-nowrap border border-white shadow-xs">
        BADDIE
      </span>
      <motion.svg
        width={Math.max(18, Math.round(size * 0.28))}
        height={Math.max(18, Math.round(size * 0.28))}
        viewBox="0 0 24 24"
        className="absolute -top-1.5 -right-1.5 pointer-events-none"
        animate={{ scale: [0.85, 1.25, 0.85], rotate: [0, 14, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        <path
          d="M 12 2 L 14.5 9.5 L 22 12 L 14.5 14.5 L 12 22 L 9.5 14.5 L 2 12 L 9.5 9.5 Z"
          fill="#FF6B8B"
          stroke="#2D1E2F"
          strokeWidth="2"
        />
      </motion.svg>
    </motion.div>
  )
}

export function KinderJoySticker({ size = 84 }: { size?: number }) {
  return (
    <motion.div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center select-none"
      animate={{ y: [0, -5, 0], rotate: [-3, 3, -3] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div className="w-full h-full rounded-[22%] p-[3px] bg-white border-[3px] border-[#2D1E2F] shadow-[0_6px_14px_rgba(45,30,47,0.16)] overflow-hidden">
        <img
          src={kinderJoyPhoto}
          alt="Kinder Joy sticker"
          draggable={false}
          className="w-full h-full object-cover rounded-[16%]"
        />
      </div>
      <motion.svg
        width={Math.max(18, Math.round(size * 0.28))}
        height={Math.max(18, Math.round(size * 0.28))}
        viewBox="0 0 24 24"
        className="absolute -top-1.5 -right-1.5 pointer-events-none"
        animate={{ scale: [0.85, 1.2, 0.85], rotate: [0, 12, 0] }}
        transition={{ duration: 1.6, repeat: Infinity }}
      >
        <path
          d="M 12 2 L 14.5 9.5 L 22 12 L 14.5 14.5 L 12 22 L 9.5 14.5 L 2 12 L 9.5 9.5 Z"
          fill="#FFD166"
          stroke="#2D1E2F"
          strokeWidth="2"
        />
      </motion.svg>
    </motion.div>
  )
}

export function ChocolateBarSticker({ size = 84 }: { size?: number }) {
  return (
    <motion.div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center select-none"
      animate={{ y: [0, -5, 0], rotate: [-2.5, 2.5, -2.5] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div className="w-full h-full rounded-[22%] p-[3px] bg-white border-[3px] border-[#2D1E2F] shadow-[0_6px_14px_rgba(45,30,47,0.16)] overflow-hidden">
        <img
          src={chocolatePhoto}
          alt="Chocolate bar sticker"
          draggable={false}
          className="w-full h-full object-cover rounded-[16%]"
        />
      </div>
      <motion.svg
        width={Math.max(18, Math.round(size * 0.28))}
        height={Math.max(18, Math.round(size * 0.28))}
        viewBox="0 0 24 24"
        className="absolute -top-1.5 -right-1.5 pointer-events-none"
        animate={{ scale: [0.9, 1.2, 0.9] }}
        transition={{ duration: 1.4, repeat: Infinity }}
      >
        <path
          d="M 12 21 C 12 21 3 15 3 8.5 C 3 5.5 5.5 3.5 8.5 4 C 10.3 4.3 11.4 5.5 12 6.5 C 12.6 5.5 13.7 4.3 15.5 4 C 18.5 3.5 21 5.5 21 8.5 C 21 15 12 21 12 21 Z"
          fill="#FF6B8B"
          stroke="#2D1E2F"
          strokeWidth="2"
        />
      </motion.svg>
    </motion.div>
  )
}

export function SparkleCatSticker({ size = 84 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="sticker-cutout overflow-visible"
      animate={{ rotate: [-2.5, 2.5, -2.5] }}
      transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Wagging Tail */}
      <motion.path
        d="M 88 86 Q 108 76 104 60"
        stroke="#2D1E2F"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
        animate={{ rotate: [-8, 12, -8] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ transformOrigin: '88px 86px' }}
      />
      <motion.path
        d="M 88 86 Q 108 76 104 60"
        stroke="#E4DBFF"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        animate={{ rotate: [-8, 12, -8] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ transformOrigin: '88px 86px' }}
      />
      {/* Ears */}
      <polygon points="30,48 36,20 55,36" fill="#E4DBFF" stroke="#2D1E2F" strokeWidth="4" strokeLinejoin="round" />
      <polygon points="90,48 84,20 65,36" fill="#E4DBFF" stroke="#2D1E2F" strokeWidth="4" strokeLinejoin="round" />
      <polygon points="36,43 40,28 50,37" fill="#FFA8C5" />
      <polygon points="84,43 80,28 70,37" fill="#FFA8C5" />
      {/* Chubby Head */}
      <ellipse cx="60" cy="68" rx="34" ry="30" fill="#F2EDFF" stroke="#2D1E2F" strokeWidth="4" />
      {/* Eyes */}
      <circle cx="47" cy="65" r="4.5" fill="#2D1E2F" />
      <circle cx="48.5" cy="63.5" r="1.5" fill="#FFF" />
      <circle cx="73" cy="65" r="4.5" fill="#2D1E2F" />
      <circle cx="74.5" cy="63.5" r="1.5" fill="#FFF" />
      {/* Blush & Whiskers */}
      <ellipse cx="38" cy="72" rx="5" ry="3" fill="#FF9EBB" />
      <ellipse cx="82" cy="72" rx="5" ry="3" fill="#FF9EBB" />
      <path d="M 55 72 Q 60 76 65 72" stroke="#2D1E2F" strokeWidth="3" strokeLinecap="round" fill="none" />
      <line x1="22" y1="66" x2="32" y2="68" stroke="#2D1E2F" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="22" y1="74" x2="32" y2="73" stroke="#2D1E2F" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="98" y1="66" x2="88" y2="68" stroke="#2D1E2F" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="98" y1="74" x2="88" y2="73" stroke="#2D1E2F" strokeWidth="2.5" strokeLinecap="round" />
      {/* Sparkle */}
      <motion.path
        d="M 96 22 L 98 28 L 104 30 L 98 32 L 96 38 L 94 32 L 88 30 L 94 28 Z"
        fill="#FFD166"
        stroke="#2D1E2F"
        strokeWidth="2"
        animate={{ scale: [0.8, 1.25, 0.8] }}
        transition={{ duration: 1.7, repeat: Infinity }}
        style={{ transformOrigin: '96px 30px' }}
      />
    </motion.svg>
  )
}

export function CozyFrogSticker({ size = 84 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="sticker-cutout overflow-visible"
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Sprout Leaf */}
      <motion.g
        animate={{ rotate: [-6, 8, -6] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{ transformOrigin: '60px 40px' }}
      >
        <path d="M 60 40 L 60 22" stroke="#2D1E2F" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M 60 24 C 46 14 40 24 56 30 Z" fill="#70E09A" stroke="#2D1E2F" strokeWidth="3" />
        <path d="M 60 24 C 74 14 80 24 64 30 Z" fill="#9CF0B8" stroke="#2D1E2F" strokeWidth="3" />
      </motion.g>
      {/* Frog Eyes bumps */}
      <circle cx="40" cy="48" r="14" fill="#9EEFC3" stroke="#2D1E2F" strokeWidth="4" />
      <circle cx="80" cy="48" r="14" fill="#9EEFC3" stroke="#2D1E2F" strokeWidth="4" />
      {/* Frog Body */}
      <ellipse cx="60" cy="72" rx="37" ry="27" fill="#9EEFC3" stroke="#2D1E2F" strokeWidth="4" />
      <ellipse cx="60" cy="81" rx="24" ry="14" fill="#E3FCEB" />
      {/* Eyes */}
      <circle cx="40" cy="48" r="5" fill="#2D1E2F" />
      <circle cx="41.5" cy="46.5" r="1.8" fill="#FFF" />
      <circle cx="80" cy="48" r="5" fill="#2D1E2F" />
      <circle cx="81.5" cy="46.5" r="1.8" fill="#FFF" />
      {/* Cheeks & Smile */}
      <ellipse cx="36" cy="69" rx="5.5" ry="3.2" fill="#FF9EBB" />
      <ellipse cx="84" cy="69" rx="5.5" ry="3.2" fill="#FF9EBB" />
      <path d="M 52 67 Q 60 74 68 67" stroke="#2D1E2F" strokeWidth="3.2" strokeLinecap="round" fill="none" />
    </motion.svg>
  )
}

export function LoveLetterSticker({ size = 84 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="sticker-cutout overflow-visible"
      animate={{ y: [0, -6, 0], rotate: [-2, 2, -2] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Cute Flapping Wings */}
      <motion.path
        d="M 26 60 C 10 46 8 64 22 72 Z"
        fill="#FFFFFF"
        stroke="#2D1E2F"
        strokeWidth="3.5"
        animate={{ rotate: [-10, 12, -10] }}
        transition={{ duration: 1.2, repeat: Infinity }}
        style={{ transformOrigin: '26px 65px' }}
      />
      <motion.path
        d="M 94 60 C 110 46 112 64 98 72 Z"
        fill="#FFFFFF"
        stroke="#2D1E2F"
        strokeWidth="3.5"
        animate={{ rotate: [10, -12, 10] }}
        transition={{ duration: 1.2, repeat: Infinity }}
        style={{ transformOrigin: '94px 65px' }}
      />
      {/* Envelope */}
      <rect
        x="24"
        y="40"
        width="72"
        height="48"
        rx="10"
        fill="#FFE5EC"
        stroke="#2D1E2F"
        strokeWidth="4"
      />
      <path
        d="M 26 44 L 60 69 L 94 44"
        fill="none"
        stroke="#2D1E2F"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Heart Seal */}
      <motion.path
        d="M 60 76 C 60 76 48 68 48 61 C 48 57 52 54 56 56 C 58 57 60 59 60 59 C 60 59 62 57 64 56 C 68 54 72 57 72 61 C 72 68 60 76 60 76 Z"
        fill="#FF6B8B"
        stroke="#2D1E2F"
        strokeWidth="3"
        animate={{ scale: [1, 1.14, 1] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        style={{ transformOrigin: '60px 65px' }}
      />
    </motion.svg>
  )
}

export function RainCloudSticker({ size = 84 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="sticker-cutout overflow-visible"
      animate={{ y: [0, 4, 0] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path
        d="M 36 80 H 86 C 97 80 104 72 104 62 C 104 52 96 45 87 44 C 84 30 71 22 57 24 C 45 26 37 35 35 45 C 24 46 16 54 16 64 C 16 74 25 80 36 80 Z"
        fill="#D7EEFF"
        stroke="#2D1E2F"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="57" r="4" fill="#2D1E2F" />
      <circle cx="72" cy="57" r="4" fill="#2D1E2F" />
      <path d="M 54 67 Q 60 62 66 67" stroke="#2D1E2F" strokeWidth="3" strokeLinecap="round" fill="none" />
      <motion.path
        d="M 44 86 C 40 94 40 99 44 100 C 48 100 48 94 44 86 Z"
        fill="#5AA9E6"
        animate={{ y: [0, 8], opacity: [1, 0] }}
        transition={{ duration: 1, repeat: Infinity }}
      />
      <motion.path
        d="M 74 86 C 70 94 70 99 74 100 C 78 100 78 94 74 86 Z"
        fill="#5AA9E6"
        animate={{ y: [0, 8], opacity: [1, 0] }}
        transition={{ duration: 1, delay: 0.5, repeat: Infinity }}
      />
    </motion.svg>
  )
}

export function StarTrophySticker({ size = 84 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="sticker-cutout overflow-visible"
      animate={{ rotate: [-3, 3, -3], scale: [1, 1.04, 1] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path
        d="M 60 14 L 73 41 L 103 45 L 81 66 L 86 96 L 60 82 L 34 96 L 39 66 L 17 45 L 47 41 Z"
        fill="#FFD166"
        stroke="#2D1E2F"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Cool Cute Sunglasses */}
      <rect x="40" y="51" width="17" height="11" rx="4" fill="#2D1E2F" />
      <rect x="63" y="51" width="17" height="11" rx="4" fill="#2D1E2F" />
      <line x1="57" y1="55" x2="63" y2="55" stroke="#2D1E2F" strokeWidth="3.5" />
      <line x1="43" y1="55" x2="48" y2="55" stroke="#FFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <line x1="66" y1="55" x2="71" y2="55" stroke="#FFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <path d="M 52 70 Q 60 77 68 70" stroke="#2D1E2F" strokeWidth="3.2" strokeLinecap="round" fill="none" />
    </motion.svg>
  )
}

export function DiscoHeartSticker({ size = 84 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="sticker-cutout overflow-visible"
      animate={{ scale: [1, 1.07, 1], rotate: [-2, 2, -2] }}
      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path
        d="M 60 98 C 60 98 20 74 20 46 C 20 31 32 22 45 24 C 53 25 58 31 60 35 C 62 31 67 25 75 24 C 88 22 100 31 100 46 C 100 74 60 98 60 98 Z"
        fill="#FF6B8B"
        stroke="#2D1E2F"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Glossy highlight */}
      <path
        d="M 33 41 C 34 34 40 31 45 32"
        stroke="#FFF"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />
      <circle cx="48" cy="54" r="3.5" fill="#2D1E2F" />
      <circle cx="72" cy="54" r="3.5" fill="#2D1E2F" />
      <path d="M 55 61 Q 60 66 65 61" stroke="#2D1E2F" strokeWidth="3" strokeLinecap="round" fill="none" />
      <motion.path
        d="M 96 20 L 98 26 L 104 28 L 98 30 L 96 36 L 94 30 L 88 28 L 94 26 Z"
        fill="#FFD166"
        stroke="#2D1E2F"
        strokeWidth="2"
        animate={{ scale: [0.7, 1.2, 0.7] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ transformOrigin: '96px 28px' }}
      />
    </motion.svg>
  )
}

interface CuteStickerProps {
  kind: StickerKind
  size?: number
  mood?: MascotMood
  interactive?: boolean
  className?: string
  onClick?: () => void
}

export function CuteSticker({
  kind,
  size = 84,
  mood = 'hopeful',
  interactive = true,
  className = '',
  onClick,
}: CuteStickerProps) {
  const [popped, setPopped] = useState(0)

  const handleClick = () => {
    if (interactive) {
      setPopped((p) => p + 1)
    }
    onClick?.()
  }

  const renderInner = () => {
    switch (kind) {
      case 'mochi':
        return <MochiMascotSticker mood={mood} size={size} />
      case 'real-baddie':
        return <RealBaddieSticker size={size} />
      case 'boba':
        return <BobaBuddySticker size={size} />
      case 'kinder-joy':
        return <KinderJoySticker size={size} />
      case 'chocolate-bar':
        return <ChocolateBarSticker size={size} />
      case 'sparkle-cat':
        return <SparkleCatSticker size={size} />
      case 'cozy-frog':
        return <CozyFrogSticker size={size} />
      case 'love-letter':
        return <LoveLetterSticker size={size} />
      case 'rain-cloud':
        return <RainCloudSticker size={size} />
      case 'star-trophy':
        return <StarTrophySticker size={size} />
      case 'disco-heart':
        return <DiscoHeartSticker size={size} />
    }
  }

  if (kind === 'mochi') {
    return (
      <MochiMascotSticker
        mood={mood}
        size={size}
        className={className}
        onPoke={onClick}
      />
    )
  }

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none touch-manipulation ${interactive ? 'cursor-pointer' : ''} ${className}`}
      whileHover={interactive ? { scale: 1.12, rotate: 5, y: -4 } : undefined}
      whileTap={interactive ? { scale: 0.88, rotate: -6 } : undefined}
      onClick={handleClick}
    >
      <AnimatePresence>
        {popped > 0 && (
          <motion.span
            key={popped}
            initial={{ opacity: 1, y: 0, scale: 0.6 }}
            animate={{ opacity: 0, y: -28, scale: 1.25 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none absolute -top-2 text-lg z-20"
          >
            ✨
          </motion.span>
        )}
      </AnimatePresence>
      {renderInner()}
    </motion.div>
  )
}
