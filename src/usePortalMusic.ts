import { useEffect, useRef, useState } from 'react'
import { portalTracks, useDeviceTracks, type MusicTrack } from '../shared/musicLibrary'

const legacyFile = 'pascal-friendships.mp3'
const firstTrack = portalTracks.find(({ file }) => file === legacyFile) ?? portalTracks[0]

function loopStart(player: HTMLAudioElement, song?: MusicTrack) {
  return song?.file === legacyFile && Number.isFinite(player.duration) && player.duration > 44 ? 44 : 0
}

export function usePortalMusic() {
  const audio = useRef<HTMLAudioElement>(null)
  const initialPlay = useRef(false)
  const [track, setTrack] = useState<MusicTrack | undefined>(firstTrack)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const device = useDeviceTracks()
  const tracks = [...portalTracks, ...device.tracks]

  useEffect(() => {
    const player = audio.current
    if (firstTrack && player && !player.hasAttribute('src')) player.src = firstTrack.src
  }, [])

  function play(song = track, fromButton = false) {
    const player = audio.current
    if (!player || !song) return
    initialPlay.current = true
    const start = loopStart(player, song)
    if (player.ended || player.currentTime < start) player.currentTime = start
    setError('')
    void player.play().catch((cause: DOMException) => {
      if (player.getAttribute('src') !== song.src || cause.name === 'AbortError') return
      if (cause.name === 'NotAllowedError') {
        if (fromButton) setError('Press Play again to start the song.')
      } else setError('This song could not be played.')
    })
  }

  function select(song: MusicTrack) {
    const player = audio.current
    if (!player || song.src === track?.src) return
    const wasPlaying = !player.paused
    player.pause()
    player.src = song.src
    setPlaying(false)
    setError('')
    setTrack(song)
    if (wasPlaying) play(song, true)
  }

  function onChoose(files: File[], selectFirst = false) {
    const [first] = device.addFiles(files)
    if (first && (selectFirst || !track)) select(first)
  }

  function pause() {
    initialPlay.current = true
    audio.current?.pause()
  }

  return { audio, tracks, track, playing, error, setPlaying, setError, play, pause, select, onChoose, loop: track?.file !== legacyFile,
    onCanPlay() { if (!initialPlay.current && firstTrack && track === firstTrack) play() },
    onLoadedMetadata(player: HTMLAudioElement) {
      const start = loopStart(player, track)
      if (start && player.currentTime < start) player.currentTime = start
    },
  }
}
