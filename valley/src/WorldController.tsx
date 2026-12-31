import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ArrowUp, Crosshair, Footprints, RotateCcw, UserRound, Zap } from 'lucide-react'
import type { CameraMode } from './valleyCamera'
import type { MovePace } from './valleyPlayer'

const MOVEMENT = [
  { pace: 'walk', label: 'Walk', Icon: Footprints },
  { pace: 'run', label: 'Run', Icon: Zap },
] as const

interface ControllerProps {
  paused: boolean
  interaction: string | null
  boarding: boolean
  cameraMode: CameraMode
  activePace: MovePace | null
  thumbstick: boolean
  onSteer: (lateral: number, forward: number) => void
  onMove: (pace: MovePace) => void
  onInteract: () => void
  onToggleView: () => void
  onResetView: () => void
  onJump: () => void
}

function Thumbstick({ paused, onSteer }: Pick<ControllerProps, 'paused' | 'onSteer'>) {
  const active = useRef<number | null>(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  useEffect(() => () => onSteer(0, 0), [onSteer])

  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== active.current) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const travel = bounds.width * .36
    const x = (event.clientX - bounds.left - bounds.width / 2) / travel
    const y = (event.clientY - bounds.top - bounds.height / 2) / travel
    const length = Math.hypot(x, y)
    const scale = length < .13 ? 0 : 1 / Math.max(1, length)
    setOffset({ x: x * scale * travel, y: y * scale * travel })
    onSteer(x * scale, -y * scale)
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== active.current) return
    active.current = null
    setOffset({ x: 0, y: 0 })
    onSteer(0, 0)
  }

  return <div className="world-thumbstick" role="group" aria-label="Movement thumbstick" aria-disabled={paused}
    onPointerDown={(event) => {
      if (paused || event.button !== 0 || active.current !== null) return
      event.currentTarget.setPointerCapture(event.pointerId)
      active.current = event.pointerId
      move(event)
    }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    <span style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }} />
  </div>
}

export function WorldController({ paused, interaction, boarding, cameraMode, activePace, thumbstick, onSteer, onMove, onInteract, onToggleView, onResetView, onJump }: ControllerProps) {
  return (
    <>
      <div className="world-movement" role="group" aria-label="Movement controller">
        {thumbstick && !paused && <Thumbstick paused={paused} onSteer={onSteer} />}
        {MOVEMENT.map(({ pace, label, Icon }) => (
          <button key={pace} type="button" className="movement-button" aria-pressed={activePace === pace} disabled={paused}
            title={activePace === pace ? 'Stop moving' : `Start ${pace === 'run' ? 'running' : 'walking'}`} onClick={() => onMove(pace)}>
            <Icon size={21} strokeWidth={2.35} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="world-actions" role="group" aria-label="World controls">
        <button className="valley-button gamepad-view" type="button" aria-label="Reset camera view" title="Reset camera view" onClick={onResetView}><RotateCcw size={16} /></button>
        <button className="valley-button gamepad-view" type="button" aria-label="Cycle camera mode" title={`Camera: ${cameraMode}`} onClick={onToggleView}>
          {cameraMode === 'first person' ? <UserRound size={19} /> : <Crosshair size={19} />}
        </button>
        <button className="gamepad-action gamepad-jump" type="button" aria-label="Jump" onPointerDown={(event) => { if (event.button === 0) onJump() }} onClick={(event) => { if (event.detail === 0) onJump() }}><ArrowUp size={23} /></button>
        <button className={`gamepad-action${boarding ? ' gamepad-ride' : ''}`} type="button" aria-label={interaction ? `Interact: ${interaction}` : 'Interact'} disabled={!interaction} onClick={onInteract}><span aria-hidden="true">{boarding ? 'Ride' : 'A'}</span></button>
      </div>
    </>
  )
}
