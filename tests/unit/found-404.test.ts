// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { find, FOUND_KEY, isFound, onFound, resetFound } from '../../src/state/found-404.ts'

beforeEach(() => {
  localStorage.clear()
  resetFound()
})
afterEach(() => vi.restoreAllMocks())

describe('data-model.md › Found (FR-012)', () => {
  test('not found at first; found once, and kept for the next visit', () => {
    expect(isFound()).toBe(false)
    expect(find()).toBe(true)
    expect(find()).toBe(false)
    expect(localStorage.getItem('sp:found404')).toBe('1')
    resetFound()
    expect(isFound()).toBe(true)
  })

  test.each(['', '0', 'yes', 'true', ' 1'])('any other value reads as not found: %j', (value) => {
    localStorage.setItem(FOUND_KEY, value)
    expect(isFound()).toBe(false)
    expect(find()).toBe(true)
  })

  test('with storage blocked it lasts for the visit', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(isFound()).toBe(false)
    expect(find()).toBe(true)
    expect(isFound()).toBe(true)
    expect(find()).toBe(false)
  })

  test('listeners hear it here and from another tab, until they stop', () => {
    const heard = vi.fn()
    const stop = onFound(heard)
    find()
    expect(heard).toHaveBeenCalledTimes(1)
    find()
    expect(heard).toHaveBeenCalledTimes(1)
    window.dispatchEvent(new StorageEvent('storage', { key: FOUND_KEY }))
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    window.dispatchEvent(new StorageEvent('storage', { key: 'sp:camera' }))
    expect(heard).toHaveBeenCalledTimes(3)
    stop()
    window.dispatchEvent(new StorageEvent('storage', { key: FOUND_KEY }))
    expect(heard).toHaveBeenCalledTimes(3)
  })
})
