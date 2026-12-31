import { useEffect, useRef, useState } from 'react'
import files from 'virtual:portal-playlist'

export interface MusicTrack {
  file: string
  name: string
  src: string
}

function track(file: string, src: string): MusicTrack {
  return { file, name: file.replace(/\.[^.]+$/, ''), src }
}

export function siteTracks(names: string[], folder: string) {
  return names.map((file) => {
    const path = encodeURI(file).replaceAll('#', '%23').replaceAll('?', '%3F')
    return track(file, `${import.meta.env.BASE_URL}${folder}/${path}`)
  })
}

export const portalTracks = siteTracks(files, 'audio')

export function useDeviceTracks() {
  const sources = useRef(new Map<string, MusicTrack>())
  const [tracks, setTracks] = useState<MusicTrack[]>([])

  useEffect(() => {
    const local = sources.current
    return () => {
      local.forEach(({ src }) => URL.revokeObjectURL(src))
      local.clear()
    }
  }, [])

  function addFiles(files: File[]) {
    const local = sources.current
    const added: MusicTrack[] = []
    for (const file of files) {
      const key = JSON.stringify([file.name, file.size, file.lastModified])
      if (local.has(key)) continue
      const song = track(file.name, URL.createObjectURL(file))
      local.set(key, song)
      added.push(song)
    }
    if (added.length) setTracks([...local.values()])
    return added
  }

  return { tracks, addFiles }
}
