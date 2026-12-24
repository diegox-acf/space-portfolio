'use client'

// Small flight controls (contracts/flight-dom.md): the Camera button in the HUD bar (D-073), the
// round Boost button for coarse pointers (D-074), and the first flight's hint.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CAMERA_NAMES, type CameraView } from '../../../state/journey-store.ts'

/** Keeps a pointer on its control; a pointer that is already gone has nothing to capture. */
export function capture(element: Element, pointerId: number) {
  try {
    element.setPointerCapture(pointerId)
  } catch {
    // Not an active pointer (it lifted already, or a synthetic event).
  }
}

export function CameraButton({
  view,
  disabled = false,
  onNext,
}: {
  view: CameraView
  disabled?: boolean
  onNext: () => void
}) {
  return (
    <button
      type="button"
      className="flight-tool flight-camera"
      aria-keyshortcuts="C"
      disabled={disabled}
      aria-label={`Camera: ${CAMERA_NAMES[view]}. Change view`}
      onClick={onNext}
    >
      Camera
    </button>
  )
}

/**
 * Held: boosts while pressed. Each finger, and the keyboard, holds it on its own, so another finger
 * steering (which moves focus to the flight area) never lets it go; it lets go when it unmounts.
 */
export function BoostButton({ onChange }: { onChange: (on: boolean) => void }) {
  const [on, setOn] = useState(false)
  const holders = useRef(new Set<number | 'key'>())
  const changed = useRef(onChange)
  useEffect(() => {
    changed.current = onChange
  }, [onChange])
  useEffect(
    () => () => {
      if (holders.current.size > 0) changed.current(false)
    },
    [],
  )
  const hold = (by: number | 'key') => {
    const was = holders.current.size > 0
    holders.current.add(by)
    if (!was) {
      setOn(true)
      changed.current(true)
    }
  }
  const release = (by: number | 'key') => {
    if (!holders.current.delete(by) || holders.current.size > 0) return
    setOn(false)
    changed.current(false)
  }
  const press = (event: PointerEvent<HTMLButtonElement>) => {
    hold(event.pointerId)
    capture(event.currentTarget, event.pointerId)
  }
  const letGo = (event: PointerEvent<HTMLButtonElement>) => release(event.pointerId)
  const onKey = (event: KeyboardEvent<HTMLButtonElement>, down: boolean) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (down) hold('key')
    else release('key')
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
      onKeyDown={(event) => onKey(event, true)}
      onKeyUp={(event) => onKey(event, false)}
      onBlur={() => release('key')}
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
