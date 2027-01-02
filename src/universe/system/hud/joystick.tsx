'use client'

// The joystick of a phone (feature 013, D-173; contracts/flying.md FL1 to FL7): a ring and a knob at the
// bottom left. The knob moves in the pointer's own events, without React; the scene reads it each frame.
// Keys and screen readers don't meet it: they have the flight's keys and the autopilot.
import { useEffect, useRef, type PointerEvent } from 'react'
import { motion } from '../../../../tokens/generated/tokens.ts'
import { knobAt, pushed } from '../../logic/knob.ts'
import { flightRuntime } from '../runtime.ts'
import { capture, useLetGo } from './controls.tsx'

export interface JoystickProps {
  /** Off: what is held lets go, and a finger still down has to be lifted first (FL13). */
  live: boolean
  /** Any touch of it. */
  onTouch: () => void
  /** It came out of its dead zone: the visitor has the ship. */
  onPush: () => void
}

export function Joystick({ live, onTouch, onPush }: JoystickProps) {
  const ring = useRef<HTMLDivElement>(null)
  /** The finger that has the knob, and the ring's middle when it took it. */
  const held = useRef<{ id: number; x: number; y: number } | null>(null)

  const move = (x: number, y: number) => {
    const { controls } = flightRuntime()
    const knob = knobAt(x, y)
    const before = controls.knob
    controls.knob = pushed(knob) ? knob : null
    if (controls.knob && !before) onPush()
    const { reach } = motion.knob
    ring.current?.style.setProperty('--knob', `${knob.x * reach}px ${knob.y * reach}px`)
  }
  const letGo = () => {
    if (!held.current) return
    held.current = null
    flightRuntime().controls.knob = null
    ring.current?.style.removeProperty('--knob')
    ring.current?.removeAttribute('data-held')
  }
  useLetGo(live, letGo)
  // Gone with the landing, say: nobody steers any more.
  useEffect(
    () => () => {
      flightRuntime().controls.knob = null
    },
    [],
  )

  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (!live || held.current || (event.pointerType === 'mouse' && event.button !== 0)) return
    const box = event.currentTarget.getBoundingClientRect()
    const middle = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    held.current = { id: event.pointerId, ...middle }
    capture(event.currentTarget, event.pointerId)
    event.currentTarget.dataset.held = ''
    onTouch()
    move(event.clientX - middle.x, event.clientY - middle.y)
  }
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const { current } = held
    if (current?.id === event.pointerId) move(event.clientX - current.x, event.clientY - current.y)
  }
  const lift = (event: PointerEvent<HTMLDivElement>) => {
    if (held.current?.id === event.pointerId) letGo()
  }

  return (
    <div
      ref={ring}
      className="joystick"
      aria-hidden="true"
      onPointerDown={press}
      onPointerMove={follow}
      onPointerUp={lift}
      onPointerCancel={lift}
      onLostPointerCapture={lift}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg viewBox="-62 -62 124 124">
        <circle r="58" />
        <path d="M0-52v8M0 52v-8M-52 0h8M52 0h-8" />
      </svg>
      <span className="knob" />
    </div>
  )
}
