import { useRef } from 'react'
import { Music2, Pause, Play, X } from 'lucide-react'
import { MusicFilePicker } from '../../shared/MusicFilePicker'
import type { usePortalMusic } from '../usePortalMusic'

const controlClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-[#2D1E2F] px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer'

export function PortalMusic({ music }: { music: ReturnType<typeof usePortalMusic> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { track, tracks, playing, error } = music
  return <>
    <audio ref={music.audio} preload="auto" loop={music.loop}
      onCanPlay={music.onCanPlay}
      onLoadedMetadata={(event) => music.onLoadedMetadata(event.currentTarget)}
      onEnded={() => music.play()}
      onPlaying={() => music.setPlaying(true)}
      onPause={() => music.setPlaying(false)}
      onError={() => { music.setPlaying(false); music.setError('This song could not be loaded.') }} />
    <button type="button" aria-label="Music" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 border-[#2D1E2F] bg-[#FFF4F8] px-2.5 py-1 text-[11px] font-extrabold text-[#2D1E2F] hover:bg-[#FFE4EE] cursor-pointer transition-colors">
      <Music2 size={16} aria-hidden="true" className={playing ? 'text-[#D9466A]' : 'text-[#7D687F]'} />
      <span className="hidden sm:inline">Music</span>
    </button>

    <dialog ref={dialog} aria-labelledby="portal-music-title"
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-sm max-h-[80dvh] overflow-auto rounded-3xl border-[3px] border-[#2D1E2F] bg-[#FFF9FC] p-5 text-[#2D1E2F] shadow-[0_6px_0_#2D1E2F] backdrop:bg-[#211427]/60"
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="portal-music-title" className="flex items-center gap-2 font-display text-xl font-bold"><Music2 size={20} className="text-[#D9466A]" aria-hidden="true" /> Music</h2>
          <button type="button" aria-label="Close music" autoFocus onClick={() => dialog.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#FFE8F0] hover:bg-[#FFD6E5] cursor-pointer"><X size={19} aria-hidden="true" /></button>
        </div>
        {track && <div className="grid gap-2">
          <label htmlFor="portal-song" className="text-xs font-extrabold">Song</label>
          <select id="portal-song" value={track.src} onChange={(event) => {
            const next = tracks.find(({ src }) => src === event.target.value)
            if (next) music.select(next)
          }} className="min-h-11 w-full min-w-0 rounded-xl border-2 border-[#E5C9D7] bg-white px-3 py-2 text-sm font-semibold">
            {tracks.map(({ src, name }) => <option key={src} value={src}>{name}</option>)}
          </select>
          <button type="button" className={`${controlClass} bg-[#FFE4EE] hover:bg-[#FFD5E5]`} onClick={() => playing ? music.pause() : music.play(track, true)}>
            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {playing ? 'Pause' : 'Play'}
          </button>
        </div>}
        {error && <p role="status" className="text-sm text-[#8B294F]">{error}</p>}
        <MusicFilePicker tracks={tracks} onChoose={music.onChoose} className={`${controlClass} w-full bg-white hover:bg-[#FFF0F5]`} />
        <p className="text-xs text-[#6E5A6F]">Songs from your device play in this tab.</p>
      </div>
    </dialog>
  </>
}
