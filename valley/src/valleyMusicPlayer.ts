import { useEffect, useRef, useState } from 'react'
import files from 'virtual:valley-playlist'
import { portalTracks, siteTracks, useDeviceTracks, type MusicTrack } from '../../shared/musicLibrary'

function withDanceTiming(track: MusicTrack) {
  return { ...track, timing: track.file === 'Hello Honey Bunny (Full Song).mp3' ? { beat: .41398, offset: .089 } : { beat: .52, offset: 0 } }
}

const published = [...siteTracks(files, 'valley/audio'), ...portalTracks.filter(({ file }) => !files.includes(file))].map(withDanceTiming)

export function useValleyMusic(volume: number, muted: boolean) {
  const audio = useRef<HTMLAudioElement>(null)
  const request = useRef(0)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [repeat, setRepeat] = useState(true)
  const [error, setError] = useState('')
  const device = useDeviceTracks()
  const tracks = [...published, ...device.tracks.map(withDanceTiming)]
  const track = tracks[index]

  useEffect(() => {
    const player = audio.current
    if (player) { player.volume = volume; player.muted = muted }
  }, [muted, volume])

  function start(next = index, selected = tracks[next]) {
    const player = audio.current
    if (!player || !selected) return
    const active = ++request.current
    setError('')
    if (player.getAttribute('src') !== selected.src) player.src = selected.src
    else if (player.ended) player.currentTime = 0
    setIndex(next)
    void player.play().catch((cause: DOMException) => {
      if (request.current !== active || cause.name === 'AbortError') return
      setError(cause.name === 'NotAllowedError' ? 'Press Play to start the music.' : 'This track could not be played.')
    })
  }

  function select(next: number, selected = tracks[next]) {
    const player = audio.current
    if (!player || !selected || next === index) return
    if (!player.paused) { start(next, selected); return }
    request.current += 1
    setError('')
    setIndex(next)
    player.src = selected.src
  }

  function toggle() {
    if (audio.current?.paused !== false) start()
    else { request.current += 1; audio.current.pause() }
  }

  function seek(seconds: number) {
    const player = audio.current
    if (player && Number.isFinite(player.duration)) player.currentTime = seconds
  }

  function ended() {
    setPlaying(false)
    if (index < tracks.length - 1) start(index + 1)
    else if (repeat && tracks.length > 1) start(0)
  }

  function addFiles(files: File[], selectFirst = false) {
    const [first] = device.addFiles(files)
    if (selectFirst && first) select(tracks.length, withDanceTiming(first))
  }

  return { audio, track, tracks, index, playing, repeat, error, start, select, toggle, seek, ended, setPlaying, setError, setRepeat, addFiles }
}

export type Music = ReturnType<typeof useValleyMusic>
