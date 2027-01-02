// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { journeyStore } from '../../src/state/journey-store.ts'
import { modeStore } from '../../src/state/mode-store.ts'
import {
  choose,
  listen,
  MUTED_KEY,
  resetSound,
  soundAvailable,
  soundStarted,
} from '../../src/state/sound.ts'
import { buttonSeen, resetGate, startGate, type Sounds } from '../../src/universe/sound/gate.ts'
import { FakeOutput } from './support/audio.ts'

// data-model.md › Gate; research R2, R3, R5.
let outputs: FakeOutput[]
let heard: string[]
let audible: ReturnType<typeof vi.fn<(on: boolean, fade: number) => void>>
let loudness: number[]
let file: { resolve: (file: Sounds) => void; reject: () => void }
let load: ReturnType<typeof vi.fn<() => Promise<Sounds>>>
let stop: () => void
let session: { type: string } | undefined
const sounds: Sounds = {
  startSound: (_ctx, level) => {
    loudness.push(level)
    listen((what) => heard.push(what))
    return { audible }
  },
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  document.body.innerHTML = `
    <a id="link" href="/about"><span id="in-link">About</span></a>
    <button id="launch">Launch</button>
    <button id="mute" data-mutes>Mute</button>
    <div class="terminal"><button id="chip">help</button></div>
    <div id="flight-area"></div>
    <div id="sky-area"></div>
    <p id="text">Words</p>`
  outputs = []
  heard = []
  loudness = []
  audible = vi.fn()
  vi.stubGlobal(
    'AudioContext',
    class extends FakeOutput {
      constructor() {
        super()
        outputs.push(this)
      }
    },
  )
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
  load = vi.fn(
    () =>
      new Promise<Sounds>((resolve, reject) => {
        file = { resolve, reject: () => reject(new Error('gone')) }
      }),
  )
  resetSound()
  resetGate()
  journeyStore().getState().reset()
  modeStore().setState({ view: 'universe', universe: 'ready' })
})
afterEach(() => {
  stop()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  delete (navigator as { audioSession?: unknown }).audioSession
})

const start = () => {
  stop = startGate(load)
}
const click = (id: string) =>
  document.getElementById(id)!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
const fire = (id: string, type: string, init: object = {}) =>
  document
    .getElementById(id)!
    .dispatchEvent(Object.assign(new Event(type, { bubbles: true }), init))
const idle = () => vi.advanceTimersByTimeAsync(50)
const arrive = async () => {
  file.resolve(sounds)
  await vi.advanceTimersByTimeAsync(0)
}
/** The file is there, and the hero with its button. */
const ready = async () => {
  start()
  buttonSeen(true)
  await idle()
  await arrive()
}
const on = () => audible.mock.lastCall?.[0]

describe('the file (R2)', () => {
  test('is fetched when the browser is idle, once the universe shows', async () => {
    modeStore().setState({ universe: 'loading' })
    start()
    await idle()
    expect(load).not.toHaveBeenCalled()
    modeStore().setState({ universe: 'ready' })
    expect(load).not.toHaveBeenCalled()
    await idle()
    expect(load).toHaveBeenCalledOnce()
    journeyStore().getState().launch()
    await idle()
    expect(load).toHaveBeenCalledOnce()
  })

  test('comes after two seconds where the browser is never idle, as without a graphics card', () => {
    const wait = vi.fn<typeof requestIdleCallback>(() => 1)
    vi.stubGlobal('requestIdleCallback', wait)
    start()
    journeyStore().getState().launch()
    expect(wait).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { timeout: 2000 })
  })

  test('is fetched at once by a press that comes first', () => {
    vi.stubGlobal('requestIdleCallback', () => 1)
    start()
    buttonSeen(true)
    expect(load).not.toHaveBeenCalled()
    click('launch')
    expect(load).toHaveBeenCalledOnce()
  })

  test('isn’t fetched once the visitor has gone to plain view, but when they are back', async () => {
    start()
    stop()
    await idle()
    expect(load).not.toHaveBeenCalled()
    start()
    await idle()
    expect(load).toHaveBeenCalledOnce()
  })

  test('isn’t fetched by a visitor who mutes before it was', async () => {
    start()
    choose(true)
    await idle()
    expect(load).not.toHaveBeenCalled()
    choose(false)
    expect(load).toHaveBeenCalledOnce()
  })

  test('is never fetched for a muted visitor, nor by a browser without sound', async () => {
    localStorage.setItem(MUTED_KEY, 'yes')
    start()
    click('launch')
    await idle()
    expect(load).not.toHaveBeenCalled()
    expect(outputs).toHaveLength(0)
    stop()
    localStorage.clear()
    vi.stubGlobal('AudioContext', undefined)
    start()
    click('launch')
    await idle()
    expect(load).not.toHaveBeenCalled()
  })

  test('that never comes takes the button away for the visit', async () => {
    start()
    await idle()
    file.reject()
    await idle()
    expect(soundAvailable()).toBe(false)
    click('launch')
    expect(outputs).toHaveLength(0)
  })
})

describe('the first press (R3)', () => {
  test('nothing exists before it', async () => {
    await ready()
    expect(outputs).toHaveLength(0)
    expect(audible).not.toHaveBeenCalled()
  })

  test('creates the output, is heard itself, and comes before the button’s own work', async () => {
    await ready()
    const order: string[] = []
    document.getElementById('launch')!.addEventListener('click', () => {
      order.push(`${outputs.length} output, ${heard.join()}`)
    })
    click('launch')
    expect(order).toEqual(['1 output, press'])
    expect(on()).toBe(true)
    click('link')
    expect(outputs).toHaveLength(1)
    expect(heard).toEqual(['press', 'press'])
  })

  test('counts anywhere, also beside the buttons; only something pressable makes the stamp (D-165)', async () => {
    await ready()
    click('text')
    expect(outputs).toHaveLength(1)
    expect(on()).toBe(true)
    expect(heard).toEqual([])
    click('in-link')
    expect(outputs).toHaveLength(1)
    expect(heard).toEqual(['press'])
  })

  test.each([
    ['a finger lets go of the sky it held', 'pointerup', { pointerType: 'touch' }],
    ['the same on an iPhone', 'touchend', {}],
    ['a mouse button goes down to steer', 'pointerdown', { pointerType: 'mouse' }],
  ])('%s: no click may follow, and the sound begins', async (_, type, init) => {
    await ready()
    for (const id of ['text', 'launch']) fire(id, type, init)
    expect(outputs).toHaveLength(0)
    fire('flight-area', type, init)
    expect(outputs).toHaveLength(1)
    expect(heard).toEqual([])
  })

  test('a finger that only goes down isn’t a press yet: the browser would refuse the sound', async () => {
    await ready()
    fire('flight-area', 'pointerdown', { pointerType: 'touch' })
    expect(outputs).toHaveLength(0)
  })

  test.each(['ArrowUp', 'w', 'f'])('flying or looking around with %s begins it', async (key) => {
    await ready()
    fire('sky-area', 'keydown', { key })
    expect(outputs).toHaveLength(1)
  })

  test.each([
    { key: 'Tab' },
    { key: 'Escape' },
    { key: 'Shift' },
    { key: 'm' },
    { key: 'M' },
    { key: 'r', ctrlKey: true },
    { key: 'ArrowLeft', altKey: true },
    { key: 'r', metaKey: true },
  ])('%j doesn’t', async (init) => {
    await ready()
    fire('flight-area', 'keydown', init)
    expect(outputs).toHaveLength(0)
  })

  test('a key beside the picture doesn’t: a screen reader may be talking', async () => {
    await ready()
    fire('text', 'keydown', { key: 'ArrowDown' })
    expect(outputs).toHaveLength(0)
  })

  test('none of them wakes a muted site', async () => {
    localStorage.setItem(MUTED_KEY, 'yes')
    start()
    fire('flight-area', 'keydown', { key: 'w' })
    fire('flight-area', 'pointerup', { pointerType: 'touch' })
    click('text')
    expect(outputs).toHaveLength(0)
  })

  test('the button knows when it has come', async () => {
    await ready()
    expect(soundStarted()).toBe(false)
    click('text')
    await vi.advanceTimersByTimeAsync(0)
    expect(soundStarted()).toBe(true)
  })

  test('also when the browser refused the first press and allows a later one', async () => {
    let allowed = false
    vi.stubGlobal(
      'AudioContext',
      class extends FakeOutput {
        onstatechange: (() => void) | null = null
        constructor() {
          super()
          outputs.push(this)
        }
        override resume = () => {
          if (!allowed) return Promise.reject(new Error('interrupted'))
          this.state = 'running'
          this.onstatechange?.()
          return Promise.resolve()
        }
      },
    )
    start()
    click('text')
    await vi.advanceTimersByTimeAsync(0)
    expect(soundStarted()).toBe(false)
    allowed = true
    click('text')
    await vi.advanceTimersByTimeAsync(0)
    expect(outputs).toHaveLength(1)
    expect(soundStarted()).toBe(true)
  })

  test('and goes on waiting while the browser holds the output back', async () => {
    let allow = () => {}
    const held = new Promise<void>((resolve) => (allow = resolve))
    vi.stubGlobal(
      'AudioContext',
      class extends FakeOutput {
        override resume = () => held
      },
    )
    await ready()
    click('text')
    await vi.advanceTimersByTimeAsync(0)
    expect(soundStarted()).toBe(false)
    allow()
    await vi.advanceTimersByTimeAsync(0)
    expect(soundStarted()).toBe(true)
  })

  test('a browser that kept the output still is asked again at the next press, before the file is there', async () => {
    start()
    fire('flight-area', 'pointerup', { pointerType: 'touch' })
    const wake = vi.spyOn(outputs[0]!, 'resume')
    fire('flight-area', 'touchend')
    expect(wake).toHaveBeenCalledOnce()
  })

  test('on the flight’s picture opens it without a stamp', async () => {
    await ready()
    click('flight-area')
    expect(outputs).toHaveLength(1)
    expect(heard).toEqual([])
  })

  test('in the terminal opens it too; its own sound comes from the console', async () => {
    await ready()
    click('chip')
    expect(outputs).toHaveLength(1)
    expect(heard).toEqual([])
  })

  test('on the mute button: no output, no sound', async () => {
    await ready()
    document.getElementById('mute')!.addEventListener('click', () => choose(true))
    click('mute')
    expect(outputs).toHaveLength(0)
    click('launch')
    expect(outputs).toHaveLength(0)
    expect(heard).toEqual([])
  })

  test('before the file is there: silent, and the sound begins when it comes', async () => {
    start()
    buttonSeen(true)
    await idle()
    click('launch')
    expect(outputs).toHaveLength(1)
    await arrive()
    expect(heard).toEqual([])
    expect(on()).toBe(true)
  })

  test('before a file that never comes: the output is closed again', async () => {
    start()
    await idle()
    click('launch')
    file.reject()
    await idle()
    expect(outputs.map(({ state }) => state)).toEqual(['closed'])
    expect(soundAvailable()).toBe(false)
  })

  test('asks an iPhone to mix with the visitor’s music', async () => {
    session = { type: 'auto' }
    Object.defineProperty(navigator, 'audioSession', { configurable: true, value: session })
    await ready()
    click('launch')
    expect(session.type).toBe('ambient')
  })

  test('is 3 dB quieter on a phone (FR-013)', async () => {
    await ready()
    click('launch')
    expect(loudness).toEqual([1])
    stop()
    resetGate()
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    await ready()
    click('launch')
    expect(loudness[1]).toBeCloseTo(0.708, 3)
  })

  test('a browser that refuses the output has no sound for the visit', async () => {
    await ready()
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('too many')
        }
      },
    )
    expect(() => click('launch')).not.toThrow()
    expect(soundAvailable()).toBe(false)
  })
})

describe('where it can be heard (R5)', () => {
  beforeEach(async () => {
    await ready()
    click('launch')
  })

  test('on the hero only while its button is in view', () => {
    buttonSeen(false)
    expect(audible).toHaveBeenLastCalledWith(false, 0.3)
    buttonSeen(true)
    expect(on()).toBe(true)
  })

  test('in flight without the hero’s button', () => {
    journeyStore().getState().launch()
    buttonSeen(false)
    expect(on()).toBe(true)
  })

  test('not while a page covers the flight, and not in a hidden tab', () => {
    journeyStore().setState({ phase: 'flying' })
    journeyStore().getState().park()
    expect(on()).toBe(false)
    journeyStore().getState().unpark()
    expect(on()).toBe(true)
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(on()).toBe(false)
  })

  test('plain view and a failure end it; back in the universe the same output goes on', async () => {
    stop()
    expect(audible).toHaveBeenLastCalledWith(false, 0.3)
    audible.mockClear()
    click('launch')
    expect(audible).not.toHaveBeenCalled()
    start()
    buttonSeen(true)
    expect(on()).toBe(true)
    click('launch')
    expect(outputs).toHaveLength(1)
    expect(load).toHaveBeenCalledOnce()
  })

  test('an output that breaks ends the sound, and nothing else notices', () => {
    audible.mockImplementation(() => {
      throw new Error('broken')
    })
    expect(() => journeyStore().getState().launch()).not.toThrow()
    expect(journeyStore().getState().phase).toBe('warping')
    expect(soundAvailable()).toBe(false)
    expect(outputs.map(({ state }) => state)).toEqual(['closed'])
  })

  test('every press wakes an output the browser has stopped', () => {
    audible.mockClear()
    click('launch')
    expect(audible).toHaveBeenCalledWith(true, expect.any(Number))
  })
})

describe('muting and unmuting', () => {
  test('muting is quick and has no stamp', async () => {
    await ready()
    click('launch')
    heard.length = 0
    choose(true)
    expect(audible).toHaveBeenLastCalledWith(false, 0.03)
    click('launch')
    expect(heard).toEqual([])
  })

  test('unmuting in the same press creates the output, also by a key; a stamp confirms it', async () => {
    localStorage.setItem(MUTED_KEY, 'yes')
    start()
    buttonSeen(true)
    choose(false)
    expect(outputs).toHaveLength(1)
    expect(load).toHaveBeenCalledOnce()
    await arrive()
    expect(heard).toEqual(['press'])
    choose(true)
    choose(false)
    expect(outputs).toHaveLength(1)
    expect(heard).toEqual(['press', 'press'])
  })

  test('a file that takes long brings no stamp: nobody remembers the press', async () => {
    localStorage.setItem(MUTED_KEY, 'yes')
    start()
    buttonSeen(true)
    choose(false)
    await vi.advanceTimersByTimeAsync(1500)
    await arrive()
    expect(on()).toBe(true)
    expect(heard).toEqual([])
  })

  test('from another tab it creates nothing: the next click here does', async () => {
    localStorage.setItem(MUTED_KEY, 'yes')
    start()
    buttonSeen(true)
    localStorage.removeItem(MUTED_KEY)
    window.dispatchEvent(new StorageEvent('storage', { key: MUTED_KEY, newValue: null }))
    expect(outputs).toHaveLength(0)
    await idle()
    await arrive()
    expect(heard).toEqual([])
    click('launch')
    expect(outputs).toHaveLength(1)
    expect(heard).toEqual(['press'])
  })
})
