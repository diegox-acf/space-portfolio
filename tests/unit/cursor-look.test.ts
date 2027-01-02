// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  barBoxes,
  barsOf,
  lookFor,
  underOf,
  type LookState,
  type Under,
  within,
} from '../../src/cursor/look.ts'

// data-model.md › Pointer look: the first rule that applies wins. Rule 1's switch, forced colours and
// device are the gate's (ship-cursor.test.tsx): then this code doesn't run at all.
const over = (under: Under, change: Partial<LookState> = {}): LookState => ({
  loading: false,
  inside: true,
  covered: false,
  left: false,
  ship: false,
  reticle: false,
  level: false,
  under,
  ...change,
})
const EVERYWHERE: Under[] = ['text', 'browser', 'control', 'sky', 'hero', 'page']

describe('lookFor', () => {
  test('after it left with the launch there is no pointer, but never no caret or no way back (rule 5)', () => {
    for (const under of ['control', 'sky', 'hero', 'page'] as const) {
      expect(lookFor(over(under, { left: true })), under).toBe('none')
      expect(lookFor(over(under, { left: true, ship: true })), under).toBe('none')
      expect(lookFor(over(under, { left: true, inside: false })), under).toBe('system')
    }
    expect(lookFor(over('text', { left: true }))).toBe('system')
  })

  test('the rocket over the page, a control, the hero and the sky (rule 8)', () => {
    for (const under of ['page', 'control', 'hero', 'sky'] as const)
      expect(lookFor(over(under)), under).toBe('rocket')
  })

  test('rule 1: the system pointer while anything loads, wherever it is', () => {
    for (const under of EVERYWHERE) expect(lookFor(over(under, { loading: true }))).toBe('system')
  })

  test('rule 2: the system pointer before the first movement, outside, and after a touch', () => {
    for (const under of EVERYWHERE) expect(lookFor(over(under, { inside: false }))).toBe('system')
  })

  test('rule 6: over a destination only the reticle, also level with the bar', () => {
    const flying = { ship: true, reticle: true }
    expect(lookFor(over('sky', flying))).toBe('none')
    expect(lookFor(over('sky', { ...flying, level: true }))).toBe('none')
    // The reticle is a frame behind the mouse: what lies in front of the sky has the rocket already.
    for (const under of ['page', 'control', 'hero'] as const)
      expect(lookFor(over(under, flying)), under).toBe('rocket')
    expect(lookFor(over('text', flying))).toBe('system')
  })

  test('rule 7: the mark over the sky while the ship is in sight, not between the buttons', () => {
    expect(lookFor(over('sky', { ship: true }))).toBe('mark')
    expect(lookFor(over('sky', { ship: true, level: true }))).toBe('rocket')
    expect(lookFor(over('sky', { ship: false }))).toBe('rocket')
    for (const under of ['page', 'control'] as const)
      expect(lookFor(over(under, { ship: true })), under).toBe('rocket')
  })

  test("rule 3: the system pointer over a text field and the browser's own parts", () => {
    expect(lookFor(over('text'))).toBe('system')
    expect(lookFor(over('browser'))).toBe('system')
  })

  test('rule 4: the system pointer while a dialog covers the layer', () => {
    for (const under of EVERYWHERE) expect(lookFor(over(under, { covered: true }))).toBe('system')
  })
})

describe('underOf', () => {
  afterEach(() => document.body.replaceChildren())
  const at = (html: string, selector: string) => {
    document.body.innerHTML = html
    return underOf(document.querySelector(selector))
  }

  test.each([
    ['<a href="/about"><b>About</b></a>', 'b'],
    ['<button><svg><path /></svg></button>', 'path'],
    ['<details><summary>More</summary></details>', 'summary'],
    ['<label><input type="checkbox" role="switch" /><span>Ship cursor</span></label>', 'span'],
    ['<label><input type="checkbox" role="switch" /><span>Ship cursor</span></label>', 'input'],
    ['<div role="tab"><i></i></div>', 'i'],
    ['<div role="menuitem"></div>', 'div'],
    ['<input type="submit" />', 'input'],
    // The observatory on the landing page leads to the sky, as its sign does (D-169).
    ['<span class="sky-dome"></span>', 'span'],
  ])('%s is a control at %s', (html, selector) => expect(at(html, selector)).toBe('control'))

  test.each([
    ['<button disabled><b>Off</b></button>', 'b'],
    ['<button aria-disabled="true">Off</button>', 'button'],
    ['<fieldset disabled><button>Off</button></fieldset>', 'button'],
    ['<label><input type="checkbox" disabled /><span>Off</span></label>', 'span'],
    ['<a>No address</a>', 'a'],
    ['<p>Text</p>', 'p'],
  ])('%s is only the page at %s', (html, selector) => expect(at(html, selector)).toBe('page'))

  test.each([
    ['<input />', 'input'],
    ['<input type="email" />', 'input'],
    ['<input type="search" disabled />', 'input'],
    ['<textarea></textarea>', 'textarea'],
    ['<div contenteditable="true"><b>x</b></div>', 'b'],
    ['<label>Name <input type="text" /></label>', 'input'],
  ])('%s is a text field', (html, selector) => expect(at(html, selector)).toBe('text'))

  test.each([
    ['<select><option>1</option></select>', 'select'],
    ['<video controls></video>', 'video'],
    ['<iframe></iframe>', 'iframe'],
  ])('%s draws its own pointer', (html, selector) => expect(at(html, selector)).toBe('browser'))

  test('a video without controls is the page', () =>
    expect(at('<video></video>', 'video')).toBe('page'))

  test('the flight area is sky, the hero is the hero, and a control in them stays a control', () => {
    expect(at('<div id="flight-area"></div>', 'div')).toBe('sky')
    expect(at('<section class="hero"><p>x</p></section>', 'p')).toBe('hero')
    expect(at('<section class="hero"><button>Launch</button></section>', 'button')).toBe('control')
    // Its scene lies beside it in the document, and under the mouse between its words.
    expect(at('<div class="universe-scene"><canvas></canvas></div>', 'canvas')).toBe('hero')
  })

  test('nothing there is the page', () => expect(underOf(null)).toBe('page'))
})

describe("barsOf: where an element's own scrollbars start", () => {
  afterEach(() => vi.restoreAllMocks())
  /** A box at 100, 50 of 200 × 100 px with a 3 px border; `inner` is what the content has. */
  const box = (overflow: string, inner: { width: number; height: number }) => {
    const element = document.createElement('div')
    element.style.cssText = `overflow:${overflow};border:3px solid`
    document.body.append(element)
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 50, 200, 100))
    for (const [name, value] of Object.entries({
      clientLeft: 3,
      clientTop: 3,
      clientWidth: inner.width,
      clientHeight: inner.height,
    }))
      Object.defineProperty(element, name, { value })
    return element
  }

  test('a bar on the right, or at the bottom, 15 px wide', () => {
    expect(barsOf(box('auto', { width: 179, height: 94 }))).toEqual({
      right: 282,
      bottom: Infinity,
    })
    expect(barsOf(box('scroll', { width: 194, height: 79 }))).toEqual({
      right: Infinity,
      bottom: 132,
    })
  })

  test('its border alone is no bar', () =>
    expect(barsOf(box('auto', { width: 194, height: 94 }))).toEqual({
      right: Infinity,
      bottom: Infinity,
    }))

  test('what does not scroll, or nothing, has none', () => {
    expect(barsOf(box('visible', { width: 179, height: 94 }))).toBeNull()
    expect(barsOf(null)).toBeNull()
  })

  test("the page's own bar starts where its content ends", () => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1265)
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
    expect(barsOf(document.documentElement)).toEqual({ right: 1265, bottom: 800 })
  })
})

describe("barBoxes: the flight bar's buttons with the gaps between them", () => {
  afterEach(() => vi.restoreAllMocks())
  test('from Autopilot to the menu button; the Observatory button and the menu are not part of it', () => {
    document.body.innerHTML =
      '<div class="flight-bar"><button class="flight-home"></button><button class="flight-autopilot"></button><button></button><button></button><section class="menu"><button></button></section></div>'
    const boxes = [
      new DOMRect(12, 12, 120, 44),
      new DOMRect(700, 12, 90, 44),
      new DOMRect(800, 10, 90, 44),
      new DOMRect(900, 12, 100, 44),
      // In the open menu, which lies over the sky itself.
      new DOMRect(720, 70, 280, 400),
    ]
    document.querySelectorAll('button').forEach((button, i) => {
      vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(boxes[i]!)
    })
    expect(barBoxes()).toEqual([{ left: 700, top: 10, right: 1000, bottom: 56 }])
  })

  test('the warning at the black hole, which lets the mouse through, has one too', () => {
    for (const words of ['void-warning', 'land-prompt']) {
      document.body.innerHTML = `<p class="${words}"></p>`
      vi.spyOn(document.querySelector('p')!, 'getBoundingClientRect').mockReturnValue(
        new DOMRect(400, 70, 300, 40),
      )
      expect(within(barBoxes(), 500, 90), words).toBe(true)
      expect(within(barBoxes(), 500, 120), words).toBe(false)
    }
  })

  test('no bar on the page, or a hidden one, has no box', () => {
    document.body.innerHTML = ''
    expect(barBoxes()).toEqual([])
    document.body.innerHTML = '<div class="flight-bar"><button></button></div>'
    expect(barBoxes()).toEqual([])
  })
})
