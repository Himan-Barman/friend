import { existsSync, readdirSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import { editionDocument } from './shared/editionDocument.mts'

function audioPlaylist(edition: 'portal' | 'valley', folder: string): Plugin {
  const directory = fileURLToPath(new URL(`./public/${folder}`, import.meta.url))
  const id = `virtual:${edition}-playlist`
  const resolvedId = `\0${id}`
  const formats = new Set(['.mp3', '.m4a', '.aac', '.wav', '.flac', '.ogg', '.opus', '.webm'])
  const isSong = (file: string) => formats.has(extname(file).toLowerCase())
  return {
    name: `${edition}-playlist`,
    resolveId(source) { if (source === id) return resolvedId },
    load(source) {
      if (source !== resolvedId) return
      const files = existsSync(directory) ? readdirSync(directory, { withFileTypes: true }) : []
      const playlist = files.filter((file) => file.isFile() && isSong(file.name)).map((file) => file.name)
      return `export default ${JSON.stringify(playlist.sort((a, b) => a.localeCompare(b)))}`
    },
    configureServer(server) {
      server.watcher.add(directory)
      const refresh = (file: string) => {
        if (resolve(dirname(file)) !== directory || !isSong(file)) return
        const module = server.moduleGraph.getModuleById(resolvedId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh).on('unlink', refresh)
    },
  }
}

export default defineConfig({
  appType: 'mpa',
  plugins: [react(), tailwindcss(), editionDocument, audioPlaylist('portal', 'audio'), audioPlaylist('valley', 'valley/audio')],
  server: { port: 5174, strictPort: true },
  optimizeDeps: {
    include: [
      'react-dom/client',
      'three',
      'three/addons/geometries/RoundedBoxGeometry.js',
      'three/addons/objects/Reflector.js',
      'three/addons/utils/BufferGeometryUtils.js',
    ],
  },
  build: {
    rolldownOptions: {
      input: {
        portal: fileURLToPath(new URL('./index.html', import.meta.url)),
        valley: fileURLToPath(new URL('./valley/index.html', import.meta.url)),
      },
    },
  },
})
