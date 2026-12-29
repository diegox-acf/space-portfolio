import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { pointerStore } from '../../src/state/pointer-store.ts'
import { followJourney, hovers, pullPointer, tellShip } from '../../src/universe/pointer-facts.ts'
import { Reticle } from '../../src/universe/system/hud/reticle.tsx'
import { showPointing, type PointingView } from '../../src/universe/system/runtime.ts'

// Feature 008, data-model.md › Pointer store, › `hole`, › When the universe stops.
const journey = () => journeyStore().getState()
const facts = () => pointerStore().getState()
let stop: () => void
beforeEach(() => {
  resetJourneyStore()
  facts().stop()
  stop = followJourney()
})
afterEach(() => {
  stop()
  cleanup()
})

const launch = () => {
  journey().launch()
  journey().swapped()
  journey().revealed()
}

describe('followJourney', () => {
  test('a launch and a landing: warp, ship in sight, then the scene decides until the card', () => {
    expect(facts()).toMatchObject({ ship: false, warp: false })
    journey().launch()
    expect(facts()).toMatchObject({ ship: true, warp: true })
    journey().swapped()
    journey().revealed()
    expect(facts()).toMatchObject({ ship: true, warp: false })
    journey().land('/about')
    expect(facts().ship).toBe(true)
    facts().tell({ ship: false })
    journey().touchDown()
    expect(facts().ship).toBe(false)
    journey().takeOff()
    expect(facts().ship).toBe(false)
    journey().airborne()
    expect(facts().ship).toBe(true)
  })

  test('the scene has a say about the ship only on the way in and out', () => {
    launch()
    tellShip(false)
    expect(facts().ship).toBe(true)
    journey().land('/about')
    tellShip(false)
    expect(facts().ship).toBe(false)
    journey().touchDown()
    tellShip(true)
    expect(facts().ship).toBe(false)
    journey().takeOff()
    tellShip(true)
    expect(facts().ship).toBe(true)
  })

  test('the way back to the hero, and a plain page over a paused flight', () => {
    launch()
    journey().returnToHero()
    expect(facts()).toMatchObject({ ship: true, warp: true })
    journey().swapped()
    journey().revealed()
    expect(facts()).toMatchObject({ ship: false, warp: false })
    launch()
    journey().park()
    expect(facts().ship).toBe(false)
  })

  test('the sky: no ship and no hole, so the pointer is the rocket everywhere (feature 009, D-139)', () => {
    const hole = { x: 1, y: 2, r: 3 } as unknown as Parameters<typeof pullPointer>[0]
    pullPointer(hole)
    expect(facts().hole).toBe(hole)
    for (const next of [journey().turnIn, journey().turned, journey().turnBack]) {
      next()
      pullPointer(hole)
      expect(facts()).toMatchObject({ ship: false, warp: false, hole: null })
    }
    journey().turned()
    pullPointer(hole)
    expect(facts().hole).toBe(hole)
  })

  test('every change of the flight makes the pointer look again: a prompt under a still mouse', () => {
    launch()
    const heard = vi.fn()
    const unsubscribe = pointerStore().subscribe(heard)
    journey().enterRange('/about')
    journey().toggleAutopilot(true)
    expect(heard.mock.calls.length).toBeGreaterThanOrEqual(2)
    unsubscribe()
  })

  test('only the hero and an open card have a hole: leaving either ends the pull', () => {
    const hole = { x: 1, y: 2, reach: 3 }
    pullPointer(hole)
    expect(facts().hole).toBe(hole)
    journey().launch()
    expect(facts().hole).toBeNull()
  })

  test('the 3D stops in flight: nothing of it stays (a failure, plain view, leaving)', () => {
    launch()
    facts().tell({ reticle: true, lead: { x: 0, y: 0, angle: 0 } })
    pullPointer({ x: 1, y: 2, reach: 3 })
    stop()
    const none = { ship: false, reticle: false, warp: false, hole: null, lead: null }
    expect(facts()).toMatchObject(none)
    journey().reset()
    journey().launch()
    expect(facts()).toMatchObject(none)
  })
})

test('the reticle on the screen is told, with a place or only pulled, and gone with the HUD', () => {
  const view: PointingView = {
    ...{
      id: '/about',
      name: 'About',
      kind: 'Mercury',
      held: false,
      atMouse: true,
      width: 800,
      height: 600,
    },
    reticle: { x: 10, y: 10, size: 40, stretch: 1, angle: 0 },
  }
  const { unmount } = render(<Reticle />)
  expect(facts().reticle).toBe(false)
  act(() => showPointing(view))
  expect(facts().reticle).toBe(true)
  act(() => showPointing({ ...view, id: null }))
  expect(facts().reticle).toBe(true)
  act(() => showPointing(null))
  expect(facts().reticle).toBe(false)
  // Kept on a place after a finger's tap while the mouse is elsewhere: the mouse needs its own mark.
  act(() => showPointing({ ...view, held: true, atMouse: false }))
  expect(facts().reticle).toBe(false)
  act(() => showPointing(view))
  unmount()
  expect(facts().reticle).toBe(false)
})

test('a hovering pen points like a mouse; pressed, it is a finger', () => {
  const seen: boolean[] = []
  const { container } = render(<div onPointerMove={(event) => seen.push(hovers(event))} />)
  const area = container.firstElementChild!
  for (const init of [
    { pointerType: 'mouse', buttons: 0 },
    { pointerType: 'mouse', buttons: 1 },
    { pointerType: 'pen', buttons: 0 },
    { pointerType: 'pen', buttons: 1 },
    { pointerType: 'touch', buttons: 1 },
  ])
    fireEvent(area, new PointerEvent('pointermove', { bubbles: true, ...init }))
  expect(seen).toEqual([true, true, true, false, false])
})
