import './editionTransition.css'

type Edition = 'portal' | 'valley'

const DURATION = 5000
const HANDOFF = 2900
const MARKER = 'editionSwitch'
const INVITE_FIELDS = ['to', 'from', 'owner', 'note', 'years']
let arrived = false
let active = false
let leaving = false
let arrivalReady: Promise<void> | undefined

export const editionArrival = () => arrived
export const editionDeparture = () => leaving

export function waitForEditionReveal() {
  return arrivalReady ?? Promise.resolve()
}

export function editionHref(destination: string) {
  const url = new URL(destination, window.location.href)
  const invite = new URLSearchParams(window.location.search)
  for (const key of INVITE_FIELDS) {
    const value = invite.get(key)
    if (value !== null) url.searchParams.set(key, value)
  }
  return url.href
}

const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

let filmModule: Promise<typeof import('./editionFilm') | undefined> | undefined

export function warmEditionFilm() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  filmModule ??= import('./editionFilm').catch(() => { filmModule = undefined; return undefined })
  return filmModule
}

function show(target: Edition, started: number, navigate?: () => void, reveal?: () => void) {
  active = true
  leaving = Boolean(navigate)
  const stage = document.createElement('div')
  stage.className = 'edition-transition'
  stage.dataset.editionTransition = target
  stage.innerHTML = '<div class="edition-transition__still" aria-hidden="true"></div><canvas aria-hidden="true"></canvas><div class="edition-transition__grade" aria-hidden="true"></div><div class="edition-transition__light" aria-hidden="true"></div><p class="edition-transition__title" aria-hidden="true"></p><p class="edition-transition__status" role="status"></p>'
  const canvas = stage.querySelector('canvas')!
  const caption = stage.querySelector<HTMLElement>('.edition-transition__title')!
  const root = document.getElementById('root')
  const wasInert = root?.inert ?? false
  if (root) root.inert = true
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!navigate) {
    stage.style.animationDelay = `${DURATION - 440 - (Date.now() - started)}ms`
    stage.dataset.arriving = 'true'
  }
  stage.style.setProperty('--emblem-poster', `url('${import.meta.env.BASE_URL}transition/emblem.webp')`)
  stage.style.setProperty('--grove-poster', `url('${import.meta.env.BASE_URL}transition/grove.webp')`)
  stage.style.setProperty('--emblem-portrait', `url('${import.meta.env.BASE_URL}transition/emblem-portrait.webp')`)
  stage.style.setProperty('--grove-portrait', `url('${import.meta.env.BASE_URL}transition/grove-portrait.webp')`)
  caption.textContent = target === 'valley' ? 'Cherry Blossom Valley' : 'BestiePass'
  stage.querySelector('[role="status"]')!.textContent = target === 'valley' ? 'Entering Cherry Blossom Valley' : 'Returning to BestiePass'
  document.body.append(stage)

  let frame = 0
  let handoff = 0
  let completion = 0
  let film: ReturnType<typeof import('./editionFilm').createEditionFilm> | undefined
  let done = false
  let lastFrame = -Infinity
  function releaseFilm() {
    stage.removeAttribute('data-film')
    const current = film
    film = undefined
    current?.dispose()
  }
  function lost(event: Event) {
    event.preventDefault()
    releaseFilm()
  }
  function blockInput(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key === 'F5') return
    event.stopImmediatePropagation()
    event.preventDefault()
  }
  function finish() {
    if (done) return
    done = true
    window.clearTimeout(handoff)
    window.clearTimeout(completion)
    window.cancelAnimationFrame(frame)
    canvas.removeEventListener('webglcontextlost', lost)
    stage.remove()
    if (root) root.inert = wasInert
    window.removeEventListener('keydown', blockInput, true)
    window.removeEventListener('keyup', blockInput, true)
    window.removeEventListener('pageshow', restore)
    active = leaving = false
    const current = film
    film = undefined
    if (current) window.setTimeout(() => current.dispose(), 200)
    if (reveal) window.requestAnimationFrame(() => window.setTimeout(reveal, 0))
  }
  function restore(event: PageTransitionEvent) { if (event.persisted) finish() }
  function draw(now: number) {
    const elapsed = Date.now() - started
    if (elapsed >= (navigate ? 15000 : DURATION)) { finish(); return }
    const progress = Math.max(0, Math.min(1, elapsed / DURATION))
    const exposure = reduced ? 0 : ease((progress - .43) / .127) * (1 - ease((progress - .615) / .148))
    const title = reduced ? 1 : ease((progress - .725) / .148)
    const shot = (target === 'valley') === (reduced || progress >= .58) ? 'grove' : 'emblem'
    if (stage.dataset.shot !== shot) stage.dataset.shot = shot
    const camera = reduced ? 0 : target === 'valley' ? progress : 1 - progress
    if (navigate) stage.style.opacity = String(ease(elapsed / 240))
    stage.style.setProperty('--exposure', String(exposure))
    stage.style.setProperty('--title', String(title))
    stage.style.setProperty('--title-rise', `${reduced ? 0 : (1 - title) * 14}px`)
    stage.style.setProperty('--poster-zoom', String(1 + camera * .15))
    const renderingDeadline = navigate ? HANDOFF - 180 : DURATION - 330
    if (film && exposure < .99 && elapsed < renderingDeadline && now - lastFrame >= film.frameInterval) {
      try {
        film.render(target, progress)
        if (stage.dataset.film !== 'ready') stage.dataset.film = 'ready'
        lastFrame = now
      } catch { releaseFilm() }
    }
    frame = window.requestAnimationFrame(draw)
  }
  window.addEventListener('keydown', blockInput, true)
  window.addEventListener('keyup', blockInput, true)
  window.addEventListener('pageshow', restore)
  canvas.addEventListener('webglcontextlost', lost)
  if (navigate) handoff = window.setTimeout(navigate, HANDOFF)
  completion = window.setTimeout(finish, Math.max(0, started + (navigate ? 15000 : DURATION) - Date.now()))
  draw(performance.now())
  void warmEditionFilm()?.then((module) => {
    const latestSetup = navigate ? HANDOFF - 1050 : DURATION - 750
    if (!module || done || Date.now() - started > latestSetup) return
    try { film = module.createEditionFilm(canvas) } catch { releaseFilm() }
  })
}

export function enterEdition(event: { preventDefault(): void; defaultPrevented: boolean; button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean; currentTarget: HTMLAnchorElement }, target: Edition) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  if (active) return
  const started = Date.now()
  const url = new URL(event.currentTarget.href)
  url.searchParams.set(MARKER, String(started))
  if (url.origin === location.origin) {
    void fetch(url).then(async (response) => {
      if (!response.ok) return
      const incoming = new DOMParser().parseFromString(await response.text(), 'text/html')
      for (const script of incoming.querySelectorAll<HTMLScriptElement>('script[type="module"][src]')) {
        const next = new URL(script.getAttribute('src')!, response.url)
        if (next.origin !== url.origin) continue
        const preload = document.createElement('link')
        preload.rel = 'modulepreload'
        preload.href = next.href
        document.head.append(preload)
      }
    }).catch(() => { /* The regular navigation can load the destination. */ })
  }
  show(target, started, () => location.assign(url))
}

export function resumeEdition(target: Edition) {
  document.documentElement.classList.remove('edition-pending')
  const url = new URL(location.href)
  const marker = url.searchParams.get(MARKER)
  if (!marker) return
  url.searchParams.delete(MARKER)
  history.replaceState(history.state, '', url)
  const started = Number(marker)
  const elapsed = Date.now() - started
  if (!Number.isFinite(started) || elapsed < 0 || elapsed > 30000) return
  arrived = true
  if (elapsed < DURATION) arrivalReady = new Promise<void>((resolve) => show(target, started, undefined, resolve))
}
