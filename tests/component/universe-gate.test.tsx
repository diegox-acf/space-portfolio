import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { UniverseGate } from '../../src/plain/universe-gate.tsx'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import type { Capability } from '../../src/state/tier.ts'
import type { UniverseProps } from '../../src/state/universe-types.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'

// FR-001, FR-002, FR-021; data-model.md › Start decision with a mocked device check.
const html = document.documentElement
const win = window as unknown as Record<string, unknown>
const laptop: Capability = {
  webgl2: true,
  gpuTier: 3,
  isMobile: false,
  saveData: false,
  slow: false,
  reducedMotion: false,
  coarsePointer: false,
}
const device = (change: Partial<Capability> = {}) => vi.fn(async () => ({ ...laptop, ...change }))
/** A download that never finishes: these tests stop at the start decision. */
const hold = () => new Promise<never>(() => {})

// The gate reads the route from Next's router; outside it, follow the test's address.
vi.mock('next/navigation', () => ({ usePathname: () => window.location.pathname }))

function at(path: string, view: 'plain' | 'universe' = 'universe') {
  window.history.replaceState({}, '', path)
  html.setAttribute('data-view', view)
}

beforeEach(() => {
  win.WebGL2RenderingContext = function WebGL2RenderingContext() {}
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  resetModeStore()
})
afterEach(() => {
  cleanup()
  delete win.WebGL2RenderingContext
  for (const name of ['data-view', 'data-universe']) html.removeAttribute(name)
})

describe('UniverseGate', () => {
  test('home page, capable laptop, no choice → starts with the device tier', async () => {
    at('/')
    const check = device()
    render(<UniverseGate check={check} load={hold} />)
    await waitFor(() => expect(html.dataset.universe).toBe('loading'))
    expect(check).toHaveBeenCalledOnce()
    expect(modeStore().getState()).toMatchObject({ tier: 'high', view: 'universe', canEnter: true })
    expect(html.dataset.view).toBe('universe')
  })

  // FR-004: two frames can pass before the first one is on screen, so the browser's own report counts.
  describe('where the browser reports its first paint', () => {
    let report: (name: string) => void
    beforeEach(() => {
      vi.stubGlobal(
        'PerformanceObserver',
        class {
          static supportedEntryTypes = ['paint']
          constructor(callback: (list: { getEntriesByName: (n: string) => object[] }) => void) {
            report = (name) => callback({ getEntriesByName: (n) => (n === name ? [{ name }] : []) })
          }
          observe() {}
          disconnect() {
            report = () => {}
          }
        },
      )
    })
    afterEach(() => vi.unstubAllGlobals())
    const later = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)))

    test('nothing loads until the page’s text is on screen', async () => {
      at('/')
      const check = device()
      render(<UniverseGate check={check} load={hold} />)
      await later(150)
      act(() => report('first-paint'))
      await later(50)
      expect(check).not.toHaveBeenCalled()
      act(() => report('first-contentful-paint'))
      await waitFor(() => expect(check).toHaveBeenCalledOnce())
    })

    test('a report that never comes does not hold the universe back', async () => {
      at('/')
      const check = device()
      render(<UniverseGate check={check} load={hold} />)
      await waitFor(() => expect(check).toHaveBeenCalledOnce(), { timeout: 3000 })
    })

    test('nothing starts after leaving', async () => {
      at('/')
      const check = device()
      const { unmount } = render(<UniverseGate check={check} load={hold} />)
      await later(50)
      unmount()
      report('first-contentful-paint')
      await later(1400)
      expect(check).not.toHaveBeenCalled()
    })
  })

  test('another page → stays plain and offers "Enter the universe" (FR-003)', async () => {
    at('/about', 'plain')
    render(<UniverseGate check={device()} load={hold} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    expect(html.dataset).toMatchObject({ view: 'plain', universe: 'off' })
  })

  test('plain view remembered → no device check at all; WebGL2 decides the offer (FR-021)', async () => {
    at('/', 'plain')
    localStorage.setItem(VIEW_KEY, 'plain')
    const check = device()
    render(<UniverseGate check={check} load={hold} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    expect(check).not.toHaveBeenCalled()
    expect(html.dataset.universe).toBe('off')
  })

  test('plain view remembered without WebGL2 → no offer', async () => {
    delete win.WebGL2RenderingContext
    at('/', 'plain')
    localStorage.setItem(VIEW_KEY, 'plain')
    render(<UniverseGate check={device()} load={hold} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(false))
  })

  test('a device that cannot run it → plain, no offer', async () => {
    at('/')
    render(<UniverseGate check={device({ gpuTier: 0 })} load={hold} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(false))
    expect(html.dataset).toMatchObject({ view: 'plain', universe: 'off' })
  })

  test('data saver with no choice → offer; with the universe remembered → start, one tier lower (D-059)', async () => {
    at('/')
    render(<UniverseGate check={device({ saveData: true, slow: true })} load={hold} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    expect(html.dataset.universe).toBe('off')
    cleanup()

    resetModeStore()
    at('/')
    localStorage.setItem(VIEW_KEY, 'universe')
    render(<UniverseGate check={device({ saveData: true, slow: true })} load={hold} />)
    await waitFor(() => expect(html.dataset.universe).toBe('loading'))
    expect(modeStore().getState().tier).toBe('medium')
  })

  // The device-check file failing to download is a failed download, not a device without WebGL2.
  test('a device check that throws → plain, offered again where WebGL2 exists', async () => {
    at('/')
    render(
      <UniverseGate check={vi.fn(async () => Promise.reject(new Error('boom')))} load={hold} />,
    )
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    expect(modeStore().getState()).toMatchObject({ view: 'plain', universe: 'off' })
  })

  test('a device check that throws without WebGL2 → plain, no offer', async () => {
    delete win.WebGL2RenderingContext
    at('/')
    render(
      <UniverseGate check={vi.fn(async () => Promise.reject(new Error('boom')))} load={hold} />,
    )
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(false))
  })

  test('a device check that throws after "Enter the universe" → failed, with try again', async () => {
    at('/')
    const check = vi.fn(async (): Promise<Capability> => Promise.reject(new Error('boom')))
    render(<UniverseGate check={check} load={hold} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    act(() => modeStore().getState().enter())
    await waitFor(() => expect(modeStore().getState().universe).toBe('failed'))
    // The failed check isn't kept: it runs again.
    expect(check).toHaveBeenCalledTimes(2)
  })
})

// T026: the gate runs the loader while the universe is loading (research R5).
describe('UniverseGate loading', () => {
  test('forwards progress, mounts the scene, and its first frame makes the universe ready', async () => {
    at('/')
    function Scene({ tier, onFirstFrame }: UniverseProps) {
      return (
        <button type="button" onClick={onFirstFrame}>
          scene {tier}
        </button>
      )
    }
    const load = vi.fn(async ({ onProgress }: { onProgress: (p: never) => void }) => {
      onProgress({ manifest: 'listed', bytesRead: 40, bytesTotal: 100, codeLoaded: false } as never)
      return { Universe: Scene }
    })
    render(<UniverseGate check={device()} load={load} />)
    // The layer is aria-hidden (the canvas is decoration), so find the stand-in by its text.
    const scene = await screen.findByText('scene high')
    expect(modeStore().getState().progress).toMatchObject({ bytesRead: 40, bytesTotal: 100 })
    act(() => scene.click())
    // Ready follows the loading screen's stamp (D-072).
    await waitFor(() => expect(html.dataset.universe).toBe('ready'))
  })

  test('a switch to plain view while loading aborts the download and mounts nothing', async () => {
    at('/')
    let signal: AbortSignal | undefined
    let finish: (module: { Universe: () => null }) => void = () => {}
    const load = vi.fn(
      (options: { signal: AbortSignal }) =>
        new Promise<{ Universe: () => null }>((resolve) => {
          signal = options.signal
          finish = resolve
        }),
    )
    const { container } = render(<UniverseGate check={device()} load={load} />)
    await waitFor(() => expect(load).toHaveBeenCalledOnce())
    act(() => modeStore().getState().pickPlain())
    expect(signal?.aborted).toBe(true)
    await act(async () => finish({ Universe: () => null }))
    expect(container.querySelector('.universe-layer')).toBeNull()
    expect(html.dataset).toMatchObject({ view: 'plain', universe: 'off' })
  })

  test('a failed download fails the universe: plain view with the notice (FR-024)', async () => {
    at('/')
    const load = vi.fn(async () => Promise.reject(new Error('Universe: /x.js answered 404')))
    render(<UniverseGate check={device()} load={load} />)
    await waitFor(() => expect(html.dataset.universe).toBe('failed'))
    expect(modeStore().getState().view).toBe('plain')
  })

  test('"try again" after a failure checks and downloads again', async () => {
    at('/')
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Universe: /x.js answered 500'))
      .mockImplementation(hold)
    render(<UniverseGate check={device()} load={load} />)
    await waitFor(() => expect(html.dataset.universe).toBe('failed'))
    act(() => modeStore().getState().tryAgain())
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    expect(html.dataset.universe).toBe('loading')
  })

  test('off the home page the scene waits to mount until its first frame; then it stays mounted', async () => {
    at('/')
    function Scene({ onFirstFrame }: UniverseProps) {
      return (
        <button type="button" onClick={onFirstFrame}>
          scene
        </button>
      )
    }
    const { container, rerender } = render(
      <UniverseGate check={device()} load={async () => ({ Universe: Scene })} />,
    )
    await screen.findByText('scene')
    window.history.replaceState({}, '', '/about')
    rerender(<UniverseGate check={device()} load={async () => ({ Universe: Scene })} />)
    expect(container.querySelector('.universe-layer')).toBeNull()
    window.history.replaceState({}, '', '/')
    rerender(<UniverseGate check={device()} load={async () => ({ Universe: Scene })} />)
    act(() => screen.getByText('scene').click())
    await waitFor(() => expect(html.dataset.universe).toBe('ready'))
    window.history.replaceState({}, '', '/about')
    rerender(<UniverseGate check={device()} load={async () => ({ Universe: Scene })} />)
    expect(container.querySelector('.universe-layer')).toHaveAttribute('hidden')
  })
})

// Feature 004: a shared link to a place (contracts/routes.md rules 21 to 24, › The page wins).
describe('arriving by address', () => {
  const places = ['/about']
  const state = () => modeStore().getState()
  const layer = () => document.querySelector<HTMLElement>('.universe-layer')
  let ready: (() => void) | undefined
  function Scene({ onFirstFrame }: UniverseProps) {
    ready = onFirstFrame
    return <canvas />
  }
  const load = vi.fn(async (_options: { arriving: boolean }) => ({ Universe: Scene }))
  const open = (path: string) => {
    at(path, 'plain')
    render(<UniverseGate places={places} check={device()} load={load} />)
  }
  beforeEach(() => load.mockClear())
  afterEach(() => {
    vi.useRealTimers()
    html.removeAttribute('data-touched')
  })

  test('the layer waits behind the page with its real size, and the page stays plain', async () => {
    open('/about')
    await waitFor(() => expect(layer()).not.toBeNull())
    expect(load).toHaveBeenCalledWith(expect.objectContaining({ arriving: true }))
    expect(layer()).toHaveAttribute('data-arriving')
    expect(layer()).toHaveAttribute('data-scene', 'system')
    expect(layer()).not.toHaveAttribute('hidden')
    expect(html.dataset.view).toBe('plain')
    act(() => ready!())
    // No stamp to wait for: ready at once, and still plain until the print-in.
    expect(state()).toMatchObject({ universe: 'ready', view: 'plain' })
  })

  test('the sky arrives on the hill, without the System’s files (feature 009, K6)', async () => {
    open('/sky')
    await waitFor(() => expect(layer()).not.toBeNull())
    expect(state().arrival).toEqual({ path: '/sky', by: 'address' })
    expect(load).toHaveBeenCalledWith(expect.objectContaining({ arriving: false }))
    expect(layer()).toHaveAttribute('data-scene', 'observatory')
    expect(layer()).toHaveAttribute('data-sky')
    expect(layer()).toHaveAttribute('data-arriving')
  })

  test('the map arrives too; a page that is no place only offers', async () => {
    open('/system')
    await waitFor(() => expect(state().arrival?.path).toBe('/system'))
    cleanup()
    resetModeStore()
    open('/colophon')
    await waitFor(() => expect(state().canEnter).toBe(true))
    expect(state()).toMatchObject({ universe: 'off', arrival: null })
  })

  test('a scroll, press or key before the print-in: the page stays, and the scene goes', async () => {
    open('/about')
    await waitFor(() => expect(layer()).not.toBeNull())
    act(() => html.setAttribute('data-touched', ''))
    await waitFor(() => expect(state().universe).toBe('off'))
    expect(state()).toMatchObject({ arrival: null, canEnter: true, view: 'plain' })
    expect(layer()).toBeNull()
  })

  test('already touched when the decision runs: nothing is downloaded', async () => {
    html.setAttribute('data-touched', '')
    open('/about')
    await waitFor(() => expect(state().canEnter).toBe(true))
    expect(load).not.toHaveBeenCalled()
  })

  // Feature 011, not-found.md N1 to N3: the page of a wrong address carries a mark.
  describe('at a wrong address', () => {
    const openLost = (referrer = '') => {
      vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer)
      at('/projects/nope', 'plain')
      render(
        <>
          <main data-lost="" />
          <UniverseGate places={places} check={device()} load={load} />
        </>,
      )
    }
    afterEach(() => vi.restoreAllMocks())

    test('it arrives like a place, with the System behind the page (N1)', async () => {
      openLost('https://search.example/')
      await waitFor(() => expect(layer()).not.toBeNull())
      expect(state()).toMatchObject({
        arrival: { path: '/projects/nope', by: 'address' },
        view: 'plain',
      })
      expect(load).toHaveBeenCalledWith(expect.objectContaining({ arriving: true }))
      expect(layer()).toHaveAttribute('data-scene', 'system')
    })

    test('followed from a page of this site: plain, with the offer (N3)', async () => {
      openLost(`${window.location.origin}/about`)
      await waitFor(() => expect(state().canEnter).toBe(true))
      expect(state()).toMatchObject({ universe: 'off', arrival: null })
      expect(load).not.toHaveBeenCalled()
    })

    test('plain view remembered: nothing is asked for (N2)', async () => {
      localStorage.setItem(VIEW_KEY, 'plain')
      openLost()
      await waitFor(() => expect(state().canEnter).toBe(true))
      expect(load).not.toHaveBeenCalled()
    })
  })

  test('asked for with the button, a scroll does not stop it', async () => {
    html.setAttribute('data-touched', '')
    open('/about')
    await waitFor(() => expect(state().canEnter).toBe(true))
    act(() => state().enter('/about'))
    await waitFor(() => expect(layer()).not.toBeNull())
    expect(state().arrival).toEqual({ path: '/about', by: 'button' })
  })
})
