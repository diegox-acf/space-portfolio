import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { nowItems, nowSlugs, profile, projects, roles, shippedFrom } from '../../content/index.ts'
import { offCv } from '../../content/off-cv.ts'
import { FOUND_KEY, resetFound } from '../../src/state/found-404.ts'
import { NOW_KEY, readSeen, resetSeenMemory } from '../../src/state/seen-now.ts'
import { listen, MUTED_KEY, resetSound, type Report } from '../../src/state/sound.ts'
import { Announcer } from '../../src/ui/announcer.tsx'
import { Console } from '../../src/terminal/console.tsx'
import { text, type Part } from '../../src/terminal/lines.ts'
import { resetVisitSession, visitSession } from '../../src/terminal/session.ts'
import { placeOfZone } from '../../src/sky/place.ts'
import { tonightAt, type Tonight } from '../../src/sky/tonight.ts'
import { terminal } from '../../tokens/generated/terminal.ts'

// contracts/terminal-dom.md and contracts/shell.md › Keys, Boot log. What needs real sizes (columns,
// scrolling, both layouts) is in tests/e2e/terminal.spec.ts.
vi.mock('../../content/now.ts', () => import('../fixtures/now-shipped.ts'))
vi.mock('next/navigation', () => ({ usePathname: () => '/about', useRouter: () => ({}) }))
const workOut = vi.hoisted(() => vi.fn<() => Promise<Tonight>>())
vi.mock('../../src/sky/work-out.ts', () => ({ workOut }))

let device = { laptop: true, touch: false, reduce: true }
const listeners = new Set<() => void>()
const matches = (query: string) =>
  query === terminal.laptop
    ? device.laptop
    : query.includes('coarse')
      ? device.touch
      : query.includes('reduced-motion') && device.reduce
const change = (next: Partial<typeof device>) =>
  act(() => {
    device = { ...device, ...next }
    listeners.forEach((listener) => listener())
  })

/** jsdom has none. */
const intoView = vi.fn()
Element.prototype.scrollIntoView = intoView
const onExit = vi.fn()
const onGone = vi.fn()
const onTravel = vi.fn()
let here = { space: false, at: null as string | null }
const view = (phase: 'open' | 'closing' = 'open') => (
  <Console phase={phase} here={() => here} onExit={onExit} onGone={onGone} onTravel={onTravel} />
)
const show = () => render(view())
const line = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Command' })
const output = () => screen.getByRole('log', { name: 'Output' })
const typeIn = (text: string) => userEvent.type(line(), text)
const blocks = () => [...output().querySelectorAll<HTMLElement>('.terminal-block')]
const last = () => blocks().at(-1)!

/** A screen of 100 px with 300 px of text, which jsdom doesn't lay out. */
function withMore() {
  const size = (name: string, value: number) =>
    vi.spyOn(output(), name as 'scrollHeight', 'get').mockReturnValue(value)
  size('scrollHeight', 300)
  size('clientHeight', 100)
  output().scrollTop = 0
  fireEvent.scroll(output())
}

beforeEach(() => {
  device = { laptop: true, touch: false, reduce: true }
  listeners.clear()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return matches(query)
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }))
  // The preference keeps its first query for the whole page.
  document.documentElement.dataset.motion = 'reduce'
  resetVisitSession()
  localStorage.removeItem(FOUND_KEY)
  resetFound()
  workOut.mockReset().mockReturnValue(new Promise(() => {}))
  intoView.mockReset()
  onExit.mockReset()
  onGone.mockReset()
  onTravel.mockReset()
  here = { space: false, at: null }
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.motion
})

describe('typing', () => {
  test('the command line has the focus; Enter runs the line and empties it', async () => {
    show()
    expect(line()).toHaveFocus()
    await typeIn('whoami{Enter}')
    expect(line()).toHaveValue('')
    expect(within(last()).getByText(profile.fullName)).toBeInTheDocument()
    expect(last()).toHaveTextContent('whoami')
  })

  test('↑ and ↓ go through the commands and give back what was being typed', async () => {
    show()
    await typeIn('ls{Enter}date{Enter}hal')
    await userEvent.keyboard('{ArrowUp}')
    expect(line()).toHaveValue('date')
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(line()).toHaveValue('ls')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(line()).toHaveValue('hal')
  })

  test('a letter typed on the text goes to the command line', async () => {
    show()
    act(() => output().focus())
    await userEvent.keyboard('l')
    expect(line()).toHaveFocus()
    expect(line()).toHaveValue('l')
  })

  test('not a shortcut, and not while an accent is being composed', () => {
    show()
    act(() => output().focus())
    fireEvent.keyDown(output(), { key: 'c', ctrlKey: true })
    expect(output()).toHaveFocus()
    act(() => line().focus())
    fireEvent.keyDown(line(), { key: 'Escape', isComposing: true })
    expect(onExit).not.toHaveBeenCalled()
  })

  test('what is typed, the text and the folder are kept over closing', async () => {
    const { unmount } = show()
    await typeIn('cd projects{Enter}cat pro')
    unmount()
    show()
    expect(line()).toHaveValue('cat pro')
    expect(last()).toHaveTextContent('cd projects')
    expect(screen.getByRole('dialog')).toHaveAttribute('data-cwd', '/projects')
  })

  test('exit and Esc close it, clear empties the text', async () => {
    show()
    await typeIn('clear{Enter}')
    expect(blocks()).toHaveLength(0)
    await typeIn('exit{Enter}')
    expect(onExit).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{Escape}')
    expect(onExit).toHaveBeenCalledTimes(2)
  })

  test('nothing typed reaches the page', async () => {
    const page = vi.fn()
    window.addEventListener('keydown', page)
    show()
    await typeIn('ls{Enter}')
    window.removeEventListener('keydown', page)
    expect(page).not.toHaveBeenCalled()
  })
})

describe('more text than the screen', () => {
  const at = () => output().scrollTop
  test('MORE shows; Space on an empty line and the paging keys turn the page', async () => {
    show()
    const more = () => document.querySelector('.terminal-more')
    expect(more()).toHaveAttribute('data-on', 'false')
    withMore()
    expect(more()).toHaveAttribute('data-on', 'true')
    await userEvent.keyboard(' ')
    expect(at()).toBeGreaterThan(0)
    expect(line()).toHaveValue('')
    const first = at()
    await userEvent.keyboard('{PageDown}')
    expect(at()).toBeGreaterThan(first)
    await userEvent.keyboard('{PageUp}{PageUp}')
    expect(at()).toBe(0)
  })

  test('Space on a typed line types', async () => {
    show()
    withMore()
    await typeIn('cat about')
    expect(line()).toHaveValue('cat about')
    expect(at()).toBe(0)
  })

  test('without MORE, Space types', async () => {
    show()
    await userEvent.keyboard(' ')
    expect(line()).toHaveValue(' ')
  })
})

describe('names to press', () => {
  test('one runs its command, and the focus goes to the command line', async () => {
    show()
    await typeIn('ls{Enter}')
    await userEvent.click(within(last()).getByRole('button', { name: 'projects/' }))
    expect(last()).toHaveTextContent('cd /projects')
    expect(screen.getByRole('dialog')).toHaveAttribute('data-cwd', '/projects')
    expect(line()).toHaveFocus()
  })

  test('on touch the text gets the focus, so the keyboard stays closed', async () => {
    device = { laptop: false, touch: true, reduce: true }
    show()
    expect(output()).toHaveFocus()
    await typeIn('ls{Enter}')
    await userEvent.click(within(last()).getByRole('button', { name: 'about' }))
    expect(output()).toHaveFocus()
  })

  test('only those of the last command are in the Tab order', async () => {
    show()
    await typeIn('ls{Enter}ls projects{Enter}')
    const [before, now] = blocks().slice(-2)
    const stops = (block: HTMLElement) =>
      within(block)
        .getAllByRole('button')
        .map((button) => button.tabIndex)
    expect(new Set(stops(before!))).toEqual(new Set([-1]))
    expect(stops(now!)).toEqual(projects.map(() => 0))
  })

  test('a placeholder address is text', async () => {
    show()
    await typeIn('cat contact{Enter}')
    expect(last()).toHaveTextContent(profile.links[0]!.label)
    expect(within(last()).queryAllByRole('link')).toHaveLength(0)
  })

  test('what was typed is only ever text', async () => {
    show()
    await userEvent.click(line())
    await userEvent.paste('cat "<img src=x>"')
    await userEvent.keyboard('{Enter}')
    expect(output().querySelector('img')).toBeNull()
    expect(last()).toHaveTextContent('cat: <img src=x>: not found. Try ls')
  })
})

// Feature 007, FR-024: in the terminal, `cat` is reading.
describe('what counts as seen on /now', () => {
  beforeEach(() => {
    localStorage.clear()
    resetSeenMemory()
  })
  const visible = nowItems.map((item) => item.slug)
  const enter = (command: string) => {
    fireEvent.change(line(), { target: { value: command } })
    fireEvent.submit(line().form!)
  }

  test('cat now shows the items; a shipped one is told by its project', () => {
    show()
    enter('ls')
    expect(readSeen()).toEqual([])
    enter('cat now')
    expect(readSeen()).toEqual(visible)
    localStorage.setItem(NOW_KEY, JSON.stringify(nowSlugs))
    const from = (shipped: boolean) =>
      projects.find((project) => shippedFrom(project.slug).length > 0 === shipped)!.slug
    enter(`cat ${from(false)}`)
    expect(readSeen()).toEqual(nowSlugs)
    enter(`cat ${from(true)}`)
    expect(readSeen()).toEqual(visible)
  })
})

describe('open (contracts/overlay.md › Travelling)', () => {
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
  const enter = (command: string) => {
    fireEvent.change(line(), { target: { value: command } })
    fireEvent.submit(line())
  }
  beforeEach(() => void vi.useFakeTimers())

  test('prints its line, leaves time to read it, then asks for the trip once', () => {
    here = { space: true, at: null }
    show()
    enter('open project-1')
    expect(last()).toHaveTextContent('› AUTOPILOT ENGAGED')
    wait(terminal.time.beforeTravel - 1)
    expect(onTravel).not.toHaveBeenCalled()
    wait(1)
    expect(onTravel).toHaveBeenCalledExactlyOnceWith('/projects/project-1')
    expect(onExit).not.toHaveBeenCalled()
    wait(5000)
    expect(onTravel).toHaveBeenCalledOnce()
  })

  test('nothing else runs meanwhile, nor while it powers off; what is typed stays', () => {
    const { rerender } = show()
    enter('open about')
    const printed = blocks().length
    enter('open contact')
    expect(blocks()).toHaveLength(printed)
    expect(line()).toHaveValue('open contact')
    wait(terminal.time.beforeTravel)
    expect(onTravel).toHaveBeenCalledExactlyOnceWith('/about')
    rerender(view('closing'))
    enter('open contact')
    expect(blocks()).toHaveLength(printed)
  })

  test('Esc meanwhile calls the trip off, also when it is opened again', () => {
    const { rerender } = show()
    enter('open about')
    fireEvent.keyDown(line(), { key: 'Escape' })
    expect(onExit).toHaveBeenCalledOnce()
    rerender(view('closing'))
    wait(5000)
    rerender(view())
    wait(5000)
    expect(onTravel).not.toHaveBeenCalled()
    enter('date')
    expect(last()).toHaveTextContent('date')
  })

  test('a folder says so and nothing moves', () => {
    show()
    enter('open projects')
    wait(5000)
    expect(last()).toHaveTextContent('open: projects is a folder. Try ls projects')
    expect(onTravel).not.toHaveBeenCalled()
  })

  test('the last line of cat is pressable', () => {
    show()
    enter('cat about')
    fireEvent.click(within(last()).getByRole('button', { name: 'open about' }))
    expect(last()).toHaveTextContent('› OPENING /about')
    wait(terminal.time.beforeTravel)
    expect(onTravel).toHaveBeenCalledExactlyOnceWith('/about')
  })

  /** The text holds these links. */
  const withLinks = (...parts: Part[]) => {
    show()
    act(() =>
      visitSession()
        .getState()
        .ran('links', [text(parts)]),
    )
  }
  test('a link to a place acts like open; one to another page goes there too', () => {
    here = { space: true, at: null }
    withLinks({ href: '/stack', text: 'Stack' })
    fireEvent.click(screen.getByRole('link', { name: 'Stack' }))
    expect(last()).toHaveTextContent('open /stack')
    expect(last()).toHaveTextContent('› AUTOPILOT ENGAGED')
    wait(terminal.time.beforeTravel)
    expect(onTravel).toHaveBeenLastCalledWith('/stack')
  })
  test('another page of the site: it opens, and leaves no command behind', () => {
    here = { space: true, at: null }
    withLinks({ href: '/colophon', text: 'Colophon' })
    expect(fireEvent.click(screen.getByRole('link', { name: 'Colophon' }))).toBe(false)
    expect(last()).toHaveTextContent('› OPENING /colophon')
    expect(visitSession().getState().history).toEqual(['links'])
    wait(terminal.time.beforeTravel)
    expect(onTravel).toHaveBeenLastCalledWith('/colophon')
  })
  test('a new tab, and other sites, are the browser’s', () => {
    withLinks({ href: '/stack', text: 'Stack' }, { href: 'https://example.com/', text: 'Away' })
    document.addEventListener('click', (event) => event.preventDefault(), { once: true })
    fireEvent.click(screen.getByRole('link', { name: 'Stack' }), { ctrlKey: true })
    document.addEventListener('click', (event) => event.preventDefault(), { once: true })
    fireEvent.click(screen.getByRole('link', { name: 'Away' }))
    wait(5000)
    expect(onTravel).not.toHaveBeenCalled()
  })
})

test('the command line says which folder it runs in', async () => {
  show()
  expect(line()).toHaveAccessibleDescription('In the top folder')
  await typeIn('cd projects{Enter}')
  expect(line()).toHaveAccessibleDescription('In the folder projects')
})

test('opened again while it powers off: the command line has the focus', () => {
  const { rerender } = show()
  act(() => screen.getByRole('button', { name: /^OFF/ }).focus())
  rerender(view('closing'))
  rerender(view())
  expect(line()).toHaveFocus()
})

test('each result joins the live region once, whole', async () => {
  show()
  expect(output()).toHaveAttribute('aria-live', 'polite')
  const added: Node[] = []
  const watch = new MutationObserver((changes) =>
    changes.forEach((c) => added.push(...c.addedNodes)),
  )
  watch.observe(output(), { childList: true, subtree: true, characterData: true })
  await typeIn('whoami{Enter}')
  await typeIn('abc')
  await act(async () => {})
  watch.disconnect()
  expect(added).toEqual([last()])
})

describe('the boot log', () => {
  const end = 'TYPE help FOR COMMANDS'
  const lit = () => screen.getByRole('dialog').hasAttribute('data-booting')
  const move = () => {
    device.reduce = false
    delete document.documentElement.dataset.motion
  }

  /** In small steps, so each line is drawn before the next one is due. */
  const pass = (ms: number) => {
    for (let t = 0; t < ms; t += 10) act(() => void vi.advanceTimersByTime(10))
  }

  test('with reduced motion it prints whole, hidden from screen readers, once a visit', () => {
    const { unmount } = show()
    expect(screen.getByText(end).closest('[aria-hidden="true"]')).not.toBeNull()
    expect(lit()).toBe(false)
    unmount()
    show()
    expect(screen.getAllByText(end)).toHaveLength(1)
  })

  test('line by line, within 4 s', () => {
    vi.useFakeTimers()
    move()
    show()
    expect(lit()).toBe(true)
    expect(screen.queryByText(end)).toBeNull()
    pass(1500)
    expect(screen.getByText(/MEMORY 64K/)).toBeInTheDocument()
    expect(screen.queryByText(end)).toBeNull()
    pass(2500)
    expect(screen.getByText(end)).toBeInTheDocument()
    expect(lit()).toBe(false)
  })

  test('it plays in strict mode too', () => {
    move()
    render(<StrictMode>{view()}</StrictMode>)
    expect(lit()).toBe(true)
    expect(blocks()).toHaveLength(1)
  })

  test('a letter finishes it and is typed; Enter only finishes it', async () => {
    move()
    show()
    await userEvent.keyboard('l')
    expect(screen.getByText(end)).toBeInTheDocument()
    expect(line()).toHaveValue('l')
    expect(lit()).toBe(false)
  })

  test('text that comes without a key finishes it too, and Enter then runs it', async () => {
    move()
    show()
    fireEvent.change(line(), { target: { value: 'whoami' } })
    expect(lit()).toBe(false)
    await userEvent.keyboard('{Enter}')
    expect(last()).toHaveTextContent(profile.fullName)
  })

  test('Enter only finishes it, a tap too, and Esc closes', async () => {
    move()
    const { unmount } = show()
    await userEvent.keyboard('{Enter}')
    expect(lit()).toBe(false)
    expect(blocks()).toHaveLength(1)
    unmount()
    resetVisitSession()
    const second = show()
    fireEvent.pointerDown(output())
    expect(lit()).toBe(false)
    second.unmount()
    resetVisitSession()
    show()
    await userEvent.keyboard('{Escape}')
    expect(onExit).toHaveBeenCalled()
  })

  test('Enter on Off closes at once', async () => {
    change({ reduce: false })
    delete document.documentElement.dataset.motion
    show()
    const off = screen.getByRole('button', { name: /^OFF/ })
    act(() => off.focus())
    await userEvent.keyboard('{Enter}')
    expect(onExit).toHaveBeenCalledOnce()
  })

  test('reduced motion switched on while it plays: whole at once', () => {
    move()
    show()
    expect(lit()).toBe(true)
    document.documentElement.dataset.motion = 'reduce'
    change({ reduce: true })
    expect(lit()).toBe(false)
    expect(screen.getByText(end)).toBeInTheDocument()
    // Off again: it stays whole.
    move()
    change({ reduce: false })
    expect(lit()).toBe(false)
    expect(screen.getByText(end)).toBeInTheDocument()
  })
})

describe('for screen readers', () => {
  const said = () => screen.getByRole('status').textContent

  test('commands that print nothing say what they did', async () => {
    show()
    await typeIn('cd projects{Enter}')
    expect(said()).toBe('In the folder projects')
    await typeIn('cd{Enter}')
    expect(said()).toBe('In the top folder')
    await typeIn('clear{Enter}')
    expect(said()).toBe('Screen cleared')
    await typeIn('whoami{Enter}')
    expect(said()).toBe('')
    await typeIn('reboot{Enter}')
    expect(said()).toBe('Started again')
  })

  test('a page as text has its headings, and its items are lists', async () => {
    show()
    await typeIn('cat experience{Enter}')
    const page = within(last())
    expect(page.getByRole('heading', { level: 2 })).toHaveTextContent('Experience')
    expect(page.getAllByRole('heading', { level: 3 })).toHaveLength(roles.length)
    expect(page.getAllByRole('heading', { level: 4, name: 'Shipped' }).length).toBeGreaterThan(0)
    const [list] = page.getAllByRole('list')
    expect(within(list!).getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(last().querySelectorAll('[data-item]:not([role="listitem"] *)')).toHaveLength(0)
  })

  test('how to close it: Escape, or Off on a touch screen', () => {
    show()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAccessibleDescription(/Escape closes/)
    change({ touch: true })
    expect(dialog).toHaveAccessibleDescription(/Off closes/)
  })
})

test('after a press on the housing, a letter still goes to the command line', async () => {
  show()
  const dialog = screen.getByRole('dialog')
  dialog.tabIndex = -1
  act(() => dialog.focus())
  await userEvent.keyboard('l')
  expect(line()).toHaveValue('l')
})

describe('lamps, switches and Off', () => {
  const shown = (name: string) =>
    document.querySelector(`.terminal-lamps[data-name="${name}"]`)!.getAttribute('data-bits')

  test('DATA shows the last character, ADDRESS the place in the history', async () => {
    show()
    await typeIn('ls{Enter}s')
    expect(shown('DATA')).toBe('01110011')
    expect(shown('ADDRESS')).toBe('000000000001')
    await userEvent.keyboard('{ArrowUp}')
    expect(shown('ADDRESS')).toBe('000000000000')
    expect(document.querySelector('.terminal-panel')).toHaveAttribute('aria-hidden', 'true')
  })

  test('three switches flick on a command, none with reduced motion', async () => {
    vi.useFakeTimers()
    const down = () => document.querySelectorAll('.terminal-switch[data-down="true"]').length
    const enter = () => {
      fireEvent.change(line(), { target: { value: 'ls' } })
      fireEvent.submit(line().closest('form')!)
    }
    show()
    enter()
    expect(down()).toBe(0)
    delete document.documentElement.dataset.motion
    change({ reduce: false })
    enter()
    expect(down()).toBe(3)
    act(() => void vi.advanceTimersByTime(terminal.time.switch))
    expect(down()).toBe(0)
  })

  test('Off names what it does after its own text', async () => {
    show()
    const off = screen.getByRole('button', { name: 'OFF · ESC, turn off the terminal' })
    await userEvent.click(off)
    expect(onExit).toHaveBeenCalled()
    change({ laptop: false })
    expect(screen.getByRole('button', { name: 'OFF, turn off the terminal' })).toBeInTheDocument()
  })
})

describe('the phone layout', () => {
  const first = projects[0]!.slug
  const row = () => screen.queryByRole('list', { name: 'Commands' })
  const chip = (name: string) => within(row()!).getByRole('button', { name })
  const names = () =>
    within(row()!)
      .getAllByRole('button')
      .map((button) => button.textContent)
  beforeEach(() => {
    device = { laptop: false, touch: true, reduce: true }
  })

  test('chips there, none on a laptop', () => {
    show()
    expect(names()).toContain('projects/')
    expect(names().at(-1)).toBe('exit')
    change({ laptop: true })
    expect(row()).toBeNull()
  })

  test('from the top to a project in three chips, and the command line never has the focus (D-107)', async () => {
    show()
    expect(output()).toHaveFocus()
    for (const [name, printed] of [
      ['projects/', 'cd projects'],
      [first, `cat ${first}`],
      [`open ${first}`, `open ${first}`],
    ]) {
      await userEvent.click(chip(name!))
      expect(last()).toHaveTextContent(printed!)
      expect(line()).not.toHaveFocus()
    }
    expect(last()).toHaveTextContent(`› OPENING /projects/${first}`)
  })

  test('open is first right after a cat, and gone after another command', async () => {
    show()
    await userEvent.click(chip('about'))
    expect(names()[0]).toBe('open about')
    await userEvent.click(chip('ls'))
    expect(names()[0]).toBe('help')
  })

  test('with the keyboard up a chip leaves it up, and what is typed stays', async () => {
    show()
    await typeIn('cat pro')
    await userEvent.click(chip('ls'))
    expect(line()).toHaveFocus()
    expect(line()).toHaveValue('cat pro')
    expect(last()).toHaveTextContent('ls')
  })

  test('by keyboard: a chip that stays keeps the focus; one that goes gives it back', async () => {
    device.touch = false
    show()
    act(() => chip('help').focus())
    await userEvent.keyboard('{Enter}')
    expect(chip('help')).toHaveFocus()
    act(() => chip('projects/').focus())
    await userEvent.keyboard('{Enter}')
    expect(line()).toHaveFocus()
  })

  test('by keyboard: the chip that keeps the focus stays in view when others come or go', async () => {
    device.touch = false
    show()
    await typeIn('cat about{Enter}')
    act(() => chip('ls').focus())
    expect(intoView.mock.contexts).toEqual([chip('ls')])
    intoView.mockReset()
    row()!.scrollLeft = 200
    await userEvent.keyboard('{Enter}')
    expect(names()[0]).toBe('help')
    expect(chip('ls')).toHaveFocus()
    expect(intoView.mock.contexts).toEqual([chip('ls')])
    expect(row()!.scrollLeft).toBe(200)
  })

  test('a tap between two chips leaves the keyboard as it is', async () => {
    show()
    await userEvent.click(line())
    await userEvent.click(row()!)
    expect(line()).toHaveFocus()
  })

  test('another set of chips starts at its first one', async () => {
    show()
    row()!.scrollLeft = 200
    await userEvent.click(chip('about'))
    expect(row()!.scrollLeft).toBe(0)
  })

  test('a chip ends the boot log and runs at once', () => {
    device.reduce = false
    delete document.documentElement.dataset.motion
    show()
    expect(screen.getByRole('dialog')).toHaveAttribute('data-booting')
    fireEvent.click(chip('whoami'))
    expect(screen.getByRole('dialog')).not.toHaveAttribute('data-booting')
    expect(last()).toHaveTextContent(profile.fullName)
  })

  test.each(['touch', 'pen'])('a tap on the glass by %s opens no keyboard', (pointerType) => {
    show()
    // jsdom's own pointer events have no type.
    const down = new MouseEvent('pointerdown', { bubbles: true })
    Object.defineProperty(down, 'pointerType', { value: pointerType })
    fireEvent(output(), down)
    fireEvent.click(output())
    expect(line()).not.toHaveFocus()
  })
})

describe('the visible height (research R11)', () => {
  /** What the browser says is visible, as when a phone's keyboard comes up. */
  function screenOf(height: number) {
    const view = Object.assign(new EventTarget(), { height, offsetTop: 0, scale: 1 })
    vi.stubGlobal('visualViewport', view)
    return (next: Partial<typeof view>, type = 'resize') =>
      act(() => {
        Object.assign(view, next)
        view.dispatchEvent(new Event(type))
      })
  }
  const dialog = () => screen.getByRole('dialog')
  const place = () => [dialog().style.top, dialog().style.height]
  const chipRow = () => screen.queryByRole('list', { name: 'Commands' })
  beforeEach(() => {
    device = { laptop: false, touch: true, reduce: true }
  })

  test('the console is as high as what is visible, and moves with it', () => {
    const now = screenOf(800)
    show()
    expect(place()).toEqual(['0px', '800px'])
    now({ height: 480 })
    expect(place()).toEqual(['0px', '480px'])
    now({ offsetTop: 60 }, 'scroll')
    expect(place()).toEqual(['60px', '480px'])
    now({ height: 800, offsetTop: 0 })
    expect(place()).toEqual(['0px', '800px'])
  })

  test('pinch-zoom shows less of it, it does not shrink', () => {
    const now = screenOf(800)
    show()
    now({ height: 400, offsetTop: 100, scale: 2 })
    expect(place()).toEqual(['0px', '800px'])
    expect(chipRow()).not.toBeNull()
    // Turned while zoomed: it fits the window it is in now.
    now({ height: 190 })
    expect(place()).toEqual(['0px', '380px'])
    now({ height: 380, offsetTop: 0, scale: 1 })
    expect(place()).toEqual(['0px', '380px'])
  })

  test('too low for everything: the chips step aside, and come back', () => {
    const now = screenOf(terminal.size.short)
    show()
    expect(chipRow()).not.toBeNull()
    expect(dialog()).not.toHaveAttribute('data-short')
    now({ height: terminal.size.short - 1 })
    expect(chipRow()).toBeNull()
    expect(dialog()).toHaveAttribute('data-short')
    expect(screen.getByRole('button', { name: /^OFF/ })).toBeInTheDocument()
    now({ height: 700 })
    expect(chipRow()).not.toBeNull()
  })

  test('the chip that had the focus steps aside: it goes back to the console', () => {
    const now = screenOf(700)
    show()
    act(() => within(chipRow()!).getByRole('button', { name: 'ls' }).focus())
    now({ height: 200 })
    expect(output()).toHaveFocus()
  })

  test('a laptop layout follows it too, without the short one', () => {
    device = { laptop: true, touch: true, reduce: true }
    const now = screenOf(1100)
    show()
    now({ height: 240 })
    expect(place()).toEqual(['0px', '240px'])
    expect(dialog()).not.toHaveAttribute('data-short')
  })

  test('nothing is followed once it is gone', () => {
    const now = screenOf(800)
    const { unmount } = show()
    const element = dialog()
    unmount()
    now({ height: 300 })
    expect(element.style.height).toBe('800px')
  })
})

test('another layout keeps the text, the typed line and the focus', async () => {
  show()
  await typeIn('ls{Enter}cat pro')
  const text = output().textContent
  change({ laptop: false })
  expect(line()).toHaveValue('cat pro')
  expect(line()).toHaveFocus()
  expect(blocks()).toHaveLength(2)
  expect(output().textContent).not.toBe('')
  change({ laptop: true })
  expect(output().textContent).toBe(text)
})

describe('what moves after a command', () => {
  const enter = (command: string) => {
    fireEvent.change(line(), { target: { value: command } })
    fireEvent.submit(line())
  }
  /** In small steps, so each change is drawn before the next one is due. */
  const pass = (ms: number) => {
    for (let t = 0; t < ms; t += 10) act(() => void vi.advanceTimersByTime(10))
  }
  const disk = () => output().querySelector('.terminal-block:last-child pre')!.textContent
  /** It changes within a second, or it doesn't. */
  const turns = () => {
    const before = disk()
    pass(1000)
    return disk() !== before
  }
  const { plot, panicStep, panicEnd } = terminal.time
  const PANIC = 'nice try.'

  beforeEach(() => {
    vi.useFakeTimers()
    // The boot log is over.
    show().unmount()
    device.reduce = false
    delete document.documentElement.dataset.motion
  })

  test('the disk turns for six seconds, then stays as it is', () => {
    show()
    enter('plot')
    expect(turns()).toBe(true)
    pass(plot - 1000 - 500)
    expect(turns()).toBe(true)
    expect(turns()).toBe(false)
  })

  test.each<[string, () => void]>([
    ['a key', () => fireEvent.keyDown(line(), { key: 'a' })],
    ['a tap', () => fireEvent.pointerDown(output())],
    [
      'a tap beside the screen',
      () => fireEvent.pointerDown(document.querySelector('.terminal-panel')!),
    ],
    ['text that comes without a key', () => fireEvent.change(line(), { target: { value: 'a' } })],
    [
      'a hidden tab',
      () => {
        const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
        fireEvent(document, new Event('visibilitychange'))
        hidden.mockRestore()
        fireEvent(document, new Event('visibilitychange'))
      },
    ],
  ])('%s stops it where it is', (_, stop) => {
    show()
    enter('plot')
    expect(turns()).toBe(true)
    const before = disk()
    stop()
    expect(disk()).toBe(before)
    expect(turns()).toBe(false)
  })

  test('a new command stops it, and a second plot turns by itself', () => {
    show()
    enter('plot')
    pass(500)
    enter('plot')
    const [one, two] = [...output().querySelectorAll('.terminal-block pre')].slice(-2)
    const still = one!.textContent
    const moving = two!.textContent
    pass(1000)
    expect(one!.textContent).toBe(still)
    expect(two!.textContent).not.toBe(moving)
  })

  test('closing stops it, and it does not go on when opened again', () => {
    const { rerender } = show()
    enter('plot')
    expect(turns()).toBe(true)
    rerender(view('closing'))
    expect(turns()).toBe(false)
    rerender(view())
    expect(turns()).toBe(false)
  })

  test('the turning disk announces nothing: only hidden text changes', async () => {
    show()
    enter('plot')
    const changed: Node[] = []
    const watch = new MutationObserver((all) => changed.push(...all.map((one) => one.target)))
    watch.observe(output(), { childList: true, subtree: true, characterData: true })
    expect(turns()).toBe(true)
    await act(async () => {})
    watch.disconnect()
    expect(changed.length).toBeGreaterThan(0)
    for (const node of changed)
      expect(
        (node.parentElement ?? (node as Element)).closest('[aria-hidden="true"]'),
      ).not.toBeNull()
    // Text, so that it is read when it joins the live region.
    expect(screen.getByText(/^The black hole with its bright disk/)).toHaveClass('sr-only')
  })

  // Feature 006, terminal.md (D-118).
  describe('echo into the void', () => {
    const FED = 'echo "my old bug" > /dev/null'
    const last = () => output().querySelector<HTMLElement>('.terminal-block:last-child')!
    const drawing = () => last().querySelector('.terminal-drawing')
    const KEPT = '[ok] 0 bytes kept'

    test('the text is eaten between the two lines, then the drawing is gone', () => {
      show()
      enter(FED)
      expect(last()).toHaveTextContent('the void accepts your offering.')
      expect(last()).not.toHaveTextContent(KEPT)
      expect(drawing()).toHaveAttribute('aria-hidden', 'true')
      expect(drawing()!.querySelector('b')).toHaveTextContent('my old bug')
      pass(3300)
      expect(drawing()).not.toBeNull()
      expect(drawing()!.querySelector('b')).toBeNull()
      pass(1700)
      expect(drawing()).toBeNull()
      expect(last()).toHaveTextContent(KEPT)
    })

    test.each<[string, () => void]>([
      ['a key', () => fireEvent.keyDown(line(), { key: 'a' })],
      ['a tap', () => fireEvent.pointerDown(output())],
      ['another command', () => enter('date')],
    ])('%s ends it at once, and nothing is lost', (_, end) => {
      show()
      enter(FED)
      const block = last()
      pass(500)
      end()
      expect(block.querySelector('.terminal-drawing')).toBeNull()
      expect(block).toHaveTextContent(KEPT)
      pass(5000)
      expect(block.textContent!.split(KEPT)).toHaveLength(2)
    })

    test('closing ends it; opened again, only its lines are there', () => {
      const { rerender } = show()
      enter(FED)
      rerender(view('closing'))
      rerender(view())
      expect(drawing()).toBeNull()
      expect(last()).toHaveTextContent(KEPT)
    })

    test('reduced motion: it stands still for a second', () => {
      device.reduce = true
      show()
      enter(FED)
      const before = drawing()!.textContent
      pass(800)
      expect(drawing()!.textContent).toBe(before)
      pass(400)
      expect(drawing()).toBeNull()
      expect(last()).toHaveTextContent(KEPT)
    })
  })

  test('the panic comes line by line and ends within 3 s', () => {
    show()
    enter('rm -rf /')
    expect(last()).toHaveTextContent('PANIC: UNLINKING /universe')
    expect(last()).not.toHaveTextContent('/planets')
    pass(panicStep + 50)
    expect(last()).toHaveTextContent('/planets')
    expect(last()).not.toHaveTextContent('/satellites')
    pass(2 * panicStep + 100)
    expect(last()).toHaveTextContent('/you')
    expect(last()).not.toHaveTextContent(PANIC)
    pass(panicEnd + 100)
    expect(last()).toHaveTextContent(PANIC)
  })

  test('a key ends the panic at once, and is typed', () => {
    show()
    enter('rm -rf /')
    fireEvent.keyDown(line(), { key: 'l' })
    expect(last()).toHaveTextContent(PANIC)
    enter('date')
    expect(blocks().at(-2)).toHaveTextContent(PANIC)
    expect(last()).not.toHaveTextContent(PANIC)
  })

  test('Enter still held down from the command itself stops nothing', () => {
    show()
    enter('rm -rf /')
    // Unless it is prevented, the browser submits the line again.
    expect(fireEvent.keyDown(line(), { key: 'Enter', repeat: true })).toBe(false)
    expect(last()).not.toHaveTextContent(PANIC)
    enter('reboot')
    fireEvent.keyDown(line(), { key: 'Enter', repeat: true })
    expect(screen.getByRole('dialog')).toHaveAttribute('data-booting')
  })

  test('with reduced motion: the disk still, the panic whole', () => {
    document.documentElement.dataset.motion = 'reduce'
    device.reduce = true
    show()
    enter('plot')
    expect(turns()).toBe(false)
    enter('rm -rf /')
    expect(last()).toHaveTextContent(PANIC)
  })

  test('reduced motion switched on meanwhile stops both for good', () => {
    show()
    enter('plot')
    expect(turns()).toBe(true)
    document.documentElement.dataset.motion = 'reduce'
    change({ reduce: true })
    expect(turns()).toBe(false)
    delete document.documentElement.dataset.motion
    change({ reduce: false })
    expect(turns()).toBe(false)
  })

  test('reboot empties the screen and plays the log; folder and history stay', () => {
    show()
    enter('cd projects')
    enter('reboot')
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('data-booting')
    expect(blocks()).toHaveLength(1)
    expect(output()).not.toHaveTextContent('cd projects')
    pass(4000)
    expect(dialog).not.toHaveAttribute('data-booting')
    expect(output()).toHaveTextContent('TYPE help FOR COMMANDS')
    expect(dialog).toHaveAttribute('data-cwd', '/projects')
    expect(visitSession().getState().history).toEqual(['cd projects', 'reboot'])
    // Again, and a key finishes it.
    enter('reboot')
    expect(dialog).toHaveAttribute('data-booting')
    fireEvent.keyDown(line(), { key: 'l' })
    expect(output()).toHaveTextContent('TYPE help FOR COMMANDS')
  })

  test('reboot with reduced motion prints the log whole', () => {
    document.documentElement.dataset.motion = 'reduce'
    device.reduce = true
    show()
    enter('reboot')
    expect(blocks()).toHaveLength(1)
    expect(output()).toHaveTextContent('TYPE help FOR COMMANDS')
  })

  test('on a phone, plot has its chip, and each one turns for its whole time', () => {
    device = { laptop: false, touch: true, reduce: false }
    show()
    const chip = () => screen.getByRole('button', { name: 'plot' })
    fireEvent.click(chip())
    pass(plot - 500)
    fireEvent.click(chip())
    pass(plot - 1500)
    expect(turns()).toBe(true)
    pass(500)
    expect(turns()).toBe(false)
  })

  test('PageUp during the panic only ends it: the text stays where it comes', () => {
    show()
    withMore()
    enter('rm -rf /')
    const page = vi.fn()
    screen.getByRole('dialog').parentElement!.addEventListener('keydown', page)
    expect(fireEvent.keyDown(line(), { key: 'PageUp' })).toBe(false)
    expect(last()).toHaveTextContent(PANIC)
    expect(page).not.toHaveBeenCalled()
  })
})

describe('Tab', () => {
  test('completes what is typed and leaves the focus on the line', async () => {
    show()
    await typeIn('who{Tab}')
    expect(line()).toHaveValue('whoami ')
    expect(line()).toHaveFocus()
    await userEvent.clear(line())
    await typeIn('cat ab{Tab}{Enter}')
    expect(last()).toHaveTextContent(profile.fullName)
  })

  test('several: their common part, and the second Tab lists them', async () => {
    show()
    const before = blocks().length
    await typeIn('open expe{Tab}')
    expect(line()).toHaveValue('open experi')
    expect(blocks()).toHaveLength(before)
    await userEvent.keyboard('{Tab}')
    expect(last()).toHaveTextContent('experience experiments/')
    expect(line()).toHaveValue('open experi')
    expect(visitSession().getState().history).toEqual([])
  })

  test('the first Tab never lists, also when there is nothing to add', async () => {
    show()
    const before = blocks().length
    await typeIn('p{Tab}')
    expect(blocks()).toHaveLength(before)
    await userEvent.keyboard('{Tab}')
    expect(last()).toHaveTextContent('plot patch')
    // Listed: once is enough.
    await userEvent.keyboard('{Tab}{Tab}')
    expect(blocks()).toHaveLength(before + 1)
    // Another line starts over, also one that comes back.
    await userEvent.clear(line())
    await typeIn('c{Tab}')
    expect(blocks()).toHaveLength(before + 1)
    await userEvent.keyboard('{Enter}{ArrowUp}{Tab}')
    expect(line()).toHaveValue('c')
    expect(blocks()).toHaveLength(before + 2)
  })

  test('says what it completed, for those who can’t see the line change', async () => {
    show()
    const says = () => screen.getByRole('status').textContent
    await typeIn('who')
    expect(says()).toBe('')
    await userEvent.keyboard('{Tab}')
    expect(says()).toBe('whoami')
    await userEvent.keyboard('x')
    expect(says()).toBe('')
  })

  test('no match: nothing, and the focus stays', async () => {
    show()
    await typeIn('cat zzz{Tab}{Tab}')
    expect(line()).toHaveValue('cat zzz')
    expect(line()).toHaveFocus()
    expect(blocks()).toHaveLength(1)
  })

  test('on an empty line, and Shift+Tab always, it moves the focus', async () => {
    show()
    await userEvent.keyboard('{Tab}')
    expect(screen.getByRole('button', { name: /^OFF/ })).toHaveFocus()
    act(() => line().focus())
    await typeIn('who')
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect(output()).toHaveFocus()
    expect(line()).toHaveValue('who')
  })
})

describe('tonight’s sky (feature 009, contracts/tonight.md › The terminal)', () => {
  /** A clear winter night in Madrid. */
  const sky = tonightAt(placeOfZone('Europe/Madrid'), Date.parse('2027-01-20T21:00:00Z'))

  test('date: the date at once, the sky in the same block when it is there', async () => {
    let arrive = (_: Tonight) => {}
    workOut.mockReturnValue(new Promise((resolve) => (arrive = resolve)))
    show()
    await typeIn('date{Enter}')
    const printed = blocks().length
    expect(last()).toHaveTextContent(/date\s*\d{4}-\d\d-\d\d$/)
    await act(async () => arrive(sky))
    expect(blocks()).toHaveLength(printed)
    expect(last()).toHaveTextContent('MOON waxing gibbous')
    expect(last()).toHaveTextContent('FOR Madrid, now')
  })

  test('the files fail: the date stands alone, and cat sky says so', async () => {
    workOut.mockImplementation(() => Promise.reject(new Error('offline')))
    show()
    await typeIn('date{Enter}')
    expect(last()).toHaveTextContent(/date\s*\d{4}-\d\d-\d\d$/)
    await typeIn('cat sky{Enter}')
    expect(last()).toHaveTextContent('The sky can’t be worked out right now.')
  })

  test('a file that never comes: cat sky says so after a while, and a late one still counts', async () => {
    let arrive = (_: Tonight) => {}
    workOut.mockReturnValue(new Promise((resolve) => (arrive = resolve)))
    show()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      fireEvent.change(line(), { target: { value: 'cat sky' } })
      fireEvent.submit(line().closest('form')!)
      await act(() => vi.advanceTimersByTimeAsync(14_000))
      expect(last()).not.toHaveTextContent('right now')
      await act(() => vi.advanceTimersByTimeAsync(2000))
      expect(last()).toHaveTextContent('The sky can’t be worked out right now.')
      await act(async () => arrive(sky))
      expect(last()).toHaveTextContent('FOR Madrid, now')
    } finally {
      vi.useRealTimers()
    }
  })

  test('cat sky ends in a name to press; another command first keeps its place', async () => {
    let arrive = (_: Tonight) => {}
    workOut.mockReturnValue(new Promise((resolve) => (arrive = resolve)))
    show()
    await typeIn('cat sky{Enter}whoami{Enter}')
    await act(async () => arrive(sky))
    expect(last()).toHaveTextContent('whoami')
    expect(blocks().at(-2)).toHaveTextContent('open sky goes to its page')
    await typeIn('cat sky{Enter}')
    await userEvent.click(await within(last()).findByRole('button', { name: 'open sky' }))
    expect(last()).toHaveTextContent('› OPENING /sky')
  })

  test('nothing else asks for the files', async () => {
    show()
    await typeIn('ls{Enter}open sky{Enter}')
    expect(workOut).not.toHaveBeenCalled()
  })
})

describe('what is heard (feature 010, contracts/moments.md › key, zip)', () => {
  let heard: Report[]
  beforeEach(() => {
    resetSound()
    localStorage.clear()
    heard = []
    listen((what) => heard.push(what))
  })
  afterEach(resetSound)
  const press = (key: string, how: object = {}) => fireEvent.keyDown(line(), { key, ...how })

  test('each key once: not held down, not alone Shift or Ctrl, not a shortcut', () => {
    show()
    press('l')
    press('l', { repeat: true })
    press('Backspace')
    expect(heard).toEqual(['key', 'key'])
    for (const key of ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock']) press(key)
    press('v', { ctrlKey: true })
    press('v', { metaKey: true })
    expect(heard).toHaveLength(2)
  })

  test('a sign typed with AltGr is one, though Windows says Ctrl and Alt', () => {
    show()
    press('@', { ctrlKey: true, altKey: true, modifierAltGraph: true })
    expect(heard).toEqual(['key'])
  })

  test('text that is pasted or dictated makes no sound', () => {
    show()
    fireEvent.change(line(), { target: { value: 'cat about' } })
    expect(heard).toEqual([])
  })

  test('a name and a chip, by mouse and once by keyboard; Off and Esc are only the switch', async () => {
    device = { ...device, laptop: false }
    show()
    fireEvent.click(screen.getByRole('button', { name: 'ls' }))
    fireEvent.click(within(last()).getByRole('button', { name: 'projects/' }))
    expect(heard).toEqual(['key', 'key'])
    heard = []
    screen.getByRole('button', { name: 'ls' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(heard).toEqual(['key'])
    await userEvent.keyboard(' ')
    expect(heard).toEqual(['key', 'key'])
    const off = screen.getByRole('button', { name: /^OFF/ })
    fireEvent.click(off)
    off.focus()
    await userEvent.keyboard('{Enter}')
    press('Escape')
    expect(heard).toHaveLength(2)
  })

  test('its own void: a zip once the text is eaten, none when it is cut short', () => {
    vi.useFakeTimers()
    const feed = () => {
      fireEvent.change(line(), { target: { value: 'echo "a bug" > /dev/null' } })
      fireEvent.submit(line())
    }
    show()
    feed()
    act(() => void vi.advanceTimersByTime(500))
    expect(heard).toEqual([])
    act(() => void vi.advanceTimersByTime(1500))
    expect(heard).toEqual(['zip'])
    feed()
    act(() => void vi.advanceTimersByTime(300))
    fireEvent.pointerDown(output())
    act(() => void vi.advanceTimersByTime(3000))
    expect(heard).toEqual(['zip'])
  })

  test('mute stores the choice, and prints it where screen readers hear it', async () => {
    vi.stubGlobal('AudioContext', class {})
    here = { space: true, at: null }
    show()
    await typeIn('mute{Enter}')
    expect(localStorage.getItem(MUTED_KEY)).toBe('yes')
    // Once: in the log, not in the line for what prints nothing.
    expect(within(output()).getAllByText('Sound off.')).toHaveLength(1)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(line()).toHaveFocus()
    await typeIn('mute{Enter}')
    expect(localStorage.getItem(MUTED_KEY)).toBeNull()
    expect(last()).toHaveTextContent('Sound on.')
  })

  test('without sound in the browser, mute says so', async () => {
    show()
    await typeIn('mute{Enter}')
    expect(last()).toHaveTextContent('there is no sound here')
    expect(localStorage.getItem(MUTED_KEY)).toBeNull()
  })
})

// contracts/terminal.md (feature 011).
describe('the hidden entry', () => {
  const status = () => screen.getByRole('status')
  const LATER = { timeout: 3000 }
  const names = () => within(screen.getByRole('list', { name: 'Commands' })).getAllByRole('button')

  test('reading it over a plain page finds it, and says so once', async () => {
    show()
    await typeIn('ls -a{Enter}')
    expect(localStorage.getItem(FOUND_KEY)).toBeNull()
    await userEvent.click(within(last()).getByRole('button', { name: '.planet-404' }))
    expect(localStorage.getItem(FOUND_KEY)).toBe('1')
    await waitFor(() => expect(status()).toHaveTextContent(/^Planet 404 found\.$/), LATER)
    await typeIn('cat .planet-404{Enter}')
    expect(status()).toBeEmptyDOMElement()
  })

  test('in flight the patch in the corner is named as well', async () => {
    here = { space: true, at: null }
    show()
    await typeIn('cat .planet-404{Enter}')
    const says = 'Planet 404 found. Its patch is in the corner now.'
    await waitFor(() => expect(status()).toHaveTextContent(says), LATER)
  })

  test('switched off before it is said: the page says it', async () => {
    render(<Announcer />)
    const { unmount } = show()
    await typeIn('cat .planet-404{Enter}')
    unmount()
    await waitFor(() => expect(status()).toHaveTextContent('Planet 404 found.'), LATER)
  })

  test('the secret command answers only then, and is a chip on a phone', async () => {
    device = { laptop: false, touch: true, reduce: true }
    show()
    expect(
      names()
        .map((chip) => chip.textContent)
        .join(),
    ).not.toMatch(/really|404/)
    await typeIn('whoami --really{Enter}')
    expect(last()).toHaveTextContent('not yet… keep exploring')
    await typeIn('cat .planet-404{Enter}')
    await userEvent.click(names().find((chip) => chip.textContent === 'whoami --really')!)
    for (const { text } of offCv) expect(last()).toHaveTextContent(text)
  })

  test('the patch is a file to keep, not a page to go to', async () => {
    show()
    await typeIn('cat .planet-404{Enter}')
    const printed = blocks().length
    for (const kind of ['SVG', 'PNG']) {
      const link = within(last()).getByRole('link', { name: `Download the patch as ${kind}` })
      expect(link).toHaveAttribute('download')
      expect(link).toHaveAttribute('href', `/planet-404-patch.${kind.toLowerCase()}`)
      // jsdom can't download; what counts is that the console leaves the press alone.
      link.addEventListener('click', (event) => event.preventDefault())
      await userEvent.click(link)
    }
    expect(blocks()).toHaveLength(printed)
    expect(onTravel).not.toHaveBeenCalled()
  })

  test('on a plain page open stays here', async () => {
    show()
    await typeIn('open .planet-404{Enter}')
    expect(last()).toHaveTextContent('there is no way there from a plain page')
    expect(onExit).not.toHaveBeenCalled()
  })
})
