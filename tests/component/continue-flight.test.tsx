import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { HeroActions } from '../../src/plain/home/hero-actions.tsx'
import { LAST_KEY, resetJourneyStorageMemory } from '../../src/state/journey-storage.ts'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'

// US4, FR-032; data-model.md › Stored on the device (`sp:last`); contracts/flight-routes.md rule 2.
vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push: vi.fn() }) }))

const PATHS = ['/about', '/now', '/projects/project-1']

beforeEach(() => {
  localStorage.clear()
  resetJourneyStorageMemory()
  resetJourneyStore()
  resetModeStore()
})
afterEach(() => cleanup())

describe('Continue flight', () => {
  test('not offered when nothing is remembered', () => {
    render(<HeroActions paths={PATHS} />)
    expect(screen.queryByRole('button', { name: 'Continue flight' })).toBeNull()
  })

  test('offered after Launch when the last destination still exists', async () => {
    localStorage.setItem(LAST_KEY, '/projects/project-1')
    render(<HeroActions paths={PATHS} />)
    const go = await screen.findByRole('button', { name: 'Continue flight' })
    const buttons = screen.getAllByRole('button')
    expect(buttons.indexOf(go)).toBe(
      buttons.findIndex((b) => b.textContent?.includes('Launch')) + 1,
    )
  })

  test('a stale value hides it and removes the key', () => {
    localStorage.setItem(LAST_KEY, '/projects/gone')
    render(<HeroActions paths={PATHS} />)
    expect(screen.queryByRole('button', { name: 'Continue flight' })).toBeNull()
    expect(localStorage.getItem(LAST_KEY)).toBeNull()
  })

  test('appears once a destination is reached in this visit', async () => {
    render(<HeroActions paths={PATHS} />)
    act(() => {
      journeyStore().setState({ phase: 'flying' })
      journeyStore().getState().enterRange('/now')
    })
    expect(await screen.findByRole('button', { name: 'Continue flight' })).toBeVisible()
  })

  test('with the universe showing, it starts the crossfade toward the last destination', async () => {
    const user = userEvent.setup()
    localStorage.setItem(LAST_KEY, '/now')
    act(() => modeStore().setState({ universe: 'ready' }))
    render(<HeroActions paths={PATHS} />)
    await user.click(await screen.findByRole('button', { name: 'Continue flight' }))
    const state = journeyStore().getState()
    expect(state.phase).toBe('warping')
    expect(state.warp?.crossfade).toBe(true)
    expect(state.continueTo).toBe('/now')
  })
})
