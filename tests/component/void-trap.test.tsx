import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { voidStore } from '../../src/state/void-store.ts'
import { watchTrap } from '../../src/universe/iris-driver.ts'
import type { Stage, StageEntry } from '../../src/universe/stage-driver.ts'
import { TrapWarning, TrapWords } from '../../src/universe/system/hud/void-notices.tsx'
import { motion } from '../../tokens/generated/tokens.ts'

// Feature 006, trap.md › S2 and The warning (FR-016, FR-018).
const T = motion.trap
let entry: StageEntry | null
const stage = {
  register: (next: StageEntry, slot?: string) => {
    expect(slot).toBe('warp')
    entry = next
    return () => {
      entry = null
    }
  },
} as unknown as Stage
const state = () => journeyStore().getState()
const step = (ms: number) => act(() => entry?.frame(0, ms / 1000))

/** Flying beside the hole, then in its pull, then caught. */
function fallIn() {
  state().launch({ crossfade: true })
  state().swapped()
  state().revealed()
  state().fly('/dev/null')
  state().depart({ crossfade: true })
  state().swapped()
  state().revealed()
  state().takeControl()
  state().fall()
  expect(state().falling).toBe(true)
  act(() => state().caught())
}

let stop: () => void
beforeEach(() => {
  resetJourneyStore()
  entry = null
  stop = watchTrap(stage, document.createElement('canvas'))
})
afterEach(() => {
  stop()
  vi.restoreAllMocks()
})

describe('S2', () => {
  test('closes, sends the ship home behind the words, opens, and gives it back', () => {
    render(<TrapWords />)
    expect(entry).toBeNull()
    fallIn()
    expect(entry).not.toBeNull()
    step(T.close - 10)
    expect(state().area).toBe('void')
    expect(screen.queryByText('garbage-collected')).toBeNull()
    step(10)
    expect(state()).toMatchObject({ phase: 'trapped', area: 'system' })
    expect(screen.getByText('garbage-collected')).toBeInTheDocument()
    step(T.hold)
    expect(screen.queryByText('garbage-collected')).toBeNull()
    expect(state().phase).toBe('trapped')
    step(T.open)
    expect(state()).toMatchObject({ phase: 'flying', area: 'system', freed: 1, falling: false })
    expect(entry).toBeNull()
  })

  test('stopped from outside (plain view, a failure): nothing is left', () => {
    render(<TrapWords />)
    fallIn()
    step(T.close)
    act(() => state().reset())
    expect(entry).toBeNull()
    expect(voidStore().getState().named).toBe(false)
    expect(screen.queryByText('garbage-collected')).toBeNull()
  })

  test('the driver goes: so does its frame', () => {
    fallIn()
    stop()
    expect(entry).toBeNull()
  })
})

test('the warning says the one way out; a screen reader has it from the live region', () => {
  render(<TrapWarning />)
  expect(screen.getByText('Too close! Only the autopilot gets you out')).toHaveAttribute(
    'aria-hidden',
    'true',
  )
})
