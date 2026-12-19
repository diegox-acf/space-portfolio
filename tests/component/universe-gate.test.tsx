import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { UniverseGate } from '../../src/plain/universe-gate.tsx'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import type { Capability } from '../../src/state/tier.ts'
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
    render(<UniverseGate check={check} />)
    await waitFor(() => expect(html.dataset.universe).toBe('loading'))
    expect(check).toHaveBeenCalledOnce()
    expect(modeStore().getState()).toMatchObject({ tier: 'high', view: 'universe', canEnter: true })
    expect(html.dataset.view).toBe('universe')
  })

  test('another page → stays plain and offers "Enter the universe" (FR-003)', async () => {
    at('/about', 'plain')
    render(<UniverseGate check={device()} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    expect(html.dataset).toMatchObject({ view: 'plain', universe: 'off' })
  })

  test('plain view remembered → no device check at all; WebGL2 decides the offer (FR-021)', async () => {
    at('/', 'plain')
    localStorage.setItem(VIEW_KEY, 'plain')
    const check = device()
    render(<UniverseGate check={check} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    expect(check).not.toHaveBeenCalled()
    expect(html.dataset.universe).toBe('off')
  })

  test('plain view remembered without WebGL2 → no offer', async () => {
    delete win.WebGL2RenderingContext
    at('/', 'plain')
    localStorage.setItem(VIEW_KEY, 'plain')
    render(<UniverseGate check={device()} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(false))
  })

  test('a device that cannot run it → plain, no offer', async () => {
    at('/')
    render(<UniverseGate check={device({ gpuTier: 0 })} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(false))
    expect(html.dataset).toMatchObject({ view: 'plain', universe: 'off' })
  })

  test('data saver with no choice → offer; with the universe remembered → start, one tier lower (D-059)', async () => {
    at('/')
    render(<UniverseGate check={device({ saveData: true, slow: true })} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(true))
    expect(html.dataset.universe).toBe('off')
    cleanup()

    resetModeStore()
    at('/')
    localStorage.setItem(VIEW_KEY, 'universe')
    render(<UniverseGate check={device({ saveData: true, slow: true })} />)
    await waitFor(() => expect(html.dataset.universe).toBe('loading'))
    expect(modeStore().getState().tier).toBe('medium')
  })

  test('a device check that throws → plain, no offer, no error', async () => {
    at('/')
    render(<UniverseGate check={vi.fn(async () => Promise.reject(new Error('boom')))} />)
    await waitFor(() => expect(modeStore().getState().canEnter).toBe(false))
  })
})
