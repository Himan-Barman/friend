import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { featuredSongs, type MusicTrack } from './musicLibrary'
import './musicFilePicker.css'

const audioExtensions = /\.(mp3|m4a|aac|wav|flac|ogg|opus|webm)$/i

type FeaturedSong = typeof featuredSongs[number]

export function MusicFilePicker({ className, tracks, onChoose }: {
  className: string
  tracks: MusicTrack[]
  onChoose: (files: File[], selectFirst?: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const requested = useRef<FeaturedSong | undefined>(undefined)
  const [error, setError] = useState('')
  const missing = featuredSongs.filter(({ filename }) => !tracks.some(({ file }) => filename.test(file)))

  function choose(song?: FeaturedSong) {
    if (!input.current) return
    requested.current = song
    input.current.multiple = !song
    setError('')
    input.current.click()
  }

  return <>
    {missing.length > 0 && <ul className="music-device-songs" aria-label="Songs to add from your device">
      {missing.map((song) => <li key={song.name}>
        <button className="music-device-song" type="button" onClick={() => choose(song)} aria-label={`Choose a local file for ${song.name}`}>
          <strong>{song.name}</strong><span><Upload size={14} aria-hidden="true" /> Choose file</span>
        </button>
      </li>)}
    </ul>}
    <button className={className} type="button" onClick={() => choose()}><Upload size={16} aria-hidden="true" /> Add songs from device</button>
    <input ref={input} type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm" multiple hidden
      onChange={(event) => {
        const files = Array.from(event.currentTarget.files ?? [])
        const songs = files.filter((file) => file.type.startsWith('audio/') || audioExtensions.test(file.name))
        const song = requested.current
        const selected = song ? songs.filter((file) => song.filename.test(file.name)) : songs
        requested.current = undefined
        event.currentTarget.value = ''
        if (selected.length) onChoose(selected, Boolean(song))
        else if (files.length) setError(song ? `Choose the ${song.name} audio file.` : 'Choose an audio file such as MP3, M4A, or WAV.')
      }} />
    {error && <p role="status">{error}</p>}
  </>
}
