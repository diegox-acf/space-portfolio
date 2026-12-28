// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { barsOf, lookFor, underOf, type LookState, type Under } from '../../src/cursor/look.ts'

// data-model.md › Pointer look: the first rule that applies wins. Rule 1's switch, forced colours and
// device are the gate's (ship-cursor.test.tsx): then this code doesn't run at all.
const over = (under: Under, change: Partial<LookState> = {}): LookState => ({
  loading: false,
  inside: true,
  covered: false,
  under,
  ...change,
})
const EVERYWHERE: Under[] = ['text', 'browser', 'control', 'sky', 'hero', 'page']

describe('lookFor', () => {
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
