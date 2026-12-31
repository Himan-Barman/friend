import { useEffect, useRef, useState } from 'react'
import { ArrowRight, AudioLines, MapPin, Pause } from 'lucide-react'

const greeting = `${import.meta.env.BASE_URL}valley/world/himan-welcome.wav`

export function WorldWelcome({ senderName, note, onFollow, onExplore }: {
  senderName: string
  note: string
  onFollow: () => void
  onExplore: () => void
}) {
  const voice = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const audio = voice.current
    if (!audio) return
    const frame = window.requestAnimationFrame(() => { void audio.play().catch(() => {}) })
    return () => {
      window.cancelAnimationFrame(frame)
      audio.pause()
    }
  }, [])

  function togglePlayback() {
    const audio = voice.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    if (audio.ended) audio.currentTime = 0
    setUnavailable(false)
    void audio.play().catch((error: DOMException) => {
      if (error.name !== 'AbortError') setUnavailable(true)
    })
  }

  return (
    <div className="welcome-note">
      <p className="welcome-location"><MapPin size={14} aria-hidden="true" /> Blossom Gate</p>
      <blockquote className="welcome-letter">
        <p>Welcome to Cherry Blossom Valley. I’ve been waiting for you.</p>
        <p>We’ll start at Memory House and follow the valley trails to each stop. Explore as long as you like, then tap Continue when you’re ready.</p>
        {note && <p>{note}</p>}
        <cite>{senderName}</cite>
      </blockquote>
      <audio ref={voice} src={greeting} preload="auto" onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)} onError={() => { setPlaying(false); setUnavailable(true) }} />
      <div className="welcome-actions">
        <button className="button button--glass" type="button" onClick={togglePlayback}>
          {playing ? <Pause size={16} /> : <AudioLines size={16} />}
          {playing ? 'Pause greeting' : 'Play greeting'}
        </button>
        <button className="button button--primary" type="button" onClick={onFollow}>Follow {senderName} <ArrowRight size={16} /></button>
        <button className="text-button" type="button" onClick={onExplore}>Explore on my own</button>
      </div>
      {unavailable && <p className="welcome-audio-status" role="status">The welcome audio couldn’t play.</p>}
    </div>
  )
}
