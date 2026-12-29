// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  choose,
  hear,
  listen,
  MUTED_KEY,
  onSound,
  resetSound,
  soundAvailable,
  soundGone,
  soundMuted,
} from '../../src/state/sound.ts'

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('AudioContext', class {})
  resetSound()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('data-model.md › SoundChoice.muted (FR-005)', () => {
  test('without a key the sound is on', () => expect(soundMuted()).toBe(false))

  test.each(['', 'no', 'YES', '1', 'true'])('anything but `yes` reads as on: %j', (value) => {
    localStorage.setItem(MUTED_KEY, value)
    expect(soundMuted()).toBe(false)
  })

  test('muted is kept for the next visit, and unmuting removes the key', () => {
    choose(true)
    expect(localStorage.getItem('sp:muted')).toBe('yes')
    resetSound()
    expect(soundMuted()).toBe(true)
    choose(false)
    expect(localStorage.getItem('sp:muted')).toBeNull()
    expect(soundMuted()).toBe(false)
  })

  test('with storage blocked the choice lasts for the visit', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(soundMuted()).toBe(false)
    choose(true)
    expect(soundMuted()).toBe(true)
  })

  test('every listener hears a change, until it stops listening', () => {
    const heard = vi.fn()
    const stop = onSound(heard)
    choose(true)
    stop()
    choose(false)
    expect(heard).toHaveBeenCalledOnce()
  })

  describe('another tab of the site', () => {
    const elsewhere = (key: string | null, newValue: string | null) => {
      if (newValue === null) localStorage.removeItem(MUTED_KEY)
      else localStorage.setItem(MUTED_KEY, newValue)
      window.dispatchEvent(new StorageEvent('storage', { key, newValue }))
    }

    test('mutes this one, and turns it on again', () => {
      const heard = vi.fn()
      const stop = onSound(heard)
      choose(false)
      heard.mockClear()
      elsewhere(MUTED_KEY, 'yes')
      expect(soundMuted()).toBe(true)
      elsewhere(MUTED_KEY, null)
      expect(soundMuted()).toBe(false)
      expect(heard).toHaveBeenCalledTimes(2)
      stop()
    })

    test('counts too while nobody listens here, as in plain view', () => {
      choose(true)
      localStorage.removeItem(MUTED_KEY)
      expect(soundMuted()).toBe(false)
      choose(false)
      localStorage.setItem(MUTED_KEY, 'yes')
      expect(soundMuted()).toBe(true)
    })

    test('clearing everything means on; other keys mean nothing', () => {
      const heard = vi.fn()
      const stop = onSound(heard)
      choose(true)
      heard.mockClear()
      window.dispatchEvent(new StorageEvent('storage', { key: 'sp:motion', newValue: 'reduce' }))
      expect(heard).not.toHaveBeenCalled()
      elsewhere(null, null)
      expect(soundMuted()).toBe(false)
      stop()
    })
  })
})

describe('data-model.md › SoundChoice.available', () => {
  test('false in a browser without an audio output', () => {
    vi.stubGlobal('AudioContext', undefined)
    resetSound()
    expect(soundAvailable()).toBe(false)
  })

  test('false for the visit once the file has failed, and everybody hears it', () => {
    const heard = vi.fn()
    const stop = onSound(heard)
    expect(soundAvailable()).toBe(true)
    soundGone()
    expect(soundAvailable()).toBe(false)
    expect(heard).toHaveBeenCalledOnce()
    stop()
  })
})

describe('the port (contracts/moments.md › Rules)', () => {
  test('does nothing until somebody listens, and again once they stop', () => {
    const heard = vi.fn()
    hear('zip')
    const stop = listen(heard)
    hear('key')
    stop()
    hear('crack')
    expect(heard.mock.calls).toEqual([['key']])
  })

  test('never throws, whatever the listener does', () => {
    listen(() => {
      throw new Error('no sound')
    })
    expect(() => hear('skip')).not.toThrow()
  })

  test('a listener that stops late leaves its successor alone', () => {
    const next = vi.fn()
    const stop = listen(() => {})
    listen(next)
    stop()
    hear('press')
    expect(next).toHaveBeenCalledWith('press')
  })
})
