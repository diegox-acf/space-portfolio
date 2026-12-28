import { act, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { startCursor } from '../../src/cursor/index.ts'
import { afterFirstPaint } from '../../src/plain/after-first-paint.ts'
import { chooseCursor, CURSOR_KEY, resetCursorChoice } from '../../src/plain/cursor-preference.ts'
import { ShipCursor } from '../../src/plain/ship-cursor.tsx'
import { modeStore } from '../../src/state/mode-store.ts'
import { pointerStore } from '../../src/state/pointer-store.ts'
import { resetTerminalStore, terminalStore } from '../../src/state/terminal-store.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// contracts/pointer.md › When it exists; FR-006 to FR-008, FR-012.
let path = '/about'
vi.mock('next/navigation', () => ({ usePathname: () => path }))

const html = document.documentElement
let media: Record<'fine' | 'forced' | 'contrast' | 'calm', boolean>
const lists = new Set<{ query: string; tell: () => void }>()
const which = (query: string) =>
  query.includes('forced')
    ? 'forced'
    : query.includes('contrast: more')
      ? 'contrast'
      : query.includes('reduced')
        ? 'calm'
        : 'fine'
/** The device changes: a mouse is plugged in, forced colours are turned on. */
const device = (change: Partial<typeof media>) =>
  act(() => {
    Object.assign(media, change)
    lists.forEach(({ tell }) => tell())
  })

beforeEach(() => {
  path = '/about'
  media = { fine: true, forced: false, contrast: false, calm: false }
  lists.clear()
  localStorage.clear()
  resetCursorChoice()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      // A comma is an "or".
      return query.split(',').some((part) => media[which(part)])
    },
    addEventListener: (_: string, tell: () => void) => lists.add({ query, tell }),
    removeEventListener: (_: string, tell: () => void) =>
      lists.forEach((entry) => entry.tell === tell && lists.delete(entry)),
  }))
})
afterEach(() => vi.unstubAllGlobals())

/** The same wait as the component's, begun after it: whatever it was going to fetch, it has by now. */
const pause = () =>
  act(async () => {
    await new Promise<void>((resolve) => afterFirstPaint(resolve))
    // And what it fetched has started.
    await new Promise((resolve) => setTimeout(resolve))
  })

describe('fetching it', () => {
  const cursor = () => ({ again: vi.fn(), stop: vi.fn() })
  const setup = () => {
    const made = cursor()
    const load = vi.fn(async () => ({ startCursor: () => made }))
    return { made, load }
  }

  test('with a mouse it is fetched, but not before the page has painted', async () => {
    const { load } = setup()
    render(<ShipCursor load={load} />)
    expect(load).not.toHaveBeenCalled()
    await waitFor(() => expect(load).toHaveBeenCalledOnce())
  })

  test.each([
    [
      'a finger is the main pointer',
      () => Object.assign(media, { fine: false }),
      () => device({ fine: true }),
    ],
    [
      'colours are forced',
      () => Object.assign(media, { forced: true }),
      () => device({ forced: false }),
    ],
    [
      'more contrast is asked for',
      () => Object.assign(media, { contrast: true }),
      () => device({ contrast: false }),
    ],
    [
      'it was turned off before',
      () => localStorage.setItem(CURSOR_KEY, 'off'),
      () => act(() => chooseCursor(true)),
    ],
  ])('nothing is fetched when %s, until that changes', async (_, prepare, change) => {
    prepare()
    const { load } = setup()
    render(<ShipCursor load={load} />)
    await pause()
    expect(load).not.toHaveBeenCalled()
    change()
    await pause()
    expect(load).toHaveBeenCalledOnce()
  })

  test('it follows a mouse plugged in and out, forced colours, and the switch', async () => {
    media.fine = false
    const { load, made } = setup()
    render(<ShipCursor load={load} />)
    device({ fine: true })
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1))
    await pause()
    device({ forced: true })
    expect(made.stop).toHaveBeenCalledTimes(1)
    device({ forced: false })
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    await pause()
    act(() => chooseCursor(false))
    expect(made.stop).toHaveBeenCalledTimes(2)
    act(() => chooseCursor(true))
    await waitFor(() => expect(load).toHaveBeenCalledTimes(3))
  })

  test('turned off while it is on its way, it never starts', async () => {
    let arrive!: (module: { startCursor: () => ReturnType<typeof cursor> }) => void
    const start = vi.fn(cursor)
    const load = vi.fn(
      () => new Promise<Parameters<typeof arrive>[0]>((resolve) => (arrive = resolve)),
    )
    render(<ShipCursor load={load} />)
    await waitFor(() => expect(load).toHaveBeenCalled())
    act(() => chooseCursor(false))
    arrive({ startCursor: start })
    await pause()
    expect(start).not.toHaveBeenCalled()
  })

  test.each([
    ['its files do not arrive', () => Promise.reject(new Error('offline'))],
    [
      'it cannot start',
      async () => ({
        startCursor: () => {
          throw new Error('no')
        },
      }),
    ],
  ])('when %s, the system pointer simply stays', async (_, fail) => {
    const load = vi.fn(fail)
    render(<ShipCursor load={load} />)
    await pause()
    expect(load).toHaveBeenCalledOnce()
    expect(html).not.toHaveAttribute('data-cursor')
  })

  test('another page: it looks again, and leaving the site stops it', async () => {
    const { load, made } = setup()
    const { rerender, unmount } = render(<ShipCursor load={load} />)
    await pause()
    path = '/contact'
    rerender(<ShipCursor load={load} />)
    expect(made.again).toHaveBeenCalledOnce()
    unmount()
    expect(made.stop).toHaveBeenCalledOnce()
  })
})

describe('the pointer itself', () => {
  let cursor: ReturnType<typeof startCursor>
  // jsdom has neither: what lies under the mouse, and the stamp's animation.
  const under = vi.fn<(x: number, y: number) => Element | null>()
  const rise = vi.fn()
  const status = modeStore().getState().universe
  beforeEach(() => {
    document.body.innerHTML = '<p>Text</p><button><b>Press</b></button><input />'
    under.mockReset().mockReturnValue(null)
    rise.mockReset()
    document.elementFromPoint = under
    Element.prototype.animate = rise
    cursor = startCursor()
  })
  afterEach(() => {
    cursor.stop()
    modeStore().setState({ universe: status })
    Reflect.deleteProperty(document, 'elementFromPoint')
    Reflect.deleteProperty(Element.prototype, 'animate')
  })

  const layer = () => document.querySelector<HTMLElement>('.ship-cursor')
  const point = (selector: string, type = 'pointermove', init: PointerEventInit = {}) =>
    document.querySelector(selector)!.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerType: 'mouse',
        clientX: 40,
        clientY: 30,
        ...init,
      }),
    )

  test('nothing shows before the first movement; then the nose is where the mouse is', () => {
    expect(layer()).toHaveAttribute('aria-hidden', 'true')
    expect(html).not.toHaveAttribute('data-cursor')
    point('p')
    expect(html).toHaveAttribute('data-cursor', 'rocket')
    expect(layer()!.querySelector<HTMLElement>('.cursor-at')!.style.transform).toBe(
      'translate(40px, 30px)',
    )
  })

  test('docks on a control, and gives way to the system pointer over a text field', () => {
    point('b')
    expect(layer()).toHaveAttribute('data-dock')
    point('p')
    expect(layer()).not.toHaveAttribute('data-dock')
    point('input')
    expect(html).not.toHaveAttribute('data-cursor')
  })

  test('a touch, leaving the window, a drag of the browser and losing the focus hide it', () => {
    for (const leave of [
      () => point('p', 'pointerdown', { pointerType: 'touch' }),
      () => point('p', 'pointermove', { pointerType: 'touch' }),
      () => point('p', 'pointerout'),
      () => point('p', 'pointercancel'),
      () => window.dispatchEvent(new Event('blur')),
    ]) {
      point('p')
      expect(html).toHaveAttribute('data-cursor', 'rocket')
      leave()
      expect(html).not.toHaveAttribute('data-cursor')
    }
  })

  test('it blocks nothing: no event is prevented, stopped or captured', () => {
    const spies = [
      vi.spyOn(Event.prototype, 'preventDefault'),
      vi.spyOn(Event.prototype, 'stopPropagation'),
      vi.spyOn(Event.prototype, 'stopImmediatePropagation'),
    ]
    const button = document.querySelector('button')!
    button.focus()
    point('b')
    point('b', 'pointerdown')
    // The press was handled: the docked rocket left its stamp.
    expect(layer()).toHaveAttribute('data-dock')
    expect(rise).toHaveBeenCalled()
    point('p')
    point('p', 'pointerout')
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    }
    expect(button).toHaveFocus()
  })

  test('while the 3D loads the system pointer stays, then the rocket comes by itself', async () => {
    under.mockReturnValue(document.querySelector('p'))
    modeStore().setState({ universe: 'loading' })
    point('p')
    expect(html).not.toHaveAttribute('data-cursor')
    modeStore().setState({ universe: 'ready' })
    await waitFor(() => expect(html).toHaveAttribute('data-cursor', 'rocket'))
  })

  test('after an error the system pointer is back, and stays when the page changes', () => {
    cursor.stop()
    vi.useFakeTimers()
    const failed = vi.fn((event: Event) => event.preventDefault())
    window.addEventListener('error', failed)
    try {
      const text = document.querySelector('p')!
      under.mockReturnValue(text)
      cursor = startCursor()
      vi.runAllTimers()
      point('input')
      text.closest = () => {
        throw new Error('no')
      }
      point('p')
      expect(failed).toHaveBeenCalledOnce()
      expect(layer()).toBeNull()
      Reflect.deleteProperty(text, 'closest')
      // The gate still holds it, and asks on every page.
      cursor.again()
      vi.runAllTimers()
      expect(html).not.toHaveAttribute('data-cursor')
    } finally {
      window.removeEventListener('error', failed)
      vi.useRealTimers()
    }
  })

  test("the browser's menu has the system pointer, unless the page keeps it from opening", () => {
    point('p')
    const keep = (event: Event) => event.preventDefault()
    document.addEventListener('contextmenu', keep)
    point('p', 'contextmenu')
    expect(html).toHaveAttribute('data-cursor', 'rocket')
    document.removeEventListener('contextmenu', keep)
    point('p', 'contextmenu')
    expect(html).not.toHaveAttribute('data-cursor')
  })

  test('a dialog that opens is noticed at once, with a look already waiting', () => {
    point('p')
    cursor.again()
    // Without popovers, as here, the rocket can't be lifted above it.
    const dialog = document.createElement('dialog')
    dialog.setAttribute('open', '')
    document.body.append(dialog)
    dialog.dispatchEvent(new Event('toggle'))
    expect(html).not.toHaveAttribute('data-cursor')
  })

  test('once it has settled, looking again asks for no frame (FR-022)', () => {
    cursor.stop()
    vi.useFakeTimers()
    try {
      under.mockReturnValue(document.querySelector('p'))
      cursor = startCursor()
      point('p')
      vi.advanceTimersByTime(5000)
      const frames = vi.spyOn(window, 'requestAnimationFrame')
      const looks = under.mock.calls.length
      cursor.again()
      vi.advanceTimersByTime(1000)
      expect(under.mock.calls.length).toBeGreaterThan(looks)
      expect(frames).not.toHaveBeenCalled()
      frames.mockRestore()
    } finally {
      vi.useRealTimers()
    }
  })

  describe('leaving with the launch (D-132)', () => {
    const facts = () => pointerStore().getState()
    const shown = () => html.dataset.cursor ?? 'system'
    afterEach(() => facts().stop())

    test('it hands over its place and angle, and hides in the same step', () => {
      point('b')
      expect(facts().leave()).toEqual({ x: 40, y: 30, angle: motion.cursor.rest })
      expect(shown()).toBe('none')
      // It has left: there is nothing to hand over twice.
      expect(facts().leave()).toBeNull()
    })

    test('there is nothing to hand over when it is not showing', () => {
      expect(facts().leave()).toBeNull()
      point('input')
      expect(facts().leave()).toBeNull()
      point('p')
      point('p', 'pointerdown', { pointerType: 'touch' })
      expect(facts().leave()).toBeNull()
      point('p')
      cursor.stop()
      expect(facts().leave()).toBeNull()
    })

    test('when it fails while leaving, Launch goes on without it (FR-007)', () => {
      vi.useFakeTimers()
      try {
        point('b')
        const broken = vi.spyOn(layer()!, 'removeAttribute').mockImplementation(() => {
          throw new Error('no')
        })
        const toggled = vi.spyOn(layer()!, 'toggleAttribute').mockImplementation(() => {
          throw new Error('no')
        })
        expect(facts().leave()).toBeNull()
        expect(shown()).toBe('system')
        expect(layer()).toBeNull()
        expect(() => vi.runAllTimers()).toThrow('no')
        broken.mockRestore()
        toggled.mockRestore()
      } finally {
        vi.useRealTimers()
      }
    })

    test('it comes back with the mouse, not with a page that changes under it', () => {
      point('b')
      facts().leave()
      facts().tell({ ship: true, warp: true })
      // The browser sends a movement when the page changes under a still mouse.
      point('p')
      expect(shown()).toBe('none')
      point('p', 'pointermove', { clientX: 41 })
      expect(shown()).toBe('mark')
    })

    test.each([
      ['the 3D fails', () => facts().stop()],
      ['a Back ends in the hero', () => facts().tell({ ship: false, warp: false })],
    ])('when %s it is back at the mouse', (_, end) => {
      point('b')
      facts().leave()
      facts().tell({ ship: true, warp: true })
      expect(shown()).toBe('none')
      end()
      expect(shown()).toBe('rocket')
    })
  })

  describe('in space (FR-013 to FR-015)', () => {
    const facts = () => pointerStore().getState()
    const shown = () => html.dataset.cursor ?? 'system'
    const stamps = () => rise.mock.calls.length
    beforeEach(() => {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div id="flight-area"></div><div class="flight-bar"><button class="flight-home">Home</button><button id="auto">Autopilot</button><button id="plain">plain view</button></div>',
      )
      const box = (id: string, left: number) =>
        vi
          .spyOn(document.getElementById(id)!, 'getBoundingClientRect')
          .mockReturnValue(new DOMRect(left, 10, 80, 44))
      box('auto', 600)
      box('plain', 800)
      facts().tell({ ship: true })
    })
    afterEach(() => {
      facts().stop()
      resetTerminalStore()
    })

    test('the bar is measured again while it may still be drawn', async () => {
      const auto = document.getElementById('auto')!
      const bar = auto.parentElement!
      bar.remove()
      facts().look()
      await new Promise((resolve) => setTimeout(resolve, 20))
      document.body.append(bar)
      point('#flight-area', 'pointermove', { clientX: 740, clientY: 30 })
      expect(shown()).toBe('mark')
      under.mockReturnValue(document.getElementById('flight-area'))
      await waitFor(() => expect(shown()).toBe('rocket'))
    })

    test('the mark over the sky, the rocket over the controls and between them', async () => {
      // The bar has been measured.
      await new Promise((resolve) => setTimeout(resolve, 20))
      point('#flight-area')
      expect(shown()).toBe('mark')
      point('#auto', 'pointermove', { clientX: 640, clientY: 30 })
      expect(shown()).toBe('rocket')
      expect(layer()).toHaveAttribute('data-dock')
      // The gap between two buttons is the sky's own element, but level with the bar.
      point('#flight-area', 'pointermove', { clientX: 740, clientY: 30 })
      expect(shown()).toBe('rocket')
      expect(layer()).not.toHaveAttribute('data-dock')
      point('#flight-area', 'pointermove', { clientX: 400, clientY: 30 })
      expect(shown()).toBe('mark')
      point('#flight-area', 'pointermove', { clientX: 740, clientY: 90 })
      expect(shown()).toBe('mark')
    })

    test('it follows the flight with a still mouse: the reticle, and the ship out of sight', () => {
      point('#flight-area')
      facts().tell({ reticle: true })
      expect(shown()).toBe('none')
      facts().tell({ reticle: false })
      expect(shown()).toBe('mark')
      facts().tell({ ship: false })
      expect(shown()).toBe('rocket')
    })

    test('the 3D stops, with the pointer over it: the rocket again', () => {
      facts().tell({ warp: true })
      point('p')
      expect(shown()).toBe('mark')
      facts().stop()
      expect(shown()).toBe('rocket')
    })

    test('a warp covers the page, but not a terminal opened over it', () => {
      facts().tell({ warp: true })
      point('b')
      expect(shown()).toBe('mark')
      act(() => terminalStore().setState({ phase: 'open', paused: true }))
      point('b')
      expect(shown()).toBe('rocket')
      expect(layer()).toHaveAttribute('data-dock')
    })

    test('a hold on the sky steers: the mark stays wherever it goes', () => {
      point('#flight-area')
      point('#flight-area', 'pointerdown', { button: 0, buttons: 1 })
      point('b', 'pointermove', { buttons: 1 })
      expect(shown()).toBe('mark')
      point('#flight-area', 'pointermove', { clientX: 740, clientY: 30, buttons: 1 })
      expect(shown()).toBe('mark')
      point('#flight-area', 'pointerup')
      point('b')
      expect(shown()).toBe('rocket')
    })

    test('a hold that starts on a place steers too, and a terminal ends the mark', () => {
      point('#flight-area')
      facts().tell({ reticle: true })
      point('#flight-area', 'pointerdown', { button: 0, buttons: 1 })
      facts().tell({ reticle: false })
      point('#flight-area', 'pointermove', { clientX: 740, clientY: 30, buttons: 1 })
      expect(shown()).toBe('mark')
      act(() => terminalStore().setState({ phase: 'open', paused: true }))
      point('b', 'pointermove', { buttons: 1 })
      expect(shown()).toBe('rocket')
    })

    test('a release nobody heard: the next movement without the button ends the hold', () => {
      point('#flight-area')
      point('#flight-area', 'pointerdown', { button: 0, buttons: 1 })
      point('b')
      expect(shown()).toBe('rocket')
    })

    test('the bar is not measured for the reticle, which follows the mouse (FR-022)', async () => {
      point('#flight-area')
      cursor.stop()
      vi.useFakeTimers()
      try {
        cursor = startCursor()
        facts().look()
        vi.advanceTimersByTime(2000)
        const measured = vi.mocked(document.getElementById('auto')!.getBoundingClientRect)
        const before = measured.mock.calls.length
        expect(before).toBeGreaterThan(0)
        facts().tell({ reticle: true })
        vi.advanceTimersByTime(2000)
        expect(measured.mock.calls.length).toBe(before)
        facts().look()
        vi.advanceTimersByTime(2000)
        expect(measured.mock.calls.length).toBeGreaterThan(before)
      } finally {
        vi.useRealTimers()
      }
    })

    test("an error in the pointer never reaches the 3D's frame", () => {
      vi.useFakeTimers()
      const broken = vi.spyOn(terminalStore(), 'getState').mockImplementation(() => {
        throw new Error('no')
      })
      try {
        point('#flight-area')
        facts().tell({ warp: true })
        expect(layer()).toBeNull()
        expect(shown()).toBe('system')
        expect(() => vi.advanceTimersByTime(1)).toThrow('no')
      } finally {
        broken.mockRestore()
        vi.useRealTimers()
      }
    })

    test('no stamp on the sky, only where something can be pressed', () => {
      point('#flight-area')
      const before = stamps()
      point('#flight-area', 'pointerdown')
      point('#flight-area', 'pointerup')
      expect(stamps()).toBe(before)
      point('b')
      point('b', 'pointerdown')
      expect(stamps()).toBeGreaterThan(before)
    })

    test('a card that opens under a still mouse is noticed', async () => {
      point('#flight-area')
      expect(shown()).toBe('mark')
      under.mockReturnValue(document.querySelector('b'))
      facts().look()
      await waitFor(() => expect(shown()).toBe('rocket'))
      expect(layer()).toHaveAttribute('data-dock')
    })

    test('a hole stretches the rocket over the sky and the hero, not over a card or a control', async () => {
      // What a later look finds is what the mouse is over.
      const over = (selector: string) => {
        under.mockReturnValue(document.querySelector(selector))
        point(selector)
      }
      const width = () =>
        /scale\(([\d.]+)/.exec(layer()!.querySelector<HTMLElement>('.cursor-ship')!.style.transform)
      facts().tell({ ship: false, hole: { x: 60, y: 30, reach: 400 } })
      over('#flight-area')
      await waitFor(() => expect(Number(width()![1])).toBeGreaterThan(1.5))
      for (const place of ['p', 'b']) {
        over(place)
        await waitFor(() => expect(Number(width()![1])).toBeLessThan(1.05))
        over('#flight-area')
        await waitFor(() => expect(Number(width()![1])).toBeGreaterThan(1.5))
      }
    })
  })

  test('if starting it fails halfway, nothing stays behind', () => {
    cursor.stop()
    const follow = vi.spyOn(modeStore(), 'subscribe').mockImplementation(() => {
      throw new Error('no')
    })
    expect(() => startCursor()).toThrow('no')
    follow.mockRestore()
    expect(layer()).toBeNull()
    point('p')
    expect(html).not.toHaveAttribute('data-cursor')
  })

  test('stopping it removes everything', () => {
    point('p')
    cursor.stop()
    expect(layer()).toBeNull()
    expect(html).not.toHaveAttribute('data-cursor')
    point('p')
    expect(html).not.toHaveAttribute('data-cursor')
  })
})
