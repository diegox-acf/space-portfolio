import { createEvent, fireEvent, render } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import { Joystick } from '../../src/universe/system/hud/joystick.tsx'
import { flightRuntime, resetRuntime } from '../../src/universe/system/runtime.ts'

// contracts/flying.md › The joystick (FL1, FL2, FL5 to FL7, FL13).
const { reach } = motion.knob
const onTouch = vi.fn()
const onPush = vi.fn()
const knob = () => flightRuntime().controls.knob
const ring = () => document.querySelector<HTMLElement>('.joystick')!
const draw = (live = true) => <Joystick live={live} onTouch={onTouch} onPush={onPush} />
type Kind = 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel' | 'lostPointerCapture'
/** jsdom has no layout: the ring's middle is at 80, 560. */
const finger = (kind: Kind, x = 0, y = 0, pointerId = 1) => {
  const init = { pointerId, pointerType: 'touch', clientX: 80 + x, clientY: 560 + y }
  const event = createEvent[kind](ring(), init)
  for (const [name, value] of Object.entries(init))
    if (!(name in event) || (event as never)[name] !== value)
      Object.defineProperty(event, name, { value })
  fireEvent(ring(), event)
}

beforeEach(() => {
  vi.clearAllMocks()
  resetRuntime()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(18, 498, 124, 124),
  )
})

describe('the joystick', () => {
  test('a press counts at once, without dragging, and the knob goes there', () => {
    render(draw())
    finger('pointerDown', reach, 0)
    expect(knob()).toEqual({ x: 1, y: 0 })
    expect(ring().style.getPropertyValue('--knob')).toBe(`${reach}px 0px`)
    expect(onTouch).toHaveBeenCalledOnce()
    expect(onPush).toHaveBeenCalledOnce()
  })

  test('it follows that finger outside the ring, and no other', () => {
    render(draw())
    finger('pointerDown')
    expect(knob()).toBeNull()
    expect(onPush).not.toHaveBeenCalled()
    finger('pointerMove', 0, -400)
    expect(knob()).toEqual({ x: 0, y: -1 })
    finger('pointerDown', reach, 0, 2)
    finger('pointerMove', reach, 0, 2)
    finger('pointerUp', reach, 0, 2)
    expect(knob()).toEqual({ x: 0, y: -1 })
    expect(onTouch).toHaveBeenCalledOnce()
    // Back through the dead zone and out again: the visitor takes the ship anew.
    finger('pointerMove', 1, 1)
    expect(knob()).toBeNull()
    finger('pointerMove', -reach, 0)
    expect(onPush).toHaveBeenCalledTimes(2)
  })

  for (const end of ['pointerUp', 'pointerCancel', 'lostPointerCapture'] as const)
    test(`${end}: it springs back and lets go`, () => {
      render(draw())
      finger('pointerDown', reach, 0)
      expect(ring()).toHaveAttribute('data-held')
      finger(end, reach, 0)
      expect(knob()).toBeNull()
      expect(ring()).not.toHaveAttribute('data-held')
      expect(ring().style.getPropertyValue('--knob')).toBe('')
    })

  test('switched off it lets go, and a finger still down has to be lifted first (FL13)', () => {
    const { rerender } = render(draw())
    finger('pointerDown', reach, 0)
    rerender(draw(false))
    expect(knob()).toBeNull()
    finger('pointerDown', reach, 0, 2)
    expect(knob()).toBeNull()
    rerender(draw())
    finger('pointerMove', 0, reach)
    expect(knob()).toBeNull()
    finger('pointerUp')
    finger('pointerDown', 0, reach)
    expect(knob()).toEqual({ x: 0, y: 1 })
  })

  test('a hidden tab and a turned phone let go', () => {
    let turned = () => {}
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (media) =>
        ({
          media,
          matches: false,
          addEventListener: (_: string, listener: () => void) => (turned = listener),
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    )
    render(draw())
    finger('pointerDown', reach, 0)
    turned()
    expect(knob()).toBeNull()
    finger('pointerDown', reach, 0)
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    fireEvent(document, new Event('visibilitychange'))
    expect(knob()).toBeNull()
  })

  test('gone with the landing: nobody steers', () => {
    const { unmount } = render(draw())
    finger('pointerDown', reach, 0)
    unmount()
    expect(knob()).toBeNull()
  })

  test('keys and screen readers don’t meet it (FL7)', () => {
    render(draw())
    expect(ring()).toHaveAttribute('aria-hidden', 'true')
    expect(ring().querySelectorAll('[tabindex], button, a')).toHaveLength(0)
  })
})
