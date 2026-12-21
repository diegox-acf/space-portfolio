import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Announcer, announce } from '../../src/ui/announcer.tsx'
import { resetSwitching, switchToPlain, switchToUniverse } from '../../src/plain/switch-view.ts'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'

// contracts/hero-dom.md › Live region announcements; contracts/view-switching.md › Rules.
const store = () => modeStore().getState()
const region = () => document.getElementById('announcer')!

function page(heading = 'Diego Adrian Charca Flores') {
  return render(
    <>
      <main id="main" tabIndex={-1}>
        <h1 id="hero-name">{heading}</h1>
      </main>
      <Announcer />
    </>,
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  resetModeStore()
  resetSwitching()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the live region', () => {
  test('is a polite status, empty at first', () => {
    page()
    expect(region()).toHaveAttribute('role', 'status')
    expect(region()).toHaveAttribute('aria-live', 'polite')
    expect(region()).toHaveTextContent('')
  })

  test('says a message, and says it again when repeated', () => {
    page()
    act(() => {
      announce('Plain view on')
      vi.runAllTimers()
    })
    expect(region()).toHaveTextContent('Plain view on')
    act(() => {
      announce('Plain view on')
    })
    expect(region()).toHaveTextContent('')
    act(() => vi.runAllTimers())
    expect(region()).toHaveTextContent('Plain view on')
  })
})

describe('switching', () => {
  test('to plain view: remembered, "Plain view on", focus on the page h1', async () => {
    page('About')
    act(() => {
      store().start()
      store().checked('high')
    })
    await act(async () => {
      await switchToPlain()
      vi.runAllTimers()
    })
    expect(store()).toMatchObject({ view: 'plain', universe: 'off' })
    expect(localStorage.getItem(VIEW_KEY)).toBe('plain')
    expect(region()).toHaveTextContent('Plain view on')
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }))
  })

  test('continue in plain view: this visit only, nothing remembered', async () => {
    page()
    act(() => {
      store().start()
      store().checked('high')
    })
    await act(async () => {
      await switchToPlain({ thisVisit: true })
      vi.runAllTimers()
    })
    expect(store().view).toBe('plain')
    expect(localStorage.getItem(VIEW_KEY)).toBeNull()
    expect(visit.get().plainThisVisit).toBe(true)
    expect(region()).toHaveTextContent('Plain view on')
  })

  test('to the universe: remembered, "Universe on", focus on the hero h1', async () => {
    page()
    act(() => store().stayPlain(true))
    await act(async () => {
      await switchToUniverse()
      vi.runAllTimers()
    })
    expect(store().view).toBe('universe')
    expect(localStorage.getItem(VIEW_KEY)).toBe('universe')
    expect(region()).toHaveTextContent('Universe on')
    expect(document.activeElement).toBe(document.getElementById('hero-name'))
  })

  test('a second switch while S3 plays is ignored', async () => {
    page()
    act(() => {
      store().start()
      store().checked('high')
    })
    const continueInPlain = vi.spyOn(store(), 'continueInPlain')
    await act(async () => {
      const first = switchToPlain()
      const second = switchToPlain({ thisVisit: true })
      await vi.runAllTimersAsync()
      await Promise.all([first, second])
    })
    expect(continueInPlain).not.toHaveBeenCalled()
    expect(localStorage.getItem(VIEW_KEY)).toBe('plain')
    expect(visit.get().plainThisVisit).toBe(false)
  })

  test('to the universe from another page: goes home first', async () => {
    window.history.replaceState({}, '', '/about')
    page('About')
    act(() => store().stayPlain(true))
    const navigate = vi.fn((href: string) => window.history.replaceState({}, '', href))
    await act(async () => {
      const done = switchToUniverse({ navigate })
      await vi.runAllTimersAsync()
      await done
    })
    expect(navigate).toHaveBeenCalledWith('/')
    expect(store().view).toBe('universe')
    window.history.replaceState({}, '', '/')
  })
})
