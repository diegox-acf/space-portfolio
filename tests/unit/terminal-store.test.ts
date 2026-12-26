import { describe, expect, test, vi } from 'vitest'
import {
  createTerminalStore,
  mayOpen,
  type OpenInput,
  type Port,
} from '../../src/state/terminal-store.ts'

// data-model.md › Terminal state, › May it open?, › History step.
const make = (allowed = () => true) => {
  const store = createTerminalStore(allowed)
  const at = () => store.getState()
  return { store, at }
}
/** Opened with its files here. */
const opened = (allowed?: () => boolean) => {
  const made = make(allowed)
  made.at().toggle()
  made.at().filesHere()
  return made
}

describe('opening', () => {
  test('starts closed, with nothing waiting', () => {
    expect(make().at()).toMatchObject({
      phase: 'closed',
      paused: false,
      failed: false,
      stepped: false,
      port: null,
    })
  })

  test('the first press loads, then it is open, paused and has its history step', () => {
    const { at } = make()
    at().toggle()
    expect(at()).toMatchObject({ phase: 'loading', paused: false, stepped: false })
    at().filesHere()
    expect(at()).toMatchObject({ phase: 'open', paused: true, stepped: true })
  })

  test('later openings load nothing', () => {
    const { at } = opened()
    at().close()
    at().stepGone()
    at().gone()
    at().toggle()
    expect(at().phase).toBe('open')
  })

  test('a press that may not open does nothing and is forgotten', () => {
    let allowed = false
    const { at } = make(() => allowed)
    at().toggle()
    allowed = true
    expect(at().phase).toBe('closed')
  })

  test('a second press while loading cancels; the files are kept', () => {
    const { at } = make()
    at().toggle()
    at().toggle()
    at().filesHere()
    expect(at()).toMatchObject({ phase: 'closed', paused: false })
    at().toggle()
    expect(at().phase).toBe('open')
  })

  test('something started while the files loaded: it stays closed', () => {
    let allowed = true
    const { at } = make(() => allowed)
    at().toggle()
    allowed = false
    at().filesHere()
    expect(at()).toMatchObject({ phase: 'closed', failed: false, paused: false })
  })

  test('a failed load shows the notice until the next press, which tries again', () => {
    const { at } = make()
    at().toggle()
    at().loadFailed()
    expect(at()).toMatchObject({ phase: 'closed', failed: true })
    at().toggle()
    expect(at()).toMatchObject({ phase: 'loading', failed: false })
  })

  test('a load that fails after it was cancelled says nothing', () => {
    const { at } = make()
    at().toggle()
    at().toggle()
    at().loadFailed()
    expect(at().failed).toBe(false)
  })

  test('the notice can be dismissed', () => {
    const { at } = make()
    at().toggle()
    at().loadFailed()
    at().dismiss()
    expect(at().failed).toBe(false)
  })
})

describe('closing', () => {
  test('a normal close lets the world go on at once', () => {
    const { at } = opened()
    at().close()
    expect(at()).toMatchObject({ phase: 'closing', paused: false, stepped: true })
    at().stepGone()
    at().gone()
    expect(at()).toMatchObject({ phase: 'closed', paused: false, stepped: false })
  })

  test('a toggle while open closes', () => {
    const { at } = opened()
    at().toggle()
    expect(at().phase).toBe('closing')
  })

  test('closed by open, the world waits until the trip starts', () => {
    const { at } = opened()
    at().close({ travel: true })
    expect(at()).toMatchObject({ phase: 'closing', paused: true })
    at().stepGone()
    at().gone()
    expect(at()).toMatchObject({ phase: 'closed', paused: true })
    at().tripStarted()
    expect(at().paused).toBe(false)
  })

  test('nothing opens it while a trip is on its way', () => {
    const { at } = opened()
    at().close({ travel: true })
    at().toggle()
    at().stepGone()
    at().toggle()
    expect(at().phase).toBe('closing')
    at().gone()
    at().toggle()
    expect(at().phase).toBe('closed')
  })

  test('pressed again while closing, it opens once the old step is gone', () => {
    const { at } = opened()
    at().close()
    at().toggle()
    expect(at().phase).toBe('closing')
    at().stepGone()
    expect(at()).toMatchObject({ phase: 'open', paused: true, stepped: true })
  })

  test('the same when the console went first; a third press takes it back', () => {
    const { at } = opened()
    at().close()
    at().gone()
    at().toggle()
    expect(at().phase).toBe('closed')
    at().stepGone()
    expect(at().phase).toBe('open')

    at().close()
    at().toggle()
    at().toggle()
    at().stepGone()
    expect(at().phase).toBe('closing')
  })

  test('with the step already gone, a toggle while closing opens at once', () => {
    const { at } = opened()
    at().close()
    at().stepGone()
    at().toggle()
    expect(at().phase).toBe('open')
    // The end of the first power-off changes nothing now.
    at().gone()
    expect(at().phase).toBe('open')
  })

  test('another page arrived: closed at once, and its step is not ours any more', () => {
    const { at } = opened()
    at().left()
    expect(at()).toMatchObject({ phase: 'closed', paused: false, stepped: false, failed: false })
  })

  test('a crash closes it, keeps the step for the host to remove, and shows the notice', () => {
    const { at } = opened()
    at().crashed()
    expect(at()).toMatchObject({ phase: 'closed', paused: false, failed: true, stepped: true })
  })
})

describe('may it open?', () => {
  const port = (ready: boolean): Port => ({
    ready: () => ready,
    here: vi.fn(),
    go: vi.fn(),
    showMap: vi.fn(),
  })
  const input = (more: Partial<OpenInput> = {}): OpenInput => ({
    home: false,
    view: 'plain',
    universe: 'off',
    arriving: false,
    swapping: false,
    port: null,
    ...more,
  })

  test('over a plain page, and over a page whose 3D is loading behind it', () => {
    expect(mayOpen(input())).toBe(true)
    expect(mayOpen(input({ universe: 'loading', arriving: true }))).toBe(true)
    expect(mayOpen(input({ universe: 'failed' }))).toBe(true)
  })

  test('not under the loading screen', () => {
    for (const universe of ['checking', 'loading'] as const)
      expect(mayOpen(input({ home: true, view: 'universe', universe })), universe).toBe(false)
  })

  test('over a page one went back to while the hero was loading: nothing covers it', () => {
    for (const universe of ['checking', 'loading'] as const)
      expect(mayOpen(input({ view: 'universe', universe })), universe).toBe(true)
  })

  test('not during a poster swap', () => {
    expect(mayOpen(input({ swapping: true }))).toBe(false)
  })

  test('in the universe when the journey and the address are at rest', () => {
    const ready = { view: 'universe', universe: 'ready' } as const
    expect(mayOpen(input({ ...ready, port: port(true) }))).toBe(true)
    expect(mayOpen(input({ ...ready, port: port(false) }))).toBe(false)
  })
})
