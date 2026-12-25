// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { BOOT_SCRIPT, MOTION_KEY } from '../../src/plain/boot-script.ts'
import { VIEW_KEY } from '../../src/state/view-choice.ts'

// research R4 step 1: the provisional data-view before first paint (D-062).
const html = document.documentElement
const win = window as unknown as Record<string, unknown>

interface Setup {
  path?: string
  view?: string | null
  webgl2?: boolean
  connection?: { saveData?: boolean; effectiveType?: string }
  blocked?: boolean
}

function run({ path = '/', view = null, webgl2 = true, connection, blocked }: Setup) {
  window.history.replaceState({}, '', path)
  if (view) localStorage.setItem(VIEW_KEY, view)
  if (webgl2) win.WebGL2RenderingContext = function WebGL2RenderingContext() {}
  else delete win.WebGL2RenderingContext
  Object.defineProperty(navigator, 'connection', { value: connection, configurable: true })
  if (blocked)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
  new Function(BOOT_SCRIPT)()
  return html.getAttribute('data-view')
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  for (const name of ['data-view', 'data-js', 'data-motion', 'data-touched'])
    html.removeAttribute(name)
  delete win.WebGL2RenderingContext
})

describe('boot script: provisional data-view (research R4)', () => {
  test('home page, WebGL2, no choice, fast connection → universe', () => {
    expect(run({})).toBe('universe')
  })

  test('plain view remembered → plain', () => {
    expect(run({ view: 'plain' })).toBe('plain')
  })

  test('any page but the home page → plain', () => {
    expect(run({ path: '/about' })).toBe('plain')
    expect(run({ path: '/projects/project-1', view: 'universe' })).toBe('plain')
  })

  test('no WebGL2 → plain', () => {
    expect(run({ webgl2: false })).toBe('plain')
  })

  test('data saver or a 2G connection → plain, unless the universe was chosen (D-059)', () => {
    expect(run({ connection: { saveData: true } })).toBe('plain')
    expect(run({ connection: { effectiveType: 'slow-2g' } })).toBe('plain')
    expect(run({ connection: { effectiveType: '2g' } })).toBe('plain')
    expect(run({ connection: { effectiveType: '3g' } })).toBe('universe')
    expect(run({ connection: { saveData: true }, view: 'universe' })).toBe('universe')
  })

  test('blocked storage counts as no choice, with no error', () => {
    expect(run({ blocked: true })).toBe('universe')
  })
})

describe('boot script: data-touched (feature 004, data-model.md › Arrival)', () => {
  test.each(['scroll', 'pointerdown', 'keydown'])('the first %s marks the page', (type) => {
    run({ path: '/about' })
    const before = html.outerHTML
    expect(html.hasAttribute('data-touched')).toBe(false)
    window.dispatchEvent(new Event(type))
    expect(html.hasAttribute('data-touched')).toBe(true)
    html.removeAttribute('data-touched')
    expect(html.outerHTML).toBe(before)
  })

  test('a move of the mouse does not count', () => {
    run({ path: '/about' })
    window.dispatchEvent(new Event('pointermove'))
    expect(html.hasAttribute('data-touched')).toBe(false)
  })
})

describe('boot script: feature 01 behaviour unchanged', () => {
  test('sets data-js, and data-motion from a saved "always reduce"', () => {
    localStorage.setItem(MOTION_KEY, 'reduce')
    run({})
    expect(html.hasAttribute('data-js')).toBe(true)
    expect(html.getAttribute('data-motion')).toBe('reduce')
  })

  test('no saved motion choice → no data-motion', () => {
    run({})
    expect(html.hasAttribute('data-motion')).toBe(false)
  })
})
