// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  CAMERA_KEY,
  HINTS_KEY,
  LAST_KEY,
  readCamera,
  readHints,
  readLast,
  resetJourneyStorageMemory,
  writeCamera,
  writeHint,
  writeLast,
} from '../../src/state/journey-storage.ts'

// data-model.md › Stored on the device (sp:camera, sp:last, sp:hints).
const PATHS = ['/about', '/projects/project-1', '/dev/null'] as const

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  resetJourneyStorageMemory()
})

const blockStorage = () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked')
  })
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked')
  })
}

describe('sp:camera', () => {
  test('nothing stored reads as the high chase (D-073)', () => {
    expect(readCamera()).toBe('high')
  })

  test('stores top, chase or high, and reads it back', () => {
    for (const view of ['top', 'chase', 'high'] as const) {
      writeCamera(view)
      expect(localStorage.getItem(CAMERA_KEY)).toBe(view)
      expect(readCamera()).toBe(view)
    }
  })

  test('any other value reads as the high chase', () => {
    localStorage.setItem(CAMERA_KEY, 'c2')
    expect(readCamera()).toBe('high')
  })

  test('blocked storage keeps the pick for the visit, with no error', () => {
    blockStorage()
    expect(() => writeCamera('top')).not.toThrow()
    expect(readCamera()).toBe('top')
  })
})

describe('sp:last', () => {
  test('nothing stored reads as none', () => {
    expect(readLast(PATHS)).toBeNull()
  })

  test('stores a destination path and reads it back while it still exists', () => {
    writeLast('/projects/project-1')
    expect(localStorage.getItem(LAST_KEY)).toBe('/projects/project-1')
    expect(readLast(PATHS)).toBe('/projects/project-1')
  })

  test('a path that is no longer a destination is ignored and removed (FR-032)', () => {
    localStorage.setItem(LAST_KEY, '/projects/project-9')
    expect(readLast(PATHS)).toBeNull()
    expect(localStorage.getItem(LAST_KEY)).toBeNull()
  })

  test('blocked storage remembers it for the visit only, with no error', () => {
    blockStorage()
    expect(() => writeLast('/about')).not.toThrow()
    expect(readLast(PATHS)).toBe('/about')
  })
})

describe('sp:hints', () => {
  test('nothing stored is an empty list', () => {
    expect(readHints()).toEqual([])
  })

  test('adds a hint id once, as a JSON list', () => {
    writeHint('flight')
    writeHint('flight')
    expect(JSON.parse(localStorage.getItem(HINTS_KEY) ?? 'null')).toEqual(['flight'])
    expect(readHints()).toEqual(['flight'])
  })

  test('anything but a JSON list of strings reads as empty', () => {
    for (const bad of ['flight', '{"a":1}', '[1,2]', '[']) {
      localStorage.setItem(HINTS_KEY, bad)
      expect(readHints()).toEqual([])
    }
  })

  test('blocked storage keeps the hints for the visit, with no error', () => {
    blockStorage()
    expect(() => writeHint('flight')).not.toThrow()
    expect(readHints()).toEqual(['flight'])
  })
})
