import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { LoadingScreen } from '../../src/plain/home/loading-screen.tsx'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// contracts/hero-dom.md › Loading screen; data-model.md › Loading progress, › Visit state.
const html = document.documentElement
const store = () => modeStore().getState()

/** The universe is loading on a laptop, with `bytesRead` of 1000 bytes read. */
function loading(bytesRead = 0) {
  act(() => {
    store().start()
    store().checked('high')
    store().setProgress({ manifest: 'listed', bytesRead, bytesTotal: 1000, codeLoaded: false })
  })
}

function renderInHero() {
  return render(
    <section aria-labelledby="hero-name">
      <h1 id="hero-name" tabIndex={-1}>
        Diego Adrian Charca Flores
      </h1>
      <LoadingScreen />
    </section>,
  )
}

beforeEach(() => {
  html.setAttribute('data-view', 'universe')
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  resetModeStore()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  for (const name of ['data-view', 'data-universe', 'data-motion']) html.removeAttribute(name)
})

describe('LoadingScreen', () => {
  test('shows nothing while the universe is off', () => {
    const { container } = renderInHero()
    expect(container.querySelector('.loading')).toBeNull()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  test('the progressbar names itself and reports the lit segments and countdown', () => {
    renderInHero()
    loading(500)
    const bar = screen.getByRole('progressbar', { name: 'Loading the universe' })
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '12')
    expect(bar).toHaveAttribute('aria-valuenow', '5')
    expect(bar).toHaveAttribute('aria-valuetext', 'T–02, 5 of 12 stages')
  })

  test('the countdown follows the download', () => {
    const { container } = renderInHero()
    loading(100)
    const box = container.querySelector('.loading')
    expect(box).toHaveAttribute('data-countdown', 'T–03')
    expect(screen.getByText('T–03')).toHaveAttribute('aria-hidden', 'true')
    act(() =>
      store().setProgress({
        manifest: 'listed',
        bytesRead: 800,
        bytesTotal: 1000,
        codeLoaded: false,
      }),
    )
    expect(box).toHaveAttribute('data-countdown', 'T–01')
  })

  test('shows while the device check runs, before any progress', () => {
    renderInHero()
    act(() => store().start())
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })

  test('"plain view" is there from the start and is remembered', async () => {
    renderInHero()
    loading()
    await userEvent.click(screen.getByRole('button', { name: 'plain view' }))
    expect(store().universe).toBe('off')
    expect(localStorage.getItem(VIEW_KEY)).toBe('plain')
  })

  test('"continue in plain view" appears after 8 s and lasts for this visit only', async () => {
    vi.useFakeTimers()
    renderInHero()
    loading()
    expect(screen.queryByRole('button', { name: 'continue in plain view' })).toBeNull()
    act(() => vi.advanceTimersByTime(motion.plainOffer - 1))
    expect(screen.queryByRole('button', { name: 'continue in plain view' })).toBeNull()
    act(() => vi.advanceTimersByTime(1))
    act(() => screen.getByRole('button', { name: 'continue in plain view' }).click())
    // The switch plays S3 before it changes the view (contracts/view-switching.md).
    await act(() => vi.runAllTimersAsync())
    expect(store().universe).toBe('off')
    expect(visit.get().plainThisVisit).toBe(true)
    expect(localStorage.getItem(VIEW_KEY)).toBeNull()
  })

  test('at T–00 the patch stamps, then the screen leaves', () => {
    vi.useFakeTimers()
    const { container } = renderInHero()
    loading(1000)
    // The gate passes the stamp's length: the store waits that long before ready (D-072).
    act(() => store().firstFrame(motion.duration.open))
    expect(store().universe).toBe('loading')
    const box = container.querySelector('.loading')
    expect(box).toHaveAttribute('data-countdown', 'T–00')
    expect(box).toHaveAttribute('data-stamp')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '12')
    // The buttons leave with the stamp: it plays alone.
    expect(screen.queryByRole('button', { name: 'plain view' })).toBeNull()
    act(() => vi.advanceTimersByTime(motion.duration.open))
    expect(container.querySelector('.loading')).toBeNull()
    expect(store().universe).toBe('ready')
  })

  test('under reduced motion there is no stamp: the screen leaves at once', () => {
    html.setAttribute('data-motion', 'reduce')
    const { container } = renderInHero()
    loading(1000)
    act(() => store().firstFrame())
    expect(container.querySelector('.loading')).toBeNull()
  })

  test('never covers the name: the name stays outside it and in the accessibility tree', () => {
    const { container } = renderInHero()
    loading(300)
    const name = screen.getByRole('heading', { level: 1, name: 'Diego Adrian Charca Flores' })
    expect(container.querySelector('.loading')?.contains(name)).toBe(false)
    expect(name.closest('[aria-hidden="true"]')).toBeNull()
  })
})

// Review fixes for US1: focus is never dropped to the page body (WCAG 2.4.3), the stamp plays
// without buttons, and the offer is announced politely.
describe('LoadingScreen focus and announcements', () => {
  test('a keyboard pick of "plain view" moves focus to the hero heading', async () => {
    const user = userEvent.setup()
    renderInHero()
    loading(100)
    await user.tab()
    expect(screen.getByRole('button', { name: 'plain view' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  test('when loading ends with focus on a button, the stamp plays alone and focus moves to the heading', () => {
    renderInHero()
    loading(1000)
    act(() => screen.getByRole('button', { name: 'plain view' }).focus())
    act(() => store().firstFrame())
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  test('focus elsewhere on the page is left alone when loading ends', () => {
    render(
      <>
        <button type="button">elsewhere</button>
        <h1 id="hero-name" tabIndex={-1}>
          name
        </h1>
        <LoadingScreen />
      </>,
    )
    loading(1000)
    act(() => screen.getByRole('button', { name: 'plain view' }).focus())
    act(() => screen.getByRole('button', { name: 'elsewhere' }).focus())
    act(() => store().firstFrame())
    expect(screen.getByRole('button', { name: 'elsewhere' })).toHaveFocus()
  })

  test('the offer is announced in a polite status message', () => {
    vi.useFakeTimers()
    renderInHero()
    loading(100)
    expect(screen.getByRole('status')).toHaveTextContent('')
    act(() => vi.advanceTimersByTime(motion.plainOffer))
    expect(screen.getByRole('status')).toHaveTextContent(
      'Still loading. You can continue in plain view.',
    )
  })
})
