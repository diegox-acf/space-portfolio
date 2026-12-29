import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { FailureNotice } from '../../src/ui/failure-notice.tsx'
import { resetSwitching } from '../../src/plain/switch-view.ts'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'

// contracts/hero-dom.md › Failure notice; FR-024.
const push = vi.fn()
vi.mock('next/navigation', () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ push }),
}))

const store = () => modeStore().getState()

function failed() {
  act(() => {
    store().start()
    store().checked('high')
    store().fail()
  })
}

beforeEach(() => {
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  resetModeStore()
  push.mockReset()
  resetSwitching()
  window.history.replaceState({}, '', '/')
})
afterEach(() => cleanup())

describe('FailureNotice', () => {
  test('shows nothing unless the universe failed', () => {
    render(<FailureNotice />)
    expect(screen.queryByRole('alert')).toBeNull()
    act(() => {
      store().start()
      store().checked('high')
    })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('an alert that says the universe stopped and the page is plain', () => {
    render(<FailureNotice />)
    failed()
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent(/universe stopped/i)
    expect(alert).toHaveTextContent(/plain view/i)
  })

  test('"try again" is a real button with the 44 px touch area', () => {
    render(<FailureNotice />)
    failed()
    const button = screen.getByRole('button', { name: 'try again' })
    // .btn carries min-height: var(--touch) (44 px) around its pill (components.md › Button).
    expect(button).toHaveClass('btn')
    button.focus()
    expect(button).toHaveFocus()
  })

  test('"try again" clears the failure and starts the universe again, without writing sp:view', async () => {
    render(
      <>
        <h1 id="hero-name">Diego Adrian Charca Flores</h1>
        <FailureNotice />
      </>,
    )
    failed()
    await userEvent.click(screen.getByRole('button', { name: 'try again' }))
    expect(store()).toMatchObject({ universe: 'checking', view: 'universe' })
    expect(visit.get().failedThisVisit).toBe(false)
    expect(localStorage.getItem(VIEW_KEY)).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(push).not.toHaveBeenCalled()
    // Focus goes to the hero heading, not the body, when the button leaves.
    await waitFor(() => expect(document.getElementById('hero-name')).toHaveFocus())
  })

  test('on another page, "try again" opens the home page, where the loading screen runs', async () => {
    window.history.replaceState({}, '', '/about')
    push.mockImplementation((href: string) => window.history.replaceState({}, '', href))
    // The home page's heading is there once "/" opens, so the switch finishes inside the test (a
    // switch still waiting when the test ends would touch a torn-down document).
    render(
      <>
        <main>
          <h1 id="hero-name">Diego Adrian Charca Flores</h1>
        </main>
        <FailureNotice />
      </>,
    )
    failed()
    await userEvent.click(screen.getByRole('button', { name: 'try again' }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/'))
    expect(store().universe).toBe('checking')
    await waitFor(() => expect(document.getElementById('hero-name')).toHaveFocus())
  })
})

// Feature 009, contracts/routes.md K14.
describe('when only the sky fails', () => {
  test('its page says so, and "try again" arrives in the sky once more', async () => {
    window.history.replaceState({}, '', '/sky')
    render(<FailureNotice />)
    act(() => {
      store().start()
      store().checked('high')
      store().firstFrame()
      modeStore().setState({ noSky: true })
    })
    expect(screen.getByRole('alert')).toHaveTextContent('The sky couldn’t be drawn.')
    await userEvent.click(screen.getByRole('button', { name: 'try again' }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(store()).toMatchObject({ universe: 'ready', arrival: { path: '/sky', by: 'button' } })
  })

  test('focus goes on at the heading: the sign, and then the button, are gone', async () => {
    window.history.replaceState({}, '', '/sky')
    render(
      <main>
        <h1>Tonight’s sky</h1>
        <FailureNotice />
      </main>,
    )
    act(() => modeStore().setState({ noSky: true }))
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'try again' }))
    expect(heading).toHaveFocus()
  })

  test('no other page shows it, and leaving forgets it', () => {
    window.history.replaceState({}, '', '/sky')
    const { rerender } = render(<FailureNotice />)
    act(() => modeStore().setState({ noSky: true }))
    window.history.replaceState({}, '', '/about')
    rerender(<FailureNotice />)
    expect(screen.queryByRole('alert')).toBeNull()
    window.history.replaceState({}, '', '/sky')
    rerender(<FailureNotice />)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
