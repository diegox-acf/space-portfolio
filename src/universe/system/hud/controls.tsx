'use client'

// Small flight controls (contracts/flight-dom.md): the Camera button in the HUD bar (D-073), the
// round Boost button for coarse pointers (D-074), and the first flight's hint.
import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CAMERA_NAMES, type CameraView } from '../../../state/journey-store.ts'

/** Keeps a pointer on its control; a pointer that is already gone has nothing to capture. */
export function capture(element: Element, pointerId: number) {
  try {
    element.setPointerCapture(pointerId)
  } catch {
    // Not an active pointer (it lifted already, or a synthetic event).
  }
}

export function CameraButton({ view, onNext }: { view: CameraView; onNext: () => void }) {
  return (
    <button
      type="button"
      className="flight-tool flight-camera"
      aria-keyshortcuts="C"
      aria-label={`Camera: ${CAMERA_NAMES[view]}. Change view`}
      onClick={onNext}
    >
      Camera
    </button>
  )
}

/** Held: boosts while pressed. It takes its own pointer, so a second finger can steer. */
export function BoostButton({ onChange }: { onChange: (on: boolean) => void }) {
  const [on, setOn] = useState(false)
  const set = (next: boolean) => {
    setOn(next)
    onChange(next)
  }
  const press = (event: PointerEvent<HTMLButtonElement>) => {
    set(true)
    capture(event.currentTarget, event.pointerId)
  }
  const letGo = () => {
    if (on) set(false)
  }
  const key = (down: boolean) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (down !== on) set(down)
  }
  return (
    <button
      type="button"
      className="boost"
      aria-pressed={on}
      onPointerDown={press}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onLostPointerCapture={letGo}
      onKeyDown={key(true)}
      onKeyUp={key(false)}
      onBlur={letGo}
      onContextMenu={(event) => event.preventDefault()}
    >
      Boost
    </button>
  )
}

const HINT = {
  fine: 'W A S D fly · Shift boost · F autopilot · E land · C camera',
  coarse: 'Hold a finger on the sky to steer · Boost · Land',
} as const

/** Not a live region: the flight area's description already carries the same help. */
export function FlightHint({ coarse }: { coarse: boolean }) {
  return (
    <p className="flight-hint" aria-hidden="true">
      {coarse ? HINT.coarse : HINT.fine}
    </p>
  )
}
