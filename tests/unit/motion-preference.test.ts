// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { MOTION_KEY } from '../../src/plain/boot-script.ts'
import {
  applyMotion,
  currentMotion,
  onMotionChange,
  readMotion,
  saveMotion,
} from '../../src/plain/motion-preference.ts'

// data-model.md › Reduced-motion choice
afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.documentElement.removeAttribute('data-motion')
})

describe('motion preference', () => {
  test('nothing saved means "follow my system"', () => {
    expect(readMotion()).toBe('system')
  })

  test('an unknown saved value reads as "follow my system"', () => {
    localStorage.setItem(MOTION_KEY, 'foo')
    expect(readMotion()).toBe('system')
  })

  test('"always reduce" is saved as sp:motion=reduce and read back', () => {
    saveMotion('reduce')
    expect(localStorage.getItem(MOTION_KEY)).toBe('reduce')
    expect(readMotion()).toBe('reduce')
  })

  test('"follow my system" removes the saved value', () => {
    saveMotion('reduce')
    saveMotion('system')
    expect(localStorage.getItem(MOTION_KEY)).toBeNull()
  })

  test('applying sets or removes data-motion on <html>', () => {
    applyMotion('reduce')
    expect(document.documentElement.dataset.motion).toBe('reduce')
    applyMotion('system')
    expect(document.documentElement.hasAttribute('data-motion')).toBe(false)
  })

  test('blocked storage throws nothing; the choice still applies to this page', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readMotion()).toBe('system')
    expect(() => saveMotion('reduce')).not.toThrow()
    expect(() => saveMotion('system')).not.toThrow()
    applyMotion('reduce')
    expect(document.documentElement.dataset.motion).toBe('reduce')
  })

  test('a storage getter that throws is handled too', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(readMotion()).toBe('system')
    expect(() => saveMotion('reduce')).not.toThrow()
    expect(() => saveMotion('system')).not.toThrow()
  })

  test('applying notifies listeners; the current choice follows <html>', () => {
    const listener = vi.fn()
    const stop = onMotionChange(listener)
    applyMotion('reduce')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(currentMotion()).toBe('reduce')
    stop()
    applyMotion('system')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(currentMotion()).toBe('system')
  })
})
