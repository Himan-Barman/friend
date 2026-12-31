import '@fontsource-variable/pixelify-sans'
import { createNewYearFireworks } from './newYearFireworks'
import { createNewYearAudio } from './newYearAudio'
import { SHOW_SECONDS } from './newYearScore'
import './newYearIntro.css'

export function startNewYearIntro(editionArrival: boolean) {
  document.documentElement.classList.remove('new-year-pending')
  if (editionArrival) return

  const stage = document.createElement('dialog')
  stage.className = 'new-year-intro'
  stage.dataset.renderer = 'canvas'
  stage.dataset.booting = 'true'
  const portrait = window.innerWidth / window.innerHeight < .90
  const art = `${import.meta.env.BASE_URL}new-year/fireworks-${portrait ? 'portrait' : 'wide'}`
  stage.style.setProperty('--new-year-plate', `url('${art}.webp')`)
  stage.setAttribute('aria-labelledby', 'new-year-intro-title')
  stage.innerHTML = `
    <canvas class="new-year-intro__fallback" aria-hidden="true"></canvas>
    <div class="new-year-intro__plate" aria-hidden="true"></div>
    <canvas class="new-year-intro__film" aria-hidden="true"></canvas>
    <video class="new-year-intro__video" aria-hidden="true" muted playsinline preload="none" disablepictureinpicture></video>
    <div class="new-year-intro__shade" aria-hidden="true"></div>
    <div class="new-year-intro__greeting">
      <p class="new-year-intro__year">2027</p>
      <h1 id="new-year-intro-title" tabindex="-1">Happy New Year</h1>
    </div>
    <button type="button" class="new-year-intro__sound" aria-pressed="false">Fireworks sound</button>
    <button type="button" class="new-year-intro__skip">Skip intro <span aria-hidden="true">→</span></button>`

  document.body.append(stage)
  stage.showModal()
  stage.querySelector('h1')?.focus({ preventScroll: true })

  const filmCanvas = stage.querySelector<HTMLCanvasElement>('.new-year-intro__film')!
  const video = stage.querySelector('video')!
  const fallback = stage.querySelector<HTMLCanvasElement>('.new-year-intro__fallback')!
  const soundButton = stage.querySelector<HTMLButtonElement>('.new-year-intro__sound')!
  const skipButton = stage.querySelector<HTMLButtonElement>('.new-year-intro__skip')!
  const paint = createNewYearFireworks(fallback)
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !paint
  const duration = still ? 2250 : SHOW_SECONDS * 1000
  const fade = still ? 270 : 620
  if (still) {
    stage.dataset.still = 'true'
    delete stage.dataset.booting
  }
  soundButton.hidden = still || !window.AudioContext

  return new Promise<void>((reveal) => {
    let frame = 0
    let endTimer = 0
    let fadeTimer = 0
    let started = 0
    let frameTime = -Infinity
    let closing = false
    let disposed = false
    let audio: ReturnType<typeof createNewYearAudio> | undefined
    let soundWanted = true
    let soundEnabled = false
    let film: ReturnType<typeof import('./newYearScene').createNewYearScene>
    let tryingVideo = false
    const time = () => started ? Math.max(0, (performance.now() - started) / 1000) : 0

    function releaseFilm() {
      stage.dataset.renderer = 'canvas'
      const current = film
      film = undefined
      current?.dispose()
    }

    function onContextLost(event: Event) {
      event.preventDefault()
      if (!film && stage.dataset.renderer === 'video') return
      releaseFilm()
      startVideo()
    }

    function startVideo() {
      if (tryingVideo || disposed || closing || time() > 13.5 || !video.canPlayType('video/webm; codecs="vp8"')) return
      tryingVideo = true
      video.muted = true
      video.addEventListener('loadedmetadata', () => {
        if (closing || disposed) return
        video.currentTime = Math.min(video.duration, time() + .05)
        void video.play().catch(() => { /* Keep the real-time or Canvas show underneath. */ })
      }, { once: true })
      video.addEventListener('playing', () => {
        if (closing || disposed) return
        const elapsed = time()
        if (!video.seeking && Math.abs(video.currentTime - elapsed) > .40) video.currentTime = Math.min(video.duration, elapsed + .05)
        const current = film
        film = undefined
        stage.dataset.renderer = 'video'
        delete stage.dataset.booting
        if (current) window.setTimeout(() => current.dispose(), 80)
      })
      video.addEventListener('waiting', () => { if (!closing && stage.dataset.renderer === 'video') stage.dataset.renderer = 'canvas' })
      video.addEventListener('error', () => { if (!closing && stage.dataset.renderer === 'video') stage.dataset.renderer = 'canvas' })
      video.src = `${art}.webm`
      video.load()
    }

    async function startSound() {
      if (closing || disposed || !soundWanted || soundButton.hidden || document.hidden) return
      let playback = audio
      try {
        playback ??= createNewYearAudio(time, portrait ? .69 : 1)
        audio = playback
        if (!await playback.start() || playback !== audio || closing || disposed || !soundWanted) return
        playback.setMuted(document.hidden)
        soundEnabled = true
        soundButton.setAttribute('aria-pressed', 'true')
      } catch {
        if (playback !== audio || closing || disposed) return
        playback?.dispose()
        audio = undefined
        soundEnabled = false
        soundButton.setAttribute('aria-pressed', 'false')
      }
    }

    function toggleSound() {
      if (closing || disposed) return
      soundWanted = !soundEnabled
      if (soundWanted) {
        void startSound()
      } else {
        audio?.setMuted(true)
        soundEnabled = false
        soundButton.setAttribute('aria-pressed', 'false')
      }
    }

    function onSoundGesture(event: Event) {
      if (soundEnabled || !(event.target instanceof Node)) return
      if (!soundButton.contains(event.target) && !skipButton.contains(event.target)) void startSound()
    }

    function finish() {
      if (disposed) return
      disposed = true
      if (!closing) reveal()
      window.clearTimeout(endTimer)
      window.clearTimeout(fadeTimer)
      window.cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibilityChanged)
      window.removeEventListener('pagehide', finish)
      window.removeEventListener('resize', drawStill)
      filmCanvas.removeEventListener('webglcontextlost', onContextLost)
      if (stage.open) stage.close()
      stage.remove()
      video.pause()
      if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load() }
      audio?.dispose()
      if (film) window.setTimeout(releaseFilm, 0)
    }

    function dismiss() {
      if (closing) return
      closing = true
      stage.dataset.leaving = 'true'
      document.removeEventListener('visibilitychange', visibilityChanged)
      window.clearTimeout(endTimer)
      window.cancelAnimationFrame(frame)
      audio?.dispose()
      soundButton.disabled = true
      reveal()
      fadeTimer = window.setTimeout(finish, fade)
    }

    function draw(now: number) {
      const elapsed = (now - started) / 1000
      if (elapsed > 2.65) delete stage.dataset.booting
      if (stage.dataset.renderer !== 'video' && now - frameTime > (film ? 12 : 27)) {
        if (film) {
          try {
            const quality = film.render(elapsed)
            if (quality !== undefined) {
              const tier = ['low', 'medium', 'high'][quality.tier]
              if (stage.dataset.quality !== tier) stage.dataset.quality = tier
              if (stage.dataset.renderer !== 'webgl') {
                stage.dataset.renderer = 'webgl'
                delete stage.dataset.booting
              }
              if (quality.slow) startVideo()
            }
          } catch { releaseFilm(); startVideo() }
        }
        if (!film) paint?.(elapsed)
        frameTime = now
      }
      frame = window.requestAnimationFrame(draw)
    }

    function drawStill() { paint?.(14.21) }

    function begin() {
      if (document.hidden || started || closing) return
      started = performance.now()
      stage.dataset.playing = 'true'
      if (still) drawStill()
      else {
        void startSound()
        draw(started)
        const context = filmCanvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
        const info = context?.getExtension('WEBGL_debug_renderer_info')
        const software = info && /swiftshader|llvmpipe|software/i.test(String(context?.getParameter(info.UNMASKED_RENDERER_WEBGL)))
        if (!context || software) startVideo()
        else void import('./newYearScene').then(({ createNewYearScene }) => {
          if (disposed || closing) return
          if (time() < 4.8) {
            try { film = createNewYearScene(filmCanvas) } catch { /* The lighter playback path is available below. */ }
          }
          if (!film) startVideo()
        }).catch(startVideo)
      }
      endTimer = window.setTimeout(dismiss, duration - fade)
    }

    function visibilityChanged() {
      if (document.hidden) { audio?.setMuted(true); return }
      if (!started) { begin(); return }
      if (time() >= (duration - fade) / 1000) { dismiss(); return }
      void startSound()
    }

    skipButton.addEventListener('click', dismiss)
    soundButton.addEventListener('click', toggleSound)
    if (!soundButton.hidden) {
      stage.addEventListener('click', onSoundGesture)
      stage.addEventListener('keydown', onSoundGesture)
    }
    stage.addEventListener('cancel', (event) => { event.preventDefault(); dismiss() })
    filmCanvas.addEventListener('webglcontextlost', onContextLost)
    document.addEventListener('visibilitychange', visibilityChanged)
    if (still) window.addEventListener('resize', drawStill)
    window.addEventListener('pagehide', finish)
    begin()
  })
}
