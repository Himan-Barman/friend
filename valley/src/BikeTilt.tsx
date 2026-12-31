import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, Smartphone } from 'lucide-react'

type TiltMode = 'off' | 'requesting' | 'centering' | 'on' | 'unavailable'
type MotionAccess = { requestPermission?: () => Promise<'granted' | 'denied'> }
type Sensor = 'orientation' | 'motion'

const radians = Math.PI / 180

function supportsTouch() {
  return navigator.maxTouchPoints > 0 || window.matchMedia('(any-pointer: coarse)').matches
}

function motionPermission() {
  const orientation = window.DeviceOrientationEvent as MotionAccess | undefined
  if (typeof orientation?.requestPermission === 'function') return orientation.requestPermission.bind(orientation)
  const motion = window.DeviceMotionEvent as MotionAccess | undefined
  if (typeof motion?.requestPermission === 'function') return motion.requestPermission.bind(motion)
  return undefined
}

function sensorMessage() {
  if (!window.isSecureContext) return 'Open the game over HTTPS for tilt. The arrows work here.'
  if (!window.DeviceOrientationEvent && !window.DeviceMotionEvent) return 'Motion sensors unavailable. Use the arrows.'
  return ''
}

function screenAngle() {
  const modern = window.screen.orientation?.angle
  const legacy = window.orientation
  if (!modern && typeof legacy === 'number') return legacy
  return modern ?? 0
}

export function BikeTilt({ onTilt }: { onTilt: (value: number) => void }) {
  const [touch] = useState(supportsTouch)
  const [message, setMessage] = useState(() => touch ? sensorMessage() : '')
  const [mode, setMode] = useState<TiltMode>(() => {
    if (!touch || motionPermission()) return 'off'
    return message ? 'unavailable' : 'centering'
  })
  const indicator = useRef<HTMLButtonElement>(null)
  const recenter = useRef<() => void>(null)
  const listening = mode === 'centering' || mode === 'on'

  async function toggle() {
    if (listening) {
      setMode('off')
      setMessage('')
      return
    }
    const unavailable = sensorMessage()
    setMessage(unavailable)
    if (unavailable) {
      setMode('unavailable')
      return
    }
    setMode('requesting')
    try {
      const request = motionPermission()
      if (request && await request() !== 'granted') {
        setMessage('Motion access denied. Use the arrows.')
        setMode('unavailable')
        return
      }
      setMode('centering')
    } catch {
      setMessage('Motion access unavailable. Use the arrows.')
      setMode('unavailable')
    }
  }

  useEffect(() => {
    if (!listening) return
    let centers: Partial<Record<Sensor, number>> = {}
    let source: Sensor | undefined
    let lastOrientation: number | undefined
    let orientationChangedAt = -Infinity
    let previousAngle = screenAngle()
    let timer: number | undefined

    function steer(value: number) {
      if (indicator.current) indicator.current.dataset.direction = value < -.08 ? 'left' : value > .08 ? 'right' : 'center'
      onTilt(value)
    }

    function centerAgain() {
      centers = {}
      source = lastOrientation = undefined
      orientationChangedAt = -Infinity
      steer(0)
      window.clearTimeout(timer)
      if (document.hidden) return
      setMode('centering')
      timer = window.setTimeout(() => {
        setMessage('No motion readings. Use the arrows or tap Tilt steering to retry.')
        setMode('unavailable')
      }, 5500)
    }

    function accept(sensor: Sensor, x: number, y: number, z: number) {
      if (document.hidden) return
      const length = Math.hypot(x, y, z)
      if (!Number.isFinite(length) || length < .1) return
      const angle = screenAngle()
      if (angle !== previousAngle) {
        centerAgain()
        previousAngle = angle
      }
      // Project a vertical reference onto the right edge of the displayed screen.
      const horizontal = (-x * Math.cos(angle * radians) + y * Math.sin(angle * radians)) / length
      const bank = Math.asin(Math.max(-1, Math.min(1, horizontal))) / radians
      const center = centers[sensor] ??= bank
      const now = performance.now()
      if (sensor === 'orientation' && (lastOrientation === undefined || Math.abs(bank - lastOrientation) >= .2)) {
        lastOrientation = bank
        orientationChangedAt = now
      }
      // Use motion data when the orientation angle stops updating.
      const recentOrientation = now - orientationChangedAt < 450
      if ((sensor === 'motion' && recentOrientation) || (sensor === 'orientation' && source === 'motion' && !recentOrientation)) return
      if (!source) {
        window.clearTimeout(timer)
        setMode('on')
      }
      source = sensor
      const change = bank - center
      const amount = Math.min(1, Math.max(0, (Math.abs(change) - 2) / 15))
      steer(Math.sign(change) * amount)
    }

    function orient({ beta, gamma }: DeviceOrientationEvent) {
      if (beta === null || gamma === null || !Number.isFinite(beta) || !Number.isFinite(gamma)) {
        orientationChangedAt = -Infinity
        lastOrientation = undefined
        return
      }
      const pitch = beta * radians
      const roll = gamma * radians
      accept('orientation', -Math.cos(pitch) * Math.sin(roll), Math.sin(pitch), Math.cos(pitch) * Math.cos(roll))
    }

    function move({ acceleration, accelerationIncludingGravity: gravity }: DeviceMotionEvent) {
      if (!gravity) return
      const { x, y, z } = gravity
      if (x === null || y === null || z === null || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return
      accept('motion', x - (acceleration?.x ?? 0), y - (acceleration?.y ?? 0), z - (acceleration?.z ?? 0))
    }

    window.addEventListener('deviceorientation', orient)
    window.addEventListener('devicemotion', move)
    window.addEventListener('orientationchange', centerAgain)
    document.addEventListener('visibilitychange', centerAgain)
    window.screen.orientation?.addEventListener('change', centerAgain)
    recenter.current = centerAgain
    centerAgain()
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('deviceorientation', orient)
      window.removeEventListener('devicemotion', move)
      window.removeEventListener('orientationchange', centerAgain)
      document.removeEventListener('visibilitychange', centerAgain)
      window.screen.orientation?.removeEventListener('change', centerAgain)
      recenter.current = null
      steer(0)
    }
  }, [listening, onTilt])

  if (!touch) return null
  return <div className="bike-tilt">
    <div className="bike-tilt-actions">
      <button ref={indicator} type="button" className="bike-tilt-button" aria-label="Tilt steering" aria-pressed={listening}
        disabled={mode === 'requesting'} onClick={() => { void toggle() }}>
        <Smartphone size={16} aria-hidden="true" /> {mode === 'on' ? 'Tilt on' : mode === 'centering' ? 'Centering tilt' : 'Tilt steering'}
        {mode === 'on' && <span className="bike-tilt-direction" aria-hidden="true"><ChevronLeft size={14} /><ChevronRight size={14} /></span>}
        <span className="bike-tilt-switch" aria-hidden="true" />
      </button>
      {mode === 'on' && <button type="button" className="bike-tilt-button" aria-label="Center tilt" onClick={() => recenter.current?.()}>
        <RotateCcw size={15} aria-hidden="true" />
      </button>}
    </div>
    {mode === 'centering' && <small role="status">Hold your device steady</small>}
    {message && <small role="status">{message}</small>}
  </div>
}
