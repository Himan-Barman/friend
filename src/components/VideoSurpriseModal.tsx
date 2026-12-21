import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useLenis } from 'lenis/react'
import {
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

export const SPECIAL_VIDEO_SRC = '/video/kuchu%20puchu.mp4'
export const SPECIAL_VIDEO_FILENAME = 'kuchu puchu.mp4'

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void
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
  const videoRef = useRef<HTMLVideoElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isLargeScreen, setIsLargeScreen] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const exitNativeFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return
    const fsDoc = document as FullscreenDocument
    const activeFs = fsDoc.fullscreenElement || fsDoc.webkitFullscreenElement
    if (!activeFs) return
    if (fsDoc.exitFullscreen) {
      void fsDoc.exitFullscreen().catch(() => {})
    } else if (fsDoc.webkitExitFullscreen) {
      void fsDoc.webkitExitFullscreen()
    }
  }, [])

  const handleClose = useCallback(() => {
    const vid = videoRef.current
    if (vid && !vid.paused) {
      vid.pause()
    }
    exitNativeFullscreen()
    setIsPlaying(false)
    setIsLargeScreen(false)
    onClose()
  }, [exitNativeFullscreen, onClose])

  useEffect(() => {
    if (!open) return
    lenis?.stop()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const fsDoc = document as FullscreenDocument
        if (fsDoc.fullscreenElement || fsDoc.webkitFullscreenElement) {
          return
        }
        handleClose()
      }
    }

    const handleFullscreenChange = () => {
      const fsDoc = document as FullscreenDocument
      const active = Boolean(
        fsDoc.fullscreenElement || fsDoc.webkitFullscreenElement
      )
      setIsLargeScreen(active)
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange
      )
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
    if (!vid || duration <= 0) return
    setCurrentTime(nextTime)
    vid.currentTime = nextTime
  }

  const toggleLargeScreen = () => {
    const fsDoc = document as FullscreenDocument
    const nativeFsActive = Boolean(
      fsDoc.fullscreenElement || fsDoc.webkitFullscreenElement
    )

    if (nativeFsActive || isLargeScreen) {
      setIsLargeScreen(false)
      exitNativeFullscreen()
      return
    }

    setIsLargeScreen(true)
    const frame = frameRef.current as FullscreenElement | null
    if (!frame) return
    if (frame.requestFullscreen) {
      void frame.requestFullscreen().catch(() => {})
    } else if (frame.webkitRequestFullscreen) {
      void frame.webkitRequestFullscreen()
    }
  }

  const handleDownloadClick = () => {
    onDownloadStarted?.(
      'Saving exact original MP4 — check Downloads / Phone Gallery once finished! 🎬'
    )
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
          className={`fixed inset-0 z-[130] flex items-center justify-center bg-[#1D1220]/90 backdrop-blur-md ${
            isLargeScreen ? 'p-0' : 'p-2.5 sm:p-5'
          }`}
        >
          <motion.div
            ref={frameRef}
            data-video-frame
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 8 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full flex flex-col overflow-hidden transition-colors duration-200 ${
              isLargeScreen
                ? 'h-dvh max-w-none rounded-none border-0 bg-[#0D0810] shadow-none'
                : 'max-w-3xl h-[78dvh] sm:h-[86dvh] rounded-[1.5rem] sm:rounded-[2.25rem] bg-[#FFFDFB] border-[3px] border-[#2D1E2F] shadow-[0_10px_0_#2D1E2F]'
            }`}
          >
            {/* Video Stage */}
            <div
              className={`relative flex-1 min-h-0 overflow-hidden flex items-center justify-center bg-[#120B14] ${
                isLargeScreen
                  ? 'm-0 rounded-none border-0'
                  : 'mx-2.5 sm:mx-4 mt-2.5 sm:mt-4 rounded-2xl border-2 border-[#2D1E2F]'
              }`}
            >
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

              {/* Close button cleanly floated at top-right */}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close video player"
                className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#2D1E2F]/85 hover:bg-[#2D1E2F] text-white border border-white/25 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-xs"
              >
                <X className="w-4 h-4" />
              </button>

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

            {/* Dedicated Video Control Bar */}
            <div
              className={`shrink-0 px-3 sm:px-4 py-2.5 sm:py-3 space-y-2 ${
                isLargeScreen
                  ? 'm-0 bg-[#1B121E]/95 border-t border-white/10 text-white'
                  : 'mx-2.5 sm:mx-4 my-2.5 sm:my-3.5 rounded-2xl bg-[#FFF6FA] border-2 border-[#2D1E2F] shadow-[0_3px_0_#2D1E2F]'
              }`}
            >
              {/* Interactive Seek Progress Slider */}
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  aria-label="Seek video timeline"
                  min={0}
                  max={duration || 0}
                  step={0.1}
                  disabled={!duration}
                  value={currentTime}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, #FF6B8B 0%, #FF6B8B ${progressPct}%, ${
                      isLargeScreen ? 'rgba(255,255,255,0.22)' : '#E6CFD9'
                    } ${progressPct}%, ${
                      isLargeScreen ? 'rgba(255,255,255,0.22)' : '#E6CFD9'
                    } 100%)`,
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
                    className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center cursor-pointer ${
                      isLargeScreen
                        ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                        : 'bg-white hover:bg-[#FFE8F0] text-[#2D1E2F] border-[#E6CFD9]'
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 text-[#FF6B8B]" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  <span
                    className={`font-mono text-[11px] sm:text-xs font-bold tabular-nums ${
                      isLargeScreen ? 'text-white/85' : 'text-[#5C495E]'
                    }`}
                  >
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
                    <span>Download</span>
                  </a>

                  <button
                    type="button"
                    onClick={toggleLargeScreen}
                    aria-label={
                      isLargeScreen ? 'Small screen view' : 'Large screen view'
                    }
                    className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center cursor-pointer ${
                      isLargeScreen
                        ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                        : 'bg-white hover:bg-[#FFE8F0] text-[#2D1E2F] border-[#E6CFD9]'
                    }`}
                  >
                    {isLargeScreen ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
