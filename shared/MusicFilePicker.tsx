import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'

const audioExtensions = /\.(mp3|m4a|aac|wav|flac|ogg|opus|webm)$/i

export function MusicFilePicker({ className, onChoose }: { className: string; onChoose: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(false)

  return <>
    <button className={className} type="button" onClick={() => input.current?.click()}><Upload size={16} aria-hidden="true" /> Add songs from device</button>
    <input ref={input} type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm" multiple hidden
      onChange={(event) => {
        const files = Array.from(event.currentTarget.files ?? [])
        const songs = files.filter((file) => file.type.startsWith('audio/') || audioExtensions.test(file.name))
        event.currentTarget.value = ''
        setError(files.length > 0 && songs.length === 0)
        if (songs.length) onChoose(songs)
      }} />
    {error && <p role="status">Choose an audio file such as MP3, M4A, or WAV.</p>}
  </>
}
