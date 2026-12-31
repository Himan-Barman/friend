import { useRef, type CSSProperties } from 'react'
import { ArrowDown, ChevronsUp, ChevronLeft, ChevronRight, CircleAlert, Flag, LogOut, Zap, type LucideIcon } from 'lucide-react'
import { BikeTilt } from './BikeTilt'
import type { RideControl, RideStatus } from './valleyRide'
import './bike.css'

type SetControl = (control: RideControl, pressed: boolean) => void
const DIAL_TICKS = Array.from({ length: 11 }, (_, index) => index)

function HoldButton({ control, label, caption = label, Icon, onControl }: {
  control: RideControl; label: string; caption?: string; Icon: LucideIcon; onControl: SetControl
}) {
  const pointer = useRef<number | null>(null)
  return <button type="button" className={`bike-button bike-button--${control}`} aria-label={label}
    onPointerDown={(event) => {
      if (event.button !== 0 || pointer.current !== null) return
      pointer.current = event.pointerId
      event.currentTarget.setPointerCapture(event.pointerId)
      onControl(control, true)
    }}
    onLostPointerCapture={(event) => {
      if (pointer.current !== event.pointerId) return
      pointer.current = null
      onControl(control, false)
    }}
    onKeyDown={(event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) onControl(control, true)
    }}
    onKeyUp={(event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return
      event.preventDefault()
      event.stopPropagation()
      onControl(control, false)
    }}
    onBlur={() => { if (pointer.current === null) onControl(control, false) }}>
    <Icon aria-hidden="true" />
    {caption && <span>{caption}</span>}
  </button>
}

export function BikeController({ ride, onControl, onTilt, onExit }: { ride: RideStatus; onControl: SetControl; onTilt: (value: number) => void; onExit: () => void }) {
  const litTicks = Math.max(1, Math.ceil(ride.speed / 130 * DIAL_TICKS.length))
  return <section className="bike-hud" aria-label="Bike controls" data-boosting={ride.boosting} data-reversing={ride.reversing}>
    <div className="bike-instruments">
      <div className="bike-speed" aria-label={`${ride.speed} kilometres per hour${ride.reversing ? ' in reverse' : ''}`}>
        <div className="bike-dial" aria-hidden="true">
          {DIAL_TICKS.map((tick) => <i key={tick} data-lit={tick < litTicks ? '' : undefined} style={{ '--tick-angle': `${(tick - 5) * 22}deg` } as CSSProperties} />)}
        </div>
        <div className="bike-speed-reading">
          {ride.reversing && <b aria-hidden="true">R</b>}
          <strong>{ride.speed}</strong>
          <span>km/h</span>
        </div>
      </div>
      <div className="bike-instrument-details">
        <div className="bike-boost-meter"><Zap size={14} aria-hidden="true" /><progress aria-label="Boost charge" value={ride.boost} max={100} /></div>
        <span className="bike-laps"><Flag size={13} aria-hidden="true" /> Lap {ride.laps}</span>
      </div>
    </div>
    <BikeTilt onTilt={onTilt} />
    <button type="button" className="bike-exit" aria-label="Return to bus stop" onClick={onExit}><LogOut aria-hidden="true" /><span>Bus stop</span></button>
    <div className="bike-steering" role="group" aria-label="Steering">
      <HoldButton control="back" label="Back" caption="" Icon={ArrowDown} onControl={onControl} />
      <HoldButton control="left" label="Left" Icon={ChevronLeft} onControl={onControl} />
      <HoldButton control="right" label="Right" Icon={ChevronRight} onControl={onControl} />
    </div>
    <div className="bike-pedals" role="group" aria-label="Speed controls">
      <HoldButton control="brake" label="Brake" Icon={CircleAlert} onControl={onControl} />
      <HoldButton control="boost" label="Boost" Icon={Zap} onControl={onControl} />
      <HoldButton control="throttle" label="Accelerate" caption="Gas" Icon={ChevronsUp} onControl={onControl} />
    </div>
    <p className="bike-keys"><kbd>W</kbd> Go <kbd>S</kbd> Back <kbd>A</kbd><kbd>D</kbd> Steer <kbd>Space</kbd> Brake <kbd>Shift</kbd> Boost</p>
  </section>
}
