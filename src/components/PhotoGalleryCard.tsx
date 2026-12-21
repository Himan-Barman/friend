import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useLenis } from 'lenis/react'
import { ArrowLeft, ArrowRight, Camera, Expand, X } from 'lucide-react'
import booksPhoto from '../assets/gallery-books.jpg'
import dramaPhoto from '../assets/gallery-drama.jpg'
import fuchkaPhoto from '../assets/gallery-fuchka.jpg'
import hairStachePhoto from '../assets/gallery-hair-stache.jpg'
import kailashPhoto from '../assets/gallery-kailash.jpg'
import masterchefPhoto from '../assets/gallery-masterchef.jpg'
import penStachePhoto from '../assets/gallery-pen-stache.jpg'

interface GalleryPhoto {
  id: string
  src: string
  tag: string
  title: string
  caption: string
}

const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: 'masterchef',
    src: masterchefPhoto,
    tag: '👩‍🍳 MASTERCHEF ERA',
    title: "Chef Kuchupuchu's Kitchen",
    caption:
      'Paneer Masala, Veg Pulao, Chana, Roti & Gulab Jamun — official taste-tester reporting for duty!',
  },
  {
    id: 'fuchka',
    src: fuchkaPhoto,
    tag: '🏆 FUCHKA WAR',
    title: 'The Fuchka Champion Battle',
    caption:
      'Scoreboard on the line and full dramatic pout mode — only one Fuchka Champion leaves standing!',
  },
  {
    id: 'kailash',
    src: kailashPhoto,
    tag: '🏔️ BUCKET LIST',
    title: 'Kailash Yatra Together ॐ',
    caption:
      'Clause #8 locked in: snowy mountain winds, camera ready, and goofy selfies at Kailash!',
  },
  {
    id: 'drama',
    src: dramaPhoto,
    tag: '🎭 MOOD FORECAST',
    title: 'Roasting vs. Dramatic Pout',
    caption:
      'Unlimited roasting on the left, iconic crossed-arms Future Advocate pout on the right!',
  },
  {
    id: 'books',
    src: booksPhoto,
    tag: '⚖️ BIG DREAMS',
    title: 'LLB • MasterChef • Travel Plans',
    caption:
      'Law books, cooking dreams, travel plans, pink mugs, and cookie breaks all in one frame!',
  },
  {
    id: 'hair-stache',
    src: hairStachePhoto,
    tag: '🥄 HAIR STACHE',
    title: 'The Hair-Moustache Incident',
    caption:
      'Turning her hair into an instant moustache while Chef Advocate stands ready with the wooden spoon!',
  },
  {
    id: 'pen-stache',
    src: penStachePhoto,
    tag: '⚖️ FUTURE ADVOCATE',
    title: 'LLB Notes vs. Pen Moustache',
    caption:
      'Serious law student energy in yellow vs. zero seriousness balancing a pen with full peace-sign vibes!',
  },
]

export function PhotoGalleryCard() {
  const lenis = useLenis()
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const current = GALLERY_PHOTOS[activeIndex]

  const goPrev = useCallback(() => {
    setActiveIndex((i) => (i - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length)
  }, [])

  const goNext = useCallback(() => {
    setActiveIndex((i) => (i + 1) % GALLERY_PHOTOS.length)
  }, [])

  useEffect(() => {
    if (!lightboxOpen) return
    lenis?.stop()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false)
      } else if (e.key === 'ArrowLeft') {
        goPrev()
      } else if (e.key === 'ArrowRight') {
        goNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      lenis?.start()
    }
  }, [lightboxOpen, lenis, goPrev, goNext])

  return (
    <>
      <section className="w-full min-h-[520px] md:min-h-[400px] flex flex-col justify-between rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[2.5px] border-[#2D1E2F] p-5 sm:p-8 shadow-[0_6px_0_#2D1E2F] sm:shadow-[0_8px_0_#2D1E2F]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A] bg-[#FFE8F0] px-3 py-1 rounded-full border border-[#FFC4D6]">
              <Camera className="w-3.5 h-3.5" /> Bestie Photo Gallery
            </span>
          </div>
          <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#FFF3CD] text-[#7D5800] border border-[#FFE082]">
            {activeIndex + 1} / {GALLERY_PHOTOS.length}
          </span>
        </div>

        {/* Main Gallery Body */}
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[285px_1fr] gap-4 sm:gap-6 items-center my-auto">
          {/* Featured Square Photo */}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="group relative w-full max-w-[235px] sm:max-w-[260px] md:max-w-none mx-auto aspect-square rounded-2xl sm:rounded-3xl overflow-hidden border-[2.5px] border-[#2D1E2F] bg-[#FFF4F8] shadow-[0_5px_0_#2D1E2F] cursor-pointer"
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={current.id}
                src={current.src}
                alt={current.title}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.03 }}
                transition={{ duration: 0.22 }}
                className="w-full h-full object-cover"
              />
            </AnimatePresence>
            <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#2D1E2F]/85 text-white text-[10px] font-extrabold inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
              <Expand className="w-3 h-3" /> Zoom
            </span>
          </button>

          {/* Caption + Thumbnails + Controls */}
          <div className="flex flex-col justify-between min-w-0 space-y-3.5">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="text-center md:text-left space-y-1.5"
              >
                <span className="inline-block text-[10px] sm:text-[11px] font-extrabold tracking-wider px-2.5 py-0.5 rounded-full bg-[#E3FAF4] text-[#176E63] border border-[#A6EBDC]">
                  {current.tag}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#2D1E2F] leading-tight">
                  {current.title}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-[#5C495E] leading-relaxed">
                  {current.caption}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Clickable Thumbnail Pickers */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {GALLERY_PHOTOS.map((photo, idx) => {
                const isActive = idx === activeIndex
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View ${photo.title}`}
                    className={`relative aspect-square rounded-lg sm:rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#2D1E2F] ring-2 ring-[#FF6B8B] scale-105'
                        : 'border-[#E6CFD9] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.title}
                      className="w-full h-full object-cover"
                    />
                  </button>
                )
              })}
            </div>

            {/* Prev / Next Controls */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={goPrev}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FFF4F8] text-[#2D1E2F] text-xs font-extrabold border-2 border-[#E6CFD9] cursor-pointer inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Prev
              </button>

              <span className="text-[11px] font-bold text-[#8B738E]">
                Tap photo to view full size ✨
              </span>

              <button
                type="button"
                onClick={goNext}
                className="px-3.5 py-2 rounded-xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer inline-flex items-center gap-1 shadow-xs"
              >
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Fullscreen Lightbox rendered via Portal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lightboxOpen && (
              <motion.div
                data-lenis-prevent
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxOpen(false)}
                className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#2D1E2F]/80 backdrop-blur-xs"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-lg rounded-[2rem] bg-white border-[3px] border-[#2D1E2F] p-4 sm:p-5 shadow-[0_10px_0_#2D1E2F]"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(false)}
                    aria-label="Close photo preview"
                    className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-[#2D1E2F] text-white flex items-center justify-center cursor-pointer shadow"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="aspect-square w-full rounded-2xl overflow-hidden border-2 border-[#2D1E2F]">
                    <img
                      src={current.src}
                      alt={current.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base sm:text-lg font-bold font-display text-[#2D1E2F]">
                        {current.title}
                      </p>
                      <p className="text-xs font-semibold text-[#6E5A6F]">
                        {current.caption}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous photo"
                        className="w-9 h-9 rounded-xl bg-[#FFF4F8] border-2 border-[#2D1E2F] flex items-center justify-center cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next photo"
                        className="w-9 h-9 rounded-xl bg-[#FF6B8B] text-white border-2 border-[#2D1E2F] flex items-center justify-center cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  )
}
