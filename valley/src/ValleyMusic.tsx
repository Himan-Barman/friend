import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, AudioLines, Film, Music2, Pause, Play, Repeat, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { MusicFilePicker } from '../../shared/MusicFilePicker'
import type { Music } from './valleyMusicPlayer'
import './valleyMusic.css'

type MusicPanelProps = { music: Music; volume: number; muted: boolean; onVolume: (value: number) => void; onMute: () => void }

export function ValleyAudio({ music }: { music: Music }) {
  return <audio ref={music.audio} preload="metadata" loop={music.tracks.length === 1 && music.repeat}
    onPlaying={() => music.setPlaying(true)} onPause={() => music.setPlaying(false)} onEnded={music.ended}
    onError={() => { music.setPlaying(false); music.setError('This track could not be loaded.') }} />
}

function timeLabel(seconds: number) {
  const time = Math.floor(seconds)
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`
}

function MusicControls({ music, volume, muted, onVolume, onMute }: MusicPanelProps) {
  const { tracks } = music
  const [timeline, setTimeline] = useState({ position: 0, duration: 0 })
  useEffect(() => {
    const player = music.audio.current
    if (!player) return
    const sync = () => setTimeline({ position: player.currentTime, duration: Number.isFinite(player.duration) ? player.duration : 0 })
    const events = ['durationchange', 'timeupdate', 'loadedmetadata', 'emptied', 'seeking', 'seeked']
    events.forEach((event) => player.addEventListener(event, sync))
    sync()
    return () => events.forEach((event) => player.removeEventListener(event, sync))
  }, [music.audio])

  return <div className="music-controls">
    <div className="music-timeline">
      <span>{timeLabel(timeline.position)}</span>
      <input aria-label="Song position" type="range" min="0" max={timeline.duration || 1} step="0.1" value={timeline.position} disabled={!timeline.duration}
        onChange={(event) => {
          const position = event.currentTarget.valueAsNumber
          setTimeline((current) => ({ ...current, position }))
          music.seek(position)
        }} />
      <span>{timeLabel(timeline.duration)}</span>
    </div>
    <div className="music-transport">
      <div className="music-playback">
        {tracks.length > 1 && <button className="valley-button valley-icon" type="button" aria-label="Previous track" onClick={() => music.select((music.index + tracks.length - 1) % tracks.length)}><SkipBack size={17} /></button>}
        <button className="button button--primary music-play" type="button" onClick={music.toggle} aria-label={music.playing ? 'Pause music' : 'Play music'}>{music.playing ? <Pause size={19} /> : <Play size={19} />}</button>
        {tracks.length > 1 && <button className="valley-button valley-icon" type="button" aria-label="Next track" onClick={() => music.select((music.index + 1) % tracks.length)}><SkipForward size={17} /></button>}
        <button className="valley-button valley-icon" type="button" aria-label="Repeat playlist" aria-pressed={music.repeat} onClick={() => music.setRepeat(!music.repeat)}><Repeat size={17} /></button>
      </div>
      <div className="music-volume">
        <button className="valley-button valley-icon" type="button" aria-label={muted ? 'Unmute music' : 'Mute music'} onClick={onMute}>{muted || !volume ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
        <input aria-label="Music volume" type="range" min="0" max="1" step="0.01" value={volume} disabled={muted} onChange={(event) => onVolume(event.currentTarget.valueAsNumber)} />
      </div>
    </div>
    {music.error && <p className="music-status" role="status">{music.error}</p>}
  </div>
}

export function ValleyMusicPanel({ onDance, ...props }: MusicPanelProps & { onDance: () => void }) {
  const { music } = props
  const { track, tracks } = music
  return <div className="music-panel">
    {track && <>
      <div className="music-track">
        <span className="music-cover" aria-hidden="true"><Music2 size={29} /></span>
        {tracks.length > 1 ? <select aria-label="Track" value={music.index} onChange={(event) => music.select(Number(event.currentTarget.value))}>
          {tracks.map(({ name, src }, index) => <option key={src} value={index}>{name}</option>)}
        </select> : <strong>{track.name}</strong>}
      </div>
      <MusicControls {...props} />
      <button type="button" className="button button--glass music-watch" onClick={() => { if (!music.playing) music.start(); onDance() }}><Film size={18} /> Watch Brishti and Himan dance</button>
    </>}
    <MusicFilePicker tracks={tracks} onChoose={music.addFiles} className="button button--glass music-watch" />
    <p className="music-status">Songs from your device play in this tab.</p>
  </div>
}

export function ValleyDancePanel({ onBack, ...props }: MusicPanelProps & { onBack: () => void }) {
  const { music } = props
  const mount = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const timing = useRef(music.track?.timing)
  const [visual, setVisual] = useState<'loading' | 'ready' | 'failed'>('loading')
  useEffect(() => { timing.current = music.track?.timing }, [music.track])
  useEffect(() => {
    const target = mount.current
    let release: (() => void) | undefined
    let cancelled = false
    back.current?.focus({ preventScroll: true })
    if (target) void import('./valleyDance').then(({ mountValleyDance }) => {
      if (cancelled) return
      release = mountValleyDance(target, () => ({ time: music.audio.current?.currentTime ?? 0, ...timing.current }), () => setVisual('failed'))
      setVisual('ready')
    }).catch(() => { if (!cancelled) setVisual('failed') })
    return () => { cancelled = true; release?.() }
  }, [music.audio])

  return <div className="dance-view">
    <div className="dance-stage" data-visual={visual}>
      <div ref={mount} className="dance-canvas" role="img" aria-label="Brishti and Himan dancing in a moonlit cherry blossom garden" />
      {visual !== 'ready' && <span className="dance-status" role="status">{visual === 'loading' ? 'Opening the dance garden…' : 'The dance scene needs WebGL. You can still listen to the music.'}</span>}
    </div>
    <div className="dance-caption">
      <strong><AudioLines size={17} aria-hidden="true" /> {music.track?.name}</strong>
      <button ref={back} type="button" className="text-button" onClick={onBack}><ArrowLeft size={16} /> Back to music</button>
    </div>
    <MusicControls {...props} />
  </div>
}
