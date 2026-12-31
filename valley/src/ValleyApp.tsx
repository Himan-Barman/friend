import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Bus, Camera, Check, ChevronLeft, ChevronRight, CloudRain, CloudSun, Crosshair, Gem, Heart, House, Map, MapPin, Moon, Navigation, RotateCcw, ScrollText, Settings, Snowflake, Sun, X } from 'lucide-react'
import { DEFAULT_PERSONALIZATION } from './data/plans'
import { BikeController } from './BikeController'
import { ValleyAudio, ValleyDancePanel, ValleyMusicPanel } from './ValleyMusic'
import { useValleyMusic } from './valleyMusicPlayer'
import { fetchServerNowMs, UNLOCK_TARGET_MS } from './services/newYearClock'
import type { PlanId } from './types/friendship'
import { WATERFALL_LOOKOUT } from './valleyAquaticMap'
import { VALLEY_TIMES, WEATHER_MODES } from './valleyEnvironment'
import { DESTINATIONS, groundHeight, GUIDE, HEART_OUTLINE, isRoadside, LAKE_OUTLINE, MAP_BOUNDS, mapPosition, nearestTrail, roomAction, roomInteractionPoint, ROOMS, SCENIC_VIEWS, SPAWN, TRAFFIC_ROAD, TRAFFIC_STOP, TRAILS, type ScenicView, type WorldSpot } from './valleyMap'
import type { ValleyClient, ValleyState } from './valleyEngine'
import type { CameraMode } from './valleyCamera'
import type { MovePace } from './valleyPlayer'
import { ROAD_LENGTH, roadPose } from './valleyRoadLoop'
import type { RideControl } from './valleyRide'
import { GUIDED_STOPS, type TourState } from './valleyTour'
import { QUALITY, readValleySave, writeValleySave, type Quality, type ValleySave } from './valleySave'
import { WorldController } from './WorldController'
import { WorldDialog } from './WorldDialog'
import { MemoryWall, PromiseNote, Rulebook, WorldLetter } from './WorldStories'
import { WorldPass } from './WorldPass'
import { WorldWelcome } from './WorldWelcome'
import { editionArrival, editionHref, enterEdition, waitForEditionReveal, warmEditionFilm } from '../../shared/editionTransition'

type Overlay = WorldSpot | 'map' | 'controls' | 'scenic' | 'weather' | 'music' | 'dance'
type Waypoint = WorldSpot | 'waterfall' | 'blossom-road'
const MENU_TITLES: Partial<Record<Overlay, string>> = { map: 'Valley map', scenic: 'Scenic views', weather: 'Weather and time', music: 'Valley music', dance: 'Moonlight dance', controls: 'How to explore' }
const WALKING_SPOTS = {
  waterfall: { label: 'Waterfall terrace', point: WATERFALL_LOOKOUT },
  'blossom-road': { label: TRAFFIC_ROAD.name, point: TRAFFIC_STOP },
} as const

const ROOM_ICONS = { home: House, letter: BookOpen, memory: Camera, terms: ScrollText, garden: Heart, pass: Gem }
const ROOM_ACTION_LABELS = { terms: 'Read rulebook', letter: 'Read letter', pass: 'Open subscription' }
const WEATHER_OPTIONS = { normal: [CloudSun, 'Normal'], rainy: [CloudRain, 'Rainy'], winter: [Snowflake, 'Winter'] } as const
const TIME_OPTIONS = { day: [Sun, 'Day'], night: [Moon, 'Night'] } as const
const INITIAL: ValleyState = { ...SPAWN, nearby: null, indoor: null, walking: false, y: groundHeight(SPAWN.x, SPAWN.z), grounded: true, speed: 0, yaw: Math.PI, look: '0,-0.29', nearBike: false, bike: null }

function getConfig() {
  const query = new URLSearchParams(window.location.search)
  return {
    friendName: query.get('to')?.trim() || DEFAULT_PERSONALIZATION.friendName,
    senderName: query.get('from')?.trim() || DEFAULT_PERSONALIZATION.senderName,
    ownerEmail: query.get('owner')?.trim() || DEFAULT_PERSONALIZATION.ownerEmail,
    yearsLabel: query.get('years')?.trim() || DEFAULT_PERSONALIZATION.yearsLabel,
    customNote: query.get('note')?.trim() || '',
  }
}

function useTime() {
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, UNLOCK_TARGET_MS - Date.now()))
  useEffect(() => {
    let stopped = false
    let ms = Date.now()
    let anchor = performance.now()
    const tick = () => setRemainingMs(Math.max(0, UNLOCK_TARGET_MS - ms - (performance.now() - anchor)))
    const sync = async () => {
      const server = await fetchServerNowMs()
      if (stopped || server === null) return
      ms = server
      anchor = performance.now()
      tick()
    }
    void sync()
    const timer = window.setInterval(tick, 1000)
    return () => { stopped = true; window.clearInterval(timer) }
  }, [])
  return remainingMs
}

function ValleyMinimap({ player, visited, selected, large = false }: { player: ValleyState; visited: ValleySave['visited']; selected: Waypoint | null; large?: boolean }) {
  const base = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = base.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const sx = canvas.width / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)
    const sy = canvas.height / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ)
    const x = (value: number) => (value - MAP_BOUNDS.minX) * sx
    const z = (value: number) => (value - MAP_BOUNDS.minZ) * sy
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    function paintOutline(points: typeof LAKE_OUTLINE, color: string) {
      if (!ctx) return
      ctx.beginPath()
      points.forEach((point, index) => index ? ctx.lineTo(x(point.x), z(point.z)) : ctx.moveTo(x(point.x), z(point.z)))
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    }
    paintOutline(LAKE_OUTLINE, '#659faa')
    paintOutline(HEART_OUTLINE, '#829557')
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const trail of TRAILS) {
      ctx.beginPath()
      trail.samples.forEach((point, index) => index ? ctx.lineTo(x(point.x), z(point.z)) : ctx.moveTo(x(point.x), z(point.z)))
      ctx.lineWidth = trail.width * Math.min(sx, sy)
      ctx.strokeStyle = trail.color
      ctx.stroke()
    }
    ctx.beginPath()
    for (let distance = 0; distance < ROAD_LENGTH; distance += 2) {
      const point = roadPose(distance)
      if (distance === 0) ctx.moveTo(x(point.x), z(point.z))
      else ctx.lineTo(x(point.x), z(point.z))
    }
    ctx.closePath()
    ctx.lineWidth = TRAFFIC_ROAD.halfWidth * 2 * Math.min(sx, sy)
    ctx.strokeStyle = '#626371'
    ctx.stroke()
    ctx.setLineDash([3, 2])
    ctx.strokeStyle = '#ebc88a'
    ctx.lineWidth = 1
    ctx.stroke()
  }, [])

  return (
    <div className={`valley-minimap${large ? ' valley-minimap--large' : ''}`} aria-hidden="true">
      <canvas ref={base} width={252} height={369} />
      {ROOMS.map((room) => <i className={`map-building${selected === room.id ? ' is-selected' : ''}${visited.includes(room.id) ? ' is-visited' : ''}`} data-room={room.id} key={room.id} style={{ ...mapPosition(room), backgroundColor: room.roof, borderColor: room.glow }}>{large && <span>{room.title}</span>}</i>)}
      <i className="map-guide" style={mapPosition(GUIDE)} />
      <i className={`map-building map-overlook${selected === 'waterfall' ? ' is-selected' : ''}`} style={mapPosition(WATERFALL_LOOKOUT)}>{large && <span>Waterfall terrace</span>}</i>
      <i className={`map-building map-overlook${selected === 'blossom-road' ? ' is-selected' : ''}`} style={mapPosition(TRAFFIC_STOP)}>{large && <span>{TRAFFIC_ROAD.name}</span>}</i>
      <i className="map-player" style={{ ...mapPosition(player), '--heading': `${player.yaw - Math.PI}rad` } as React.CSSProperties} />
      <b className="map-north">N</b>
    </div>
  )
}

export function ValleyApp() {
  const [config] = useState(getConfig)
  const [overlay, setOverlay] = useState<Overlay | null>(() => editionArrival() ? null : 'himan')
  const [player, setPlayer] = useState(INITIAL)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const [save, setSave] = useState(readValleySave)
  const { visited, metGuide, quality, sensitivity, thumbstick, waterVolume, waterMuted, vehicleVolume, vehicleMuted, musicVolume, musicMuted, weather, timeOfDay } = save
  const music = useValleyMusic(musicVolume, musicMuted)
  const WeatherIcon = weather === 'normal' && timeOfDay === 'night' ? Moon : WEATHER_OPTIONS[weather][0]
  const [waypoint, setWaypoint] = useState<Waypoint | null>(null)
  const [mapNotice, setMapNotice] = useState('')
  const [tour, setTour] = useState<TourState | null>(null)
  const [initialPlan, setInitialPlan] = useState<PlanId>()
  const [initialStoryPage, setInitialStoryPage] = useState<number>()
  const [preview, setPreview] = useState(false)
  const [cameraMode, setCameraMode] = useState<CameraMode>('third person')
  const [scenic, setScenic] = useState<ScenicView | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [activePace, setActivePace] = useState<MovePace | null>(null)
  const [retry, setRetry] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  const client = useRef<ValleyClient | null>(null)
  const remainingMs = useTime()
  const move = useCallback((pace: MovePace) => client.current?.toggleMovement(pace), [])
  const steer = useCallback((lateral: number, forward: number) => client.current?.steer(lateral, forward), [])
  const controlBike = useCallback((control: RideControl, pressed: boolean) => client.current?.bikeControl(control, pressed), [])
  const tiltBike = useCallback((value: number) => client.current?.bikeTilt(value), [])
  const leaveBike = useCallback(() => client.current?.leaveBike(), [])
  const updatePlayer = useCallback((state: ValleyState) => {
    setPlayer(state)
    if (state.bike) setWaypoint(null)
  }, [])

  const updateTour = useCallback((state: TourState) => {
    setTour(state)
    if (state.phase !== 'arrived') return
    const stop = GUIDED_STOPS[state.index]
    const room = DESTINATIONS.find(({ id }) => id === stop.id)
    if (room) setSave((current) => current.visited.includes(room.id) ? current : { ...current, visited: [...current.visited, room.id] })
  }, [])

  const interact = useCallback((spot: WorldSpot, plan?: PlanId, storyPage?: number) => {
    if (spot === 'pass') setInitialPlan(plan)
    if (spot === 'terms' || spot === 'letter') setInitialStoryPage(storyPage)
    setOverlay(spot)
    setWaypoint(null)
    setSave((current) => spot === 'himan' ? { ...current, metGuide: true } : spot === 'home' || current.visited.includes(spot) ? current : { ...current, visited: [...current.visited, spot] })
  }, [])

  useEffect(() => {
    let disposed = false
    const mount = viewport.current
    if (!mount) return

    async function start() {
      if (!mount) return
      try {
        const [engine] = await Promise.all([import('./valleyEngine'), document.fonts.load('700 52px "Pixelify Sans Variable"'), waitForEditionReveal()])
        if (disposed) return
        client.current = engine.createValley(mount, config, { onState: updatePlayer, onTour: updateTour, onInteract: interact, onFailure: () => { setPlayer(INITIAL); setTour(null); setScenic(null); setStatus('fallback') }, onView: setCameraMode, onMenu: setOverlay, onMovement: setActivePace, onScenic: setScenic })
        setStatus('ready')
      } catch {
        if (!disposed) {
          mount.replaceChildren()
          setStatus('fallback')
        }
      }
    }
    void start()
    return () => {
      disposed = true
      client.current?.destroy()
      client.current = null
    }
  }, [config, interact, retry, updatePlayer, updateTour])

  useEffect(() => { writeValleySave(save) }, [save])
  useEffect(() => { client.current?.setWaterVolume(waterMuted ? 0 : waterVolume) }, [status, waterMuted, waterVolume])
  useEffect(() => { client.current?.setVehicleVolume(vehicleMuted ? 0 : vehicleVolume) }, [status, vehicleMuted, vehicleVolume])
  useEffect(() => { client.current?.setEnvironment(weather, timeOfDay) }, [status, weather, timeOfDay])
  useEffect(() => {
    client.current?.setQuality(quality)
    client.current?.setSensitivity(sensitivity)
  }, [quality, sensitivity, status])

  useEffect(() => {
    client.current?.setPaused(Boolean(overlay) || status !== 'ready', overlay === 'dance')
  }, [overlay, status])

  useEffect(() => {
    if (!celebrating || overlay) return
    const timer = window.setTimeout(() => setCelebrating(false), 7400)
    return () => window.clearTimeout(timer)
  }, [celebrating, overlay])

  function walkTo(spot: WorldSpot) {
    if (status !== 'ready') {
      interact(spot)
      return
    }
    const site = ROOMS.find(({ id }) => id === spot)
    const target = spot === 'himan' ? { x: GUIDE.x, z: GUIDE.z + 2 } : site ? roomInteractionPoint(site) : null
    if (!target) return
    if (!client.current?.goToDestination(target)) { setMapNotice('No connected path to this stop from here.'); return }
    setMapNotice('')
    setWaypoint(spot)
    setOverlay(null)
  }

  function followGuide() {
    setSave((current) => current.metGuide ? current : { ...current, metGuide: true })
    if (status !== 'ready') {
      interact('memory')
      return
    }
    client.current?.followHiman()
    setWaypoint(null)
    setOverlay(null)
  }

  function closeDialog() {
    if (overlay === 'himan') setSave((current) => current.metGuide ? current : { ...current, metGuide: true })
    setOverlay(null)
  }

  function walkToPoint(spot: keyof typeof WALKING_SPOTS) {
    if (!client.current?.goToDestination(WALKING_SPOTS[spot].point)) { setMapNotice('No connected path to this stop from here.'); return }
    setMapNotice('')
    setWaypoint(spot)
    setOverlay(null)
  }

  const room = ROOMS.find(({ id }) => overlay === id)
  const currentRoom = ROOMS.find(({ id }) => player.indoor === id)
  const nearbyRoom = ROOMS.find(({ id }) => player.nearby === id)
  const action = roomAction(player.indoor)
  const interaction = action ? ROOM_ACTION_LABELS[action] : player.nearBike ? `Ride with ${config.senderName}` : player.nearby === 'himan' ? `Talk to ${config.senderName}` : nearbyRoom ? `Open ${nearbyRoom.title}` : null
  const bike = player.bike
  const waypointRoom = ROOMS.find(({ id }) => waypoint === id)
  const location = (nearbyRoom?.id === 'pass' ? nearbyRoom.title : currentRoom?.title) || (isRoadside(player.x, player.z) ? TRAFFIC_ROAD.name : nearestTrail(player.x, player.z, 1.5)?.name) || 'The valley'
  const walkingSpot = waypoint === 'waterfall' || waypoint === 'blossom-road' ? WALKING_SPOTS[waypoint] : null
  const targetLabel = waypoint === 'himan' ? config.senderName : walkingSpot?.label || waypointRoom?.title
  const tourStop = tour && GUIDED_STOPS[tour.index]
  const overlayTitle = room?.title ?? (overlay === 'himan' ? tourStop?.title ?? `Welcome, ${config.friendName}!` : overlay && MENU_TITLES[overlay]) ?? ''
  const scenicIndex = SCENIC_VIEWS.findIndex(({ id }) => id === scenic)
  const musicPanel = { music, volume: musicVolume, muted: musicMuted,
    onVolume: (value: number) => setSave((current) => ({ ...current, musicVolume: value })),
    onMute: () => setSave((current) => ({ ...current, musicMuted: !current.musicMuted })),
  }

  function openScenic(view: ScenicView) {
    setOverlay(null)
    client.current?.setScenic(view)
  }

  function cycleScenic(direction: number) {
    openScenic(SCENIC_VIEWS[(scenicIndex + direction + SCENIC_VIEWS.length) % SCENIC_VIEWS.length].id)
  }

  return (
    <div className="valley-app">
      <ValleyAudio music={music} />
      <header className="valley-header" hidden={scenic !== null || bike !== null}>
        <a className="valley-brand" href={editionHref(import.meta.env.BASE_URL)} data-edition-link="portal" title="Switch to the BestiePass portal" aria-label="BestiePass — switch to the original portal" onPointerEnter={() => { void warmEditionFilm() }} onFocus={() => { void warmEditionFilm() }} onClick={(event) => enterEdition(event, 'portal')}><span className="brand-emblem"><span className="pixel-heart" aria-hidden="true" /></span><div>BestiePass<span className="brand-dot">.</span><small>CHERRY BLOSSOM VALLEY</small></div></a>
        <div className="valley-location"><MapPin size={15} /> {location}</div>
        <div className="valley-header-actions">
          <button className="valley-button" type="button" aria-label="World Map" onClick={() => setOverlay('map')}><Map size={17} /><span>World Map</span></button>
          {status === 'ready' && <button className="valley-button valley-icon" type="button" aria-label="Scenic views" title="Scenic views" onClick={() => setOverlay('scenic')}><Camera size={18} /></button>}
          {status === 'ready' && <button className="valley-button valley-icon" type="button" aria-label="Weather and time" title={`${WEATHER_OPTIONS[weather][1]} · ${TIME_OPTIONS[timeOfDay][1]}`} onClick={() => setOverlay('weather')}><WeatherIcon size={18} /></button>}
          <button className="valley-button valley-icon" type="button" aria-label="Settings and controls" onClick={() => setOverlay('controls')}><Settings size={18} /></button>
        </div>
      </header>

      <main className="valley-stage" aria-label="Cherry Blossom Valley" data-camera={bike ? 'bike chase' : cameraMode} data-scenic={scenic ?? undefined} data-weather={weather} data-time={timeOfDay} data-position={`${player.x.toFixed(3)},${player.y.toFixed(3)},${player.z.toFixed(3)}`} data-look={player.look} data-grounded={player.grounded} data-speed={player.speed.toFixed(2)} data-tour={tour?.phase} data-tour-stop={tourStop?.id}>
        <div className={`valley-canvas${status === 'ready' ? ' is-ready' : ''}`} ref={viewport} />
        <div className="valley-vignette" aria-hidden="true" />
        {celebrating && !overlay && !bike && <p className="celebration-message" role="status"><Heart size={17} aria-hidden="true" /> Here’s to another year, {config.friendName}!</p>}

        {status === 'loading' && <div className="world-loading" role="status"><span className="pixel-heart" aria-hidden="true" /><p>Building the valley…</p></div>}
        {status === 'fallback' && <div className="world-loading world-fallback" role="status"><h1>Cherry Blossom Valley</h1><p>3D rendering is unavailable. You can retry the scene or visit the rooms from the map.</p><button className="button button--primary" type="button" onClick={() => setOverlay('map')}><Map size={18} /> Open valley map</button><button className="text-button" type="button" onClick={() => { setStatus('loading'); setCameraMode('third person'); setRetry(retry + 1) }}>Retry 3D</button></div>}

        {scenic && <nav className="scenic-navigation" aria-label="Scenic camera controls">
          <button className="valley-button valley-icon" type="button" onClick={() => cycleScenic(-1)} aria-label="Previous scenic view"><ChevronLeft size={19} /></button>
          <span aria-live="polite">{SCENIC_VIEWS[scenicIndex].label}</span>
          <button className="valley-button valley-icon" type="button" onClick={() => cycleScenic(1)} aria-label="Next scenic view"><ChevronRight size={19} /></button>
          <button className="valley-button valley-icon" type="button" aria-label="Weather and time" onClick={() => setOverlay('weather')}><WeatherIcon size={17} /></button>
          <button className="valley-button valley-icon" type="button" onClick={() => client.current?.setScenic(null)} aria-label="Return to exploration"><X size={18} /></button>
        </nav>}

        {bike && <BikeController ride={bike} onControl={controlBike} onTilt={tiltBike} onExit={leaveBike} />}
        {status === 'ready' && !scenic && !bike && <>
          {overlay !== 'himan' && <aside className="quest-panel" aria-label="Current objective">
            {tour && tourStop ? <>
              <p className="eyebrow">{tour.phase === 'complete' ? 'TOUR COMPLETE' : `GUIDED TOUR · ${tour.index + 1} / ${GUIDED_STOPS.length}`}</p>
              <h1>{tour.phase === 'walking' ? `To ${tourStop.title}` : tourStop.title}</h1>
              <p role="status">{tour.returnToPath ? `Step back onto a valley path to continue with ${config.senderName}.` : tour.phase === 'walking' ? `Following ${config.senderName} along the trail.` : tour.phase === 'paused' ? 'The tour is paused.' : tourStop.description}</p>
              {(tour.phase === 'arrived' || tour.phase === 'paused') && <button type="button" className="valley-button tour-continue" onClick={followGuide}>Continue <ArrowRight size={16} aria-hidden="true" /></button>}
            </> : <>
              <p className="eyebrow">{visited.length} / {DESTINATIONS.length} DESTINATIONS</p>
              <h1>{player.nearBike ? 'Bus stop' : targetLabel ? `To ${targetLabel}` : metGuide ? 'Explore the valley' : `Find ${config.senderName}`}</h1>
              {!player.nearBike && !metGuide && !targetLabel && <p>Meet him by Blossom Gate.</p>}
              {!player.nearBike && !metGuide && !waypoint && <button type="button" className="quest-action" onClick={() => walkTo('himan')}><Navigation size={14} /> Walk to {config.senderName}</button>}
            </>}
          </aside>}

          <button className="minimap-button" type="button" aria-label="Open valley map" onClick={() => setOverlay('map')}>
            <span className="minimap-label"><MapPin size={13} /> VALLEY MAP</span><ValleyMinimap player={player} visited={visited} selected={waypoint} />
          </button>

          <div className="world-desktop-controls" aria-label="Keyboard controls"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Walk</span><span><kbd>E</kbd> Interact</span><span className="extra-controls">Drag to look</span></div>
          {!interaction && <div className="world-gesture-hint"><Crosshair size={14} /> Swipe to look</div>}
          {cameraMode === 'first person' && <div className="world-reticle" aria-hidden="true" />}
          {cameraMode !== 'third person' && <span className="camera-label">{cameraMode}</span>}

          {interaction && overlay !== 'himan' && <div className={`interaction-panel${player.nearBike ? ' interaction-panel--ride' : ''}`} role="status">
            <button className="button button--primary" type="button" onClick={() => client.current?.interact()}><kbd aria-hidden={player.nearBike}>E</kbd> {interaction}</button>
            {player.nearby === 'home' && <button className="button button--glass" type="button" onClick={() => client.current?.openHome()}>Open Our Little Home</button>}
          </div>}
          <WorldController paused={Boolean(overlay)} interaction={interaction} boarding={player.nearBike} cameraMode={cameraMode} activePace={activePace} thumbstick={thumbstick} onSteer={steer} onMove={move} onJump={() => client.current?.jump()}
            onInteract={() => client.current?.interact()} onToggleView={() => client.current?.toggleView()} onResetView={() => client.current?.orient()} />
        </>}
      </main>

      {overlay && (overlay !== 'himan' || status !== 'loading') && <WorldDialog title={overlayTitle} wide={overlay === 'memory' || overlay === 'pass' || overlay === 'map'} onClose={closeDialog}>
        {overlay === 'music' && <ValleyMusicPanel {...musicPanel} onDance={() => setOverlay('dance')} />}
        {overlay === 'dance' && <ValleyDancePanel {...musicPanel} onBack={() => setOverlay('music')} />}
        {overlay === 'himan' && (tourStop && tour ? <div className="guide-dialog">
          <p>{tour.phase === 'arrived' ? tourStop.description : `I’m ready when you are, ${config.friendName}.`}</p>
          <button className="button button--primary" type="button" onClick={followGuide}>{tour.phase === 'complete' ? 'Start the tour again' : 'Continue the tour'} <ArrowRight size={16} /></button>
          <button className="text-button" type="button" onClick={closeDialog}>Keep exploring</button>
        </div> : <WorldWelcome senderName={config.senderName} note={config.customNote} onFollow={followGuide} onExplore={closeDialog} />)}
        {overlay === 'map' && <div className="atlas-dialog">
          <ValleyMinimap player={player} visited={visited} selected={waypoint} large />
          <div className="atlas-stops">
            {mapNotice && <p role="status">{mapNotice}</p>}
            {!metGuide && <button type="button" onClick={() => walkTo('himan')}><Navigation size={19} /><span><strong>{config.senderName}</strong><small>Waiting by Blossom Gate</small></span><ArrowRight size={16} /></button>}
            {ROOMS.map(({ id, title, description }) => {
              const Icon = ROOM_ICONS[id]
              return <button key={id} type="button" onClick={() => walkTo(id)}><Icon size={19} /><span><strong>{title}</strong><small>{description}</small></span>{visited.includes(id) ? <Check size={17} /> : <ArrowRight size={16} />}</button>
            })}
            {status === 'ready' && <>
              <button type="button" onClick={() => walkToPoint('waterfall')}><Camera size={19} /><span><strong>Waterfall terrace</strong><small>Walk to the lakeshore overlook</small></span><ArrowRight size={16} /></button>
              <button type="button" onClick={() => walkToPoint('blossom-road')}><Bus size={19} /><span><strong>{TRAFFIC_ROAD.name}</strong><small>Find the motorcycle at the bus stop</small></span><ArrowRight size={16} /></button>
            </>}
          </div>
        </div>}
        {overlay === 'scenic' && <div className="atlas-stops">
          {SCENIC_VIEWS.map(({ id, label }) => <button key={id} type="button" onClick={() => openScenic(id)}><Camera size={19} /><span><strong>{label}</strong></span><ArrowRight size={16} /></button>)}
        </div>}
        {overlay === 'weather' && <div className="weather-dialog">
          <fieldset><legend>Weather</legend><div className="weather-options">
            {WEATHER_MODES.map((mode) => {
              const [Icon, label] = WEATHER_OPTIONS[mode]
              return <button className="valley-button" type="button" key={mode} aria-pressed={weather === mode} onClick={() => setSave((current) => ({ ...current, weather: mode }))}><Icon size={19} />{label}</button>
            })}
          </div></fieldset>
          <fieldset><legend>Time of day</legend><div className="weather-options weather-options--time">
            {VALLEY_TIMES.map((time) => {
              const [Icon, label] = TIME_OPTIONS[time]
              return <button className="valley-button" type="button" key={time} aria-pressed={timeOfDay === time} onClick={() => setSave((current) => ({ ...current, timeOfDay: time }))}><Icon size={19} />{label}</button>
            })}
          </div></fieldset>
        </div>}
        {overlay === 'controls' && <div className="controls-dialog">
          <button className="button button--glass" type="button" onClick={() => setOverlay('music')}>Music</button>
          <label className="valley-setting"><span id="graphics-setting-label">Graphics</span><select aria-labelledby="graphics-setting-label" value={quality} onChange={(event) => setSave({ ...save, quality: event.target.value as Quality })}>{QUALITY.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="valley-setting"><span id="look-sensitivity-label">Look sensitivity</span><input aria-labelledby="look-sensitivity-label" type="range" min="0.55" max="1.65" step="0.05" value={sensitivity} onChange={(event) => setSave({ ...save, sensitivity: event.target.valueAsNumber })} /></label>
          <label className="valley-setting valley-setting--check"><span>Show movement thumbstick</span><input type="checkbox" checked={thumbstick} onChange={(event) => setSave({ ...save, thumbstick: event.target.checked })} /></label>
          <label className="valley-setting valley-setting--check"><span>Mute water sounds</span><input type="checkbox" checked={waterMuted} onChange={(event) => setSave({ ...save, waterMuted: event.target.checked })} /></label>
          <label className="valley-setting"><span>Water volume</span><input type="range" min="0" max="1" step="0.01" value={waterVolume} disabled={waterMuted} onChange={(event) => setSave({ ...save, waterVolume: event.target.valueAsNumber })} /></label>
          <label className="valley-setting"><span>Mute vehicle sounds</span><input type="checkbox" checked={vehicleMuted} onChange={(event) => setSave({ ...save, vehicleMuted: event.target.checked })} /></label>
          <label className="valley-setting"><span>Vehicle volume</span><input type="range" min="0" max="1" step="0.01" value={vehicleVolume} disabled={vehicleMuted} onChange={(event) => setSave({ ...save, vehicleVolume: event.target.valueAsNumber })} /></label>
          <p>Tap Walk or Run to start moving in the direction you’re looking. Tap the active button again to stop. On a keyboard, use WASD or the arrow keys and hold <kbd>Shift</kbd> to run. Press <kbd>Space</kbd> to jump and <kbd>E</kbd> or A to interact.</p>
          <p>Drag to look and scroll to zoom. Press <kbd>V</kbd> to cycle third person, first person, orbit and aerial views. Press <kbd>M</kbd> for the map.</p>
          <button className="button button--glass" type="button" onClick={() => { client.current?.orient(); setOverlay(null) }}>Center camera <RotateCcw size={16} /></button>
          {cameraMode === 'first person' && <button className="button button--glass" type="button" onClick={() => { setOverlay(null); client.current?.enterPointerLock() }}>Capture mouse for first-person look</button>}
        </div>}
        {overlay === 'home' && <div className="guide-dialog"><h3>By the fireplace</h3><p>Take a seat, or pick a trail from the map.</p><button className="button button--glass" type="button" onClick={() => { client.current?.sit(); setOverlay(null) }}>Sit by the fireplace <House size={17} /></button><button className="text-button" type="button" onClick={() => setOverlay('map')}>Open the valley map</button></div>}
        {overlay === 'letter' && <WorldLetter friendName={config.friendName} senderName={config.senderName} initialPage={initialStoryPage} />}
        {overlay === 'memory' && <MemoryWall />}
        {overlay === 'terms' && <Rulebook initialPage={initialStoryPage} signed={save.signedRulebook} onSign={() => setSave({ ...save, signedRulebook: true })} />}
        {overlay === 'garden' && <PromiseNote senderName={config.senderName} />}
        {overlay === 'pass' && <div className="room-pass"><WorldPass config={config} initialPlan={initialPlan} remainingMs={remainingMs} checkingTime={false} locked={remainingMs > 0 && !preview} preview={preview} onPreview={import.meta.env.DEV ? () => setPreview(true) : undefined}
          onCelebrate={() => { setCelebrating(true); client.current?.celebrate() }} /></div>}
      </WorldDialog>}
    </div>
  )
}
