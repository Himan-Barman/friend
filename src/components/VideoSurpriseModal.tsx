import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useLenis } from 'lenis/react'
import {
  Download,
  Film,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

export const SPECIAL_VIDEO_SRC = '/video/InShot_20261222_003507327.mp4'
export const SPECIAL_VIDEO_FILENAME = 'InShot_20261222_003507327.mp4'

interface WebKitVideoElement extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void
}

interface VideoSurpriseModalProps {
  open: boolean
  friendName: string
  onClose: () => void
  onDownloadStarted?: (message: string) => void
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function VideoSurpriseModal({
  open,
  friendName,
  onClose,
  onDownloadStarted,
}: VideoSurpriseModalProps) {
  const lenis = useLenis()
  const videoRef = useRef<WebKitVideoElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [downloadNote, setDownloadNote] = useState<string | null>(null)

  const handleClose = useCallback(() => {
    const vid = videoRef.current
    if (vid && !vid.paused) {
      vid.pause()
    }
    setIsPlaying(false)
    setDownloadNote(null)
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!open) return
    lenis?.stop()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      lenis?.start()
    }
  }, [open, lenis, handleClose])

  const togglePlay = () => {
    const vid = videoRef.current
    if (!vid) return
    if (vid.paused || vid.ended) {
      vid
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
    } else {
      vid.pause()
      setIsPlaying(false)
    }
  }

  const toggleMute = () => {
    const vid = videoRef.current
    if (!vid) return
    vid.muted = !vid.muted
    setIsMuted(vid.muted)
  }

  const handleSeek = (nextTime: number) => {
    const vid = videoRef.current
    setCurrentTime(nextTime)
    if (vid) {
      vid.currentTime = nextTime
    }
  }

  const handleFullscreen = () => {
    const frame = frameRef.current
    const vid = videoRef.current
    if (frame?.requestFullscreen) {
      void frame.requestFullscreen().catch(() => {
        vid?.webkitEnterFullscreen?.()
      })
      return
    }
    vid?.webkitEnterFullscreen?.()
  }

  const handleDownloadClick = () => {
    const msg =
      'Saving exact original MP4 — check Downloads / Phone Gallery once finished! 🎬'
    setDownloadNote(msg)
    onDownloadStarted?.(msg)
  }

  if (typeof document === 'undefined') return null

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Special bestie video for ${friendName}`}
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[130] flex items-center justify-center p-2 sm:p-5 bg-[#1D1220]/90 backdrop-blur-md"
        >
          <motion.div
            ref={frameRef}
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 8 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[calc(100dvh-1rem)] sm:h-[calc(100dvh-2.5rem)] flex flex-col rounded-[1.5rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[3px] border-[#2D1E2F] shadow-[0_10px_0_#2D1E2F] overflow-hidden"
          >
            {/* Fullscreen Card Header */}
            <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 sm:px-6 py-3 border-b border-[#EFE0E8]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#D9466A] bg-[#FFE8F0] px-2.5 sm:px-3 py-1 rounded-full border border-[#FFC4D6] shrink-0">
                  <Film className="w-3.5 h-3.5" /> Special Video
                </span>
                <p className="text-sm sm:text-base font-bold font-display text-[#2D1E2F] truncate">
                  For {friendName} 💖
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close video player"
                className="w-9 h-9 rounded-full bg-[#2D1E2F] hover:bg-[#432F46] text-white flex items-center justify-center cursor-pointer shrink-0 shadow-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Video Stage */}
            <div className="relative flex-1 min-h-0 mx-2.5 sm:mx-5 mt-2.5 sm:mt-3.5 rounded-2xl border-2 border-[#2D1E2F] bg-[#120B14] overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                src={SPECIAL_VIDEO_SRC}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onLoadedMetadata={(e) => {
                  const vid = e.currentTarget
                  setDuration(vid.duration || 0)
                  setCurrentTime(vid.currentTime || 0)
                }}
                onTimeUpdate={(e) => {
                  setCurrentTime(e.currentTarget.currentTime || 0)
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                className="w-full h-full object-contain cursor-pointer"
              />

              {!isPlaying && (
                <motion.button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Play special video"
                  initial={{ scale: 0.9, opacity: 0.9 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.94 }}
                  className="absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#FF6B8B] hover:bg-[#FF577B] text-white border-[3px] border-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center cursor-pointer"
                >
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
                </motion.button>
              )}
            </div>

            {/* Dedicated Video Control Bar + Exact Original Download Icon */}
            <div className="shrink-0 mx-2.5 sm:mx-5 my-2.5 sm:my-3.5 rounded-2xl bg-[#FFF6FA] border-2 border-[#2D1E2F] px-3 sm:px-4 py-2.5 sm:py-3 space-y-2 shadow-[0_3px_0_#2D1E2F]">
              {/* Interactive Seek Progress Slider */}
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  aria-label="Seek video timeline"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, #FF6B8B 0%, #FF6B8B ${progressPct}%, #E6CFD9 ${progressPct}%, #E6CFD9 100%)`,
                  }}
                  className="video-seek-range w-full h-2 rounded-full appearance-none cursor-pointer accent-[#FF6B8B]"
                />
              </div>

              {/* Control Actions Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#FF6B8B] hover:bg-[#FF577B] text-white text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer shadow-2xs"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                    className="w-8 h-8 rounded-xl bg-white hover:bg-[#FFE8F0] text-[#2D1E2F] border-2 border-[#E6CFD9] flex items-center justify-center cursor-pointer"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 text-[#D9466A]" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  <span className="font-mono text-[11px] sm:text-xs font-bold text-[#5C495E] tabular-nums">
                    {formatDuration(currentTime)} / {formatDuration(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <a
                    href={SPECIAL_VIDEO_SRC}
                    download={SPECIAL_VIDEO_FILENAME}
                    onClick={handleDownloadClick}
                    aria-label="Download exact original video"
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl bg-[#4ECDC4] hover:bg-[#3FC1B8] text-[#172A2B] text-xs font-extrabold border-2 border-[#2D1E2F] cursor-pointer shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Video</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleFullscreen}
                    aria-label="Fullscreen video"
                    className="w-8 h-8 rounded-xl bg-white hover:bg-[#FFE8F0] text-[#2D1E2F] border-2 border-[#E6CFD9] flex items-center justify-center cursor-pointer"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {downloadNote && (
                <p className="text-[11px] font-bold text-[#176E63] text-center sm:text-left">
                  {downloadNote}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
