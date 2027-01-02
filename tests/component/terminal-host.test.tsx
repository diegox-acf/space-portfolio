import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  TerminalHost,
  type ConsoleProps,
  type LoadConsole,
} from '../../src/plain/terminal-host.tsx'
import { TerminalButton } from '../../src/plain/terminal-button.tsx'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import { Announcer } from '../../src/ui/announcer.tsx'
import { motion } from '../../tokens/generated/tokens.ts'
import { resetTerminalStore, terminalStore, type Port } from '../../src/state/terminal-store.ts'

// contracts/overlay.md O4 to O12 and the failure notice, with a stand-in console. jsdom's history is
// real enough: pushState, back() and popstate work, and back() answers later, as in a browser.
let path = '/about'
const router = { push: vi.fn() }
vi.mock('next/navigation', () => ({
  usePathname: () => path,
  useRouter: () => router,
}))

let crash = false
/** What the console asks for with `open`. */
let asked = '/contact'
function Stand({ phase, here, onExit, onGone, onTravel }: ConsoleProps) {
  if (crash) throw new Error('console')
  return (
    <div role="dialog" data-phase={phase} onKeyDown={(event) => event.stopPropagation()}>
      <input aria-label="Command" />
      <button onClick={() => onTravel(asked)}>travel</button>
      <output>{JSON.stringify(here())}</output>
      <button onClick={onExit}>off</button>
      <button onClick={onGone}>gone</button>
    </div>
  )
}
const good: LoadConsole = async () => ({ Console: Stand })

const at = () => terminalStore().getState()
const marked = () => history.state?.spTerminal === true
const pop = () => new Promise((done) => window.addEventListener('popstate', done, { once: true }))
const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))))
const click = (name: string | RegExp) =>
  act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const shortcut = (target: Element | Window = window, more: KeyboardEventInit = {}) =>
  fireEvent.keyDown(target, { key: '`', code: 'Backquote', ctrlKey: true, ...more })

const port = (more: Partial<Port> = {}): Port => ({
  ready: () => true,
  here: () => ({ space: true, at: null }),
  go: () => true,
  showMap: () => false,
  ...more,
})

const page = (load: LoadConsole = good) => (
  <>
    <header>
      <TerminalButton />
    </header>
    <main>
      <h1>About</h1>
      <a href="#x">a link</a>
    </main>
    <TerminalHost load={load} />
  </>
)
async function opened(load?: LoadConsole) {
  const view = render(page(load))
  const button = screen.getByRole('button', { name: 'Terminal' })
  button.focus()
  await click('Terminal')
  await screen.findByRole('dialog')
  return { ...view, button }
}

beforeEach(() => {
  path = '/about'
  asked = '/contact'
  router.push.mockReset()
  crash = false
  resetModeStore()
  resetTerminalStore()
  history.replaceState({ from: 'before' }, '', '/about')
  // Something behind, so that one Back too many would be seen.
  history.pushState({ from: 'here' }, '', '/about')
})
afterEach(async () => {
  cleanup()
  await settle()
  document.documentElement.removeAttribute('data-terminal')
})

describe('opening', () => {
  test('adds one step at the same address and marks the page', async () => {
    const before = history.length
    await opened()
    expect(at().phase).toBe('open')
    expect(marked()).toBe(true)
    expect(history.length).toBe(before + 1)
    expect(location.pathname).toBe('/about')
    expect(document.documentElement).toHaveAttribute('data-terminal')
  })

  test('nothing is downloaded before the first press, and once after it', async () => {
    const load = vi.fn(good)
    render(page(load))
    expect(load).not.toHaveBeenCalled()
    await click('Terminal')
    await click('off')
    await settle()
    await click('gone')
    await click('Terminal')
    expect(at().phase).toBe('open')
    expect(load).toHaveBeenCalledOnce()
  })

  test('the button is busy while the files load, and a second press cancels (O6)', async () => {
    let here = (_: { Console: typeof Stand }) => {}
    render(page(() => new Promise((done) => (here = done))))
    const button = screen.getByRole('button', { name: 'Terminal' })
    await click('Terminal')
    expect(button).toHaveAttribute('aria-busy', 'true')
    await click('Terminal')
    expect(button).not.toHaveAttribute('aria-busy')
    await act(async () => here({ Console: Stand }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(marked()).toBe(false)
  })

  test('a slow download says so; a quick one does not', async () => {
    render(<Announcer />)
    const said = () => document.getElementById('announcer')!.textContent
    const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))
    vi.useFakeTimers()
    let here = (_: { Console: typeof Stand }) => {}
    render(page(() => new Promise((done) => (here = done))))
    await click('Terminal')
    await wait(motion.duration.open - 50)
    expect(said()).toBe('')
    await wait(100)
    expect(said()).toBe('Loading the terminal')
    await click('Terminal')
    vi.useRealTimers()
    await act(async () => here({ Console: Stand }))
  })

  test('a playing clip behind it stops', async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    render(<video />)
    await opened()
    expect(pause).toHaveBeenCalledOnce()
    pause.mockRestore()
  })

  test('in strict mode a reload while it was open goes back once (O11)', async () => {
    history.pushState({ spTerminal: true }, '')
    const back = vi.spyOn(history, 'back')
    render(<StrictMode>{page()}</StrictMode>)
    await settle()
    expect(back).toHaveBeenCalledOnce()
    expect(history.state).toMatchObject({ from: 'here' })
    back.mockRestore()
  })

  test('not while the journey moves, and the press is forgotten (O4)', async () => {
    let ready = false
    render(page())
    act(() => at().setPort(port({ ready: () => ready })))
    await click('Terminal')
    ready = true
    await settle()
    expect(at().phase).toBe('closed')
  })

  test('over a page whose 3D is loading, the 3D is given up (O5)', async () => {
    render(page())
    act(() => {
      modeStore().getState().enter('/about')
      modeStore().getState().checked('high')
    })
    expect(modeStore().getState().arrival).not.toBeNull()
    await click('Terminal')
    expect(modeStore().getState()).toMatchObject({ arrival: null, view: 'plain', universe: 'off' })
    expect(at().phase).toBe('open')
  })
})

describe('the shortcut (O2)', () => {
  test('Ctrl + backtick opens and closes, by the character typed or the key left of 1', async () => {
    render(page())
    await act(async () => void shortcut())
    await screen.findByRole('dialog')
    act(() => void shortcut())
    expect(at().phase).toBe('closing')
    await settle()
    // Another layout: the key left of 1 types something else, or the backtick sits elsewhere.
    act(() => void shortcut(window, { key: 'º' }))
    expect(at().phase).toBe('open')
    act(() => void shortcut(window, { code: 'Digit7' }))
    expect(at().phase).toBe('closing')
  })

  test('is heard from inside the console, which keeps its keys to itself', async () => {
    await opened()
    const outside = vi.fn()
    window.addEventListener('keydown', outside)
    act(() => void shortcut(screen.getByRole('textbox')))
    window.removeEventListener('keydown', outside)
    expect(at().phase).toBe('closing')
    expect(outside).not.toHaveBeenCalled()
  })

  test('never with Alt or AltGr, nor alone, nor held down', async () => {
    render(page())
    shortcut(window, { altKey: true })
    shortcut(window, { modifierAltGraph: true })
    shortcut(window, { ctrlKey: false })
    shortcut(window, { repeat: true })
    shortcut(window, { metaKey: true })
    await settle()
    expect(at().phase).toBe('closed')
  })
})

describe('closing', () => {
  test('from the console: the step goes, the page is free, the focus returns (O7)', async () => {
    const { button } = await opened()
    const popped = pop()
    await click('off')
    expect(at()).toMatchObject({ phase: 'closing', paused: false })
    expect(document.documentElement).not.toHaveAttribute('data-terminal')
    await act(async () => void (await popped))
    expect(marked()).toBe(false)
    expect(history.state).toMatchObject({ from: 'here' })
    await click('gone')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(button).toHaveFocus()
  })

  test('with Back: the same, and no second step back (O8)', async () => {
    await opened()
    const popped = pop()
    await act(async () => {
      history.back()
      await popped
    })
    expect(at().phase).toBe('closing')
    await settle()
    expect(history.state).toMatchObject({ from: 'here' })
  })

  test('Forward afterwards does nothing (O10)', async () => {
    await opened()
    await click('off')
    await settle()
    await click('gone')
    await act(async () => {
      history.forward()
      await pop()
    })
    await settle()
    expect(at().phase).toBe('closed')
    expect(history.state).toMatchObject({ from: 'here' })
  })

  test('a step left over by a reload is removed at the start (O11)', async () => {
    history.pushState({ spTerminal: true }, '')
    render(page())
    await settle()
    expect(at().phase).toBe('closed')
    expect(history.state).toMatchObject({ from: 'here' })
  })

  test('another page arrives under it: closed at once, the history untouched (O12)', async () => {
    const { rerender } = await opened()
    const back = vi.spyOn(history, 'back')
    path = '/contact'
    rerender(page())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(at().phase).toBe('closed')
    expect(back).not.toHaveBeenCalled()
    back.mockRestore()
  })

  test('pressed again while closing: open again, with one step only', async () => {
    const before = history.length
    await opened()
    act(() => {
      at().toggle()
      at().toggle()
    })
    expect(at().phase).toBe('closing')
    await waitFor(() => expect(at().phase).toBe('open'))
    expect(marked()).toBe(true)
    expect(history.length).toBe(before + 1)
  })
})

describe('travelling (O13 to O19)', () => {
  const heading = () => screen.getByRole('heading', { level: 1 })
  /** `open` in the console, up to the end of its power-off. */
  const off = async () => {
    await click('travel')
    await settle()
    await click('gone')
    await settle()
  }

  test('the trip starts once the console is off and its step gone; until then all waits', async () => {
    const go = vi.fn(() => {
      expect(at()).toMatchObject({ phase: 'closed', stepped: false, paused: true })
      expect(marked()).toBe(false)
      expect(screen.queryByRole('dialog')).toBeNull()
      return true
    })
    await opened()
    act(() => at().setPort(port({ go })))
    const popped = pop()
    await click('travel')
    expect(at()).toMatchObject({ phase: 'closing', paused: true })
    expect(document.documentElement).toHaveAttribute('data-terminal')
    await act(async () => void (await popped))
    expect(go).not.toHaveBeenCalled()
    await click('gone')
    expect(go).toHaveBeenCalledExactlyOnceWith('/contact')
    expect(at().paused).toBe(false)
    expect(document.documentElement).not.toHaveAttribute('data-terminal')
    expect(router.push).not.toHaveBeenCalled()
  })

  test('the console off before the step is gone: it still waits for the step', async () => {
    const go = vi.fn(() => true)
    await opened()
    act(() => at().setPort(port({ go })))
    const popped = pop()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'travel' }))
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'gone' }))
    })
    expect(at()).toMatchObject({ phase: 'closed', stepped: true, paused: true })
    expect(go).not.toHaveBeenCalled()
    await act(async () => void (await popped))
    expect(go).toHaveBeenCalledOnce()
  })

  test('one trip, however often it is asked for, and nothing opens meanwhile', async () => {
    const go = vi.fn(() => true)
    await opened()
    act(() => at().setPort(port({ go })))
    await click('travel')
    asked = '/stack'
    await click('travel')
    act(() => void shortcut())
    await settle()
    await click('gone')
    await settle()
    expect(go).toHaveBeenCalledExactlyOnceWith('/contact')
    expect(at().phase).toBe('closed')
  })

  test('closed another way first: no trip', async () => {
    const go = vi.fn(() => true)
    await opened()
    act(() => at().setPort(port({ go })))
    await click('off')
    await off()
    expect(go).not.toHaveBeenCalled()
  })

  test.each([
    ['the universe says no', () => port({ here: () => null, go: () => false })],
    ['there is no universe', () => null],
  ])('%s: the page opens, with the focus on its heading (O18)', async (_, answer) => {
    const { rerender } = await opened()
    act(() => at().setPort(answer()))
    expect(screen.getByRole('status')).toHaveTextContent('{"space":false,"at":"/about"}')
    await off()
    expect(router.push).toHaveBeenCalledExactlyOnceWith('/contact')
    expect(at().paused).toBe(false)
    path = '/contact'
    rerender(page())
    expect(heading()).toHaveFocus()
  })

  test('Planet 404 has no page to go to instead (feature 011)', async () => {
    asked = '.planet-404'
    await opened()
    act(() => at().setPort(port({ here: () => null, go: () => false })))
    await off()
    expect(router.push).not.toHaveBeenCalled()
    expect(at().paused).toBe(false)
  })

  test('another page than the one asked for takes no focus', async () => {
    const { rerender, button } = await opened()
    await off()
    path = '/now'
    rerender(page())
    expect(button).toHaveFocus()
    path = '/contact'
    rerender(page())
    expect(button).toHaveFocus()
  })

  test('the page it is on: closed, with the focus on its heading (O19)', async () => {
    asked = '/about'
    await opened()
    await off()
    expect(router.push).not.toHaveBeenCalled()
    expect(heading()).toHaveFocus()
    expect(at()).toMatchObject({ phase: 'closed', paused: false })
  })

  test('a link to a part of this page: the focus on its heading, nothing awaited', async () => {
    asked = '/about#more'
    await opened()
    await off()
    expect(router.push).toHaveBeenCalledExactlyOnceWith('/about#more')
    expect(heading()).toHaveFocus()
  })

  test('the card it is at: the focus is back in it, once it shows again (O16)', async () => {
    // As app/globals.css: an open card is invisible while everything waits.
    const proto = HTMLElement.prototype as { checkVisibility?: () => boolean }
    proto.checkVisibility = function (this: HTMLElement) {
      return !(document.documentElement.hasAttribute('data-terminal') && this.closest('.land-card'))
    }
    render(
      <>
        {page()}
        <div id="flight-area" tabIndex={0} />
        <section className="land-card">
          <h2 id="land-title" tabIndex={-1}>
            Contact
          </h2>
        </section>
      </>,
    )
    act(() => at().setPort(port({ here: () => ({ space: true, at: '/contact' }) })))
    const title = document.getElementById('land-title')!
    title.focus()
    await act(async () => at().toggle())
    await off()
    expect(title).toHaveFocus()
    delete proto.checkVisibility
  })

  test('Back while it powers off: that page counts, and the trip is off (O12)', async () => {
    const go = vi.fn(() => true)
    const { rerender } = await opened()
    act(() => at().setPort(port({ go })))
    await click('travel')
    await settle()
    path = '/now'
    rerender(page())
    await settle()
    expect(go).not.toHaveBeenCalled()
    expect(at()).toMatchObject({ phase: 'closed', paused: false })
  })
})

describe('where the focus returns', () => {
  const close = async () => {
    await click('off')
    await settle()
    await click('gone')
  }

  test("a gone or hidden element: the card's heading, else the flight, else the page's heading", async () => {
    render(
      <>
        {page()}
        <div id="flight-area" tabIndex={0} />
        <h2 id="land-title" tabIndex={-1}>
          Card
        </h2>
      </>,
    )
    const lost = async () => {
      const opener = document.body.appendChild(document.createElement('button'))
      opener.focus()
      await act(async () => at().toggle())
      opener.remove()
      await close()
    }
    await lost()
    expect(document.getElementById('land-title')).toHaveFocus()
    document.getElementById('land-title')!.hidden = true
    await lost()
    expect(document.getElementById('flight-area')).toHaveFocus()
    document.getElementById('flight-area')!.hidden = true
    await lost()
    expect(screen.getByRole('heading', { name: 'About' })).toHaveFocus()
  })

  test('opened by the shortcut from an entry of the menu, which closes: its button gets it (feature 013)', async () => {
    render(page())
    const menu = document.body.appendChild(document.createElement('div'))
    menu.innerHTML =
      '<button class="menu-button"></button><div class="menu"><button></button></div>'
    menu.querySelector<HTMLElement>('.menu button')!.focus()
    await act(async () => void shortcut())
    menu.querySelector('.menu')!.remove()
    await close()
    expect(menu.querySelector('.menu-button')).toHaveFocus()
    menu.remove()
  })

  test('nothing had it on a plain page: nothing gets it', async () => {
    render(page())
    await act(async () => at().toggle())
    await close()
    expect(document.body).toHaveFocus()
  })
})

describe('the failure notice', () => {
  test('a failed download says so, and the next press tries again', async () => {
    const load = vi.fn<LoadConsole>().mockRejectedValueOnce(new Error('offline'))
    load.mockImplementation(good)
    render(page(load))
    await click('Terminal')
    expect(screen.getByRole('alert')).toHaveTextContent('The terminal didn’t load.')
    expect(screen.getByRole('link', { name: 'Open the map' })).toHaveAttribute('href', '/system')
    expect(marked()).toBe(false)
    await click('Terminal')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  test('its close button puts it away, and so does another page', async () => {
    const bad: LoadConsole = () => Promise.reject(new Error('offline'))
    const { rerender } = render(page(bad))
    await click('Terminal')
    await click('Close')
    expect(screen.queryByRole('alert')).toBeNull()
    await click('Terminal')
    path = '/contact'
    rerender(page(bad))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('closing it gives the focus back to `>_`', async () => {
    render(page(() => Promise.reject(new Error('offline'))))
    const button = screen.getByRole('button', { name: 'Terminal' })
    button.focus()
    await click('Terminal')
    screen.getByRole('button', { name: 'Close' }).focus()
    await click('Close')
    expect(button).toHaveFocus()
  })

  test('a console that crashes closes, and its step goes', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    crash = true
    render(page())
    await click('Terminal')
    await settle()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(at()).toMatchObject({ phase: 'closed', paused: false, stepped: false })
    expect(history.state).toMatchObject({ from: 'here' })
    quiet.mockRestore()
  })

  test('in flight, the map link parks the flight instead of following the address', async () => {
    const showMap = vi.fn(() => true)
    render(page(() => Promise.reject(new Error('offline'))))
    act(() => at().setPort(port({ showMap })))
    await click('Terminal')
    const link = screen.getByRole('link', { name: 'Open the map' })
    expect(fireEvent.click(link)).toBe(false)
    expect(showMap).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
