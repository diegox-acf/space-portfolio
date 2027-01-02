import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { EnterUniverse } from '../../src/plain/enter-universe.tsx'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'

// contracts/view-switching.md › Controls; data-model.md › View choice (FR-020).
const push = vi.fn()
vi.mock('next/navigation', () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ push }),
}))

const store = () => modeStore().getState()
const control = () => screen.queryByRole('button', { name: 'Enter the universe' })

beforeEach(() => {
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  resetModeStore()
  push.mockReset()
  document.documentElement.setAttribute('data-view', 'plain')
})
afterEach(() => {
  cleanup()
  document.documentElement.removeAttribute('data-view')
})

describe('Enter the universe', () => {
  test('is absent until the start decision has run (checking)', () => {
    render(<EnterUniverse />)
    expect(control()).toBeNull()
  })

  test('is absent when the device cannot run the universe', () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(false))
    expect(control()).toBeNull()
  })

  test('shows when the universe is offered', () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(true))
    expect(control()).not.toBeNull()
  })

  test('is absent while the universe is the view', () => {
    render(<EnterUniverse />)
    act(() => {
      store().start()
      store().checked('high')
    })
    expect(control()).toBeNull()
  })

  test('remembers the universe and starts it', async () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(true))
    await userEvent.click(control()!)
    expect(localStorage.getItem(VIEW_KEY)).toBe('universe')
    expect(store().view).toBe('universe')
    expect(store().universe).toBe('checking')
  })

  test('hides itself once the device check finds it cannot run the universe', async () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(true))
    await userEvent.click(control()!)
    act(() => store().checked('none'))
    expect(control()).toBeNull()
  })
})

describe('Enter the universe on a place’s own page (feature 004, routes.md rules 25 to 27)', () => {
  const places = ['/about']
  const at = (path: string) => window.history.replaceState({}, '', path)
  afterEach(() => at('/'))
  const button = () => screen.queryByRole('button')

  test('it loads behind the page, counts up, and a second press stops it', async () => {
    at('/about')
    render(<EnterUniverse places={places} />)
    act(() => store().stayPlain(true))
    await userEvent.click(control()!)
    expect(store()).toMatchObject({
      universe: 'checking',
      view: 'plain',
      arrival: { path: '/about', by: 'button' },
    })
    expect(push).not.toHaveBeenCalled()
    act(() => {
      store().checked('high')
      store().setProgress({
        manifest: 'listed',
        bytesRead: 42,
        bytesTotal: 100,
        codeLoaded: false,
      })
    })
    expect(button()).toHaveTextContent('Entering… 42%')
    // The name stays still while the count runs.
    expect(button()).toHaveAccessibleName('Entering… press to stop')
    await userEvent.click(button()!)
    expect(store()).toMatchObject({ universe: 'off', arrival: null })
    expect(control()).not.toBeNull()
  })

  test('hidden while a shared link loads; there when the page wins', () => {
    at('/about')
    render(<EnterUniverse places={places} />)
    act(() => {
      store().arrive('/about')
      store().checked('high')
    })
    expect(button()).toBeNull()
    act(() => store().giveUp())
    expect(control()).not.toBeNull()
  })

  test('on a page opened from the hero’s sections, with the universe loaded (D-092)', () => {
    at('/about')
    render(<EnterUniverse places={places} />)
    act(() => {
      store().start()
      store().checked('high')
      store().firstFrame()
    })
    expect(control()).not.toBeNull()
  })

  test('on the 404 page it arrives there too (feature 011, N4)', async () => {
    at('/nope')
    render(
      <>
        <EnterUniverse places={places} />
        <main data-lost="" />
      </>,
    )
    act(() => store().stayPlain(true))
    await userEvent.click(control()!)
    expect(store().arrival).toEqual({ path: '/nope', by: 'button' })
    expect(push).not.toHaveBeenCalled()
  })

  test('a page that is no place opens the hero', async () => {
    at('/colophon')
    render(
      <>
        <EnterUniverse places={places} />
        <main>
          <h1 id="hero-name">DIEGO</h1>
        </main>
      </>,
    )
    act(() => store().stayPlain(true))
    await userEvent.click(control()!)
    expect(store().arrival).toBeNull()
    expect(push).toHaveBeenCalledWith('/')
    // It waits for the hero's page on a timer, which must not outlive this test.
    at('/')
    await vi.waitFor(() => expect(screen.getByRole('heading', { name: 'DIEGO' })).toHaveFocus())
  })
})

test("is absent in tonight's sky and on the way there (feature 009)", () => {
  window.history.replaceState(null, '', '/sky')
  render(<EnterUniverse />)
  act(() => store().stayPlain(true))
  expect(control()).not.toBeNull()
  act(() => {
    modeStore().setState({ view: 'universe', universe: 'ready' })
    journeyStore().getState().turnIn()
  })
  expect(control()).toBeNull()
  act(() => journeyStore().getState().turned())
  expect(control()).toBeNull()
  resetJourneyStore()
  window.history.replaceState(null, '', '/')
})
