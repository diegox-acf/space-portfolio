import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  news,
  NOW_KEY,
  readSeen,
  record,
  resetSeenMemory,
  saw,
  told,
} from '../../src/state/seen-now.ts'

// Feature 007, data-model.md › Seen items, › Message (FR-019, FR-023, FR-024).
const stored = () => localStorage.getItem(NOW_KEY)

/** jsdom's storage isn't in the unit project: a small one that can also refuse. */
function fakeStorage() {
  const values = new Map<string, string>()
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => void values.set(key, value)),
    removeItem: vi.fn((key: string) => void values.delete(key)),
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', fakeStorage())
  resetSeenMemory()
})
afterEach(() => vi.unstubAllGlobals())

describe('what this device has seen (sp:now)', () => {
  test('nothing at first; anything but a JSON list of strings reads as nothing', () => {
    expect(readSeen()).toEqual([])
    for (const rubbish of ['', 'now-1', '{"a":1}', '[1,2]', 'null', '["now-1"']) {
      localStorage.setItem(NOW_KEY, rubbish)
      expect(readSeen(), rubbish).toEqual([])
    }
  })

  test('reading /now adds the visible items, keeps the shipped ones, drops the gone ones', () => {
    localStorage.setItem(NOW_KEY, '["gone","shipped","a"]')
    saw(['a', 'b'], ['a', 'b', 'shipped'])
    expect(readSeen()).toEqual(['shipped', 'a', 'b'])
    expect(stored()).toBe('["shipped","a","b"]')
  })

  test('being told drops them; an empty list leaves no key', () => {
    saw(['a', 'b'], ['a', 'b'])
    told(['b'])
    expect(stored()).toBe('["a"]')
    told(['a', 'never seen'])
    expect(stored()).toBeNull()
  })

  test('nothing new, nothing written', () => {
    saw(['a'], ['a'])
    vi.mocked(localStorage.setItem).mockClear()
    saw(['a'], ['a'])
    told(['b'])
    expect(localStorage.setItem).not.toHaveBeenCalled()
    expect(localStorage.removeItem).not.toHaveBeenCalled()
  })

  test('another tab’s changes count', () => {
    saw(['a'], ['a', 'b'])
    localStorage.setItem(NOW_KEY, '["a","b"]')
    told(['a'])
    expect(readSeen()).toEqual(['b'])
  })

  test('blocked storage: the same rules, for this visit', () => {
    const no = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: no, setItem: no, removeItem: no })
    expect(readSeen()).toEqual([])
    saw(['a', 'b'], ['a', 'b'])
    expect(readSeen()).toEqual(['a', 'b'])
    told(['a'])
    expect(readSeen()).toEqual(['b'])
    told(['b'])
    expect(readSeen()).toEqual([])
  })

  test('record() takes what a place means: seen, told or nothing', () => {
    record({ saw: ['a'], known: ['a', 'b'] })
    expect(readSeen()).toEqual(['a'])
    record(null)
    expect(readSeen()).toEqual(['a'])
    record({ told: ['a'] })
    expect(readSeen()).toEqual([])
  })
})

describe('the message', () => {
  // Newest first, as the site lists them.
  const projects = ['p1', 'p2', 'p3'].map((slug) => ({ slug, title: slug.toUpperCase() }))
  const items = [
    { slug: 'here' },
    { slug: 'one', graduatedTo: 'p1' },
    { slug: 'two', graduatedTo: 'p2' },
    { slug: 'twin', graduatedTo: 'p2' },
    { slug: 'three', graduatedTo: 'p3' },
  ]
  const says = (seen: string[]) => news(items, projects, seen)

  test('none for items unseen, still on /now, or gone', () => {
    expect(says([])).toBeNull()
    expect(says(['here'])).toBeNull()
    expect(says(['removed'])).toBeNull()
  })

  test('one: the project’s title, and what to forget', () => {
    expect(says(['here', 'two'])).toEqual({
      text: 'New mission: P2 was on /now last time you were here.',
      slugs: ['two'],
    })
  })

  test('two items in one project count once', () => {
    expect(says(['two', 'twin'])).toEqual({
      text: 'New mission: P2 was on /now last time you were here.',
      slugs: ['two', 'twin'],
    })
  })

  test('several: the newest by name, the rest by number', () => {
    expect(says(['three', 'two'])?.text).toBe(
      'New mission: P2 was on /now last time you were here. 1 more has shipped too.',
    )
    const all = says(['three', 'two', 'twin', 'one'])
    expect(all?.text).toBe(
      'New mission: P1 was on /now last time you were here. 2 more have shipped too.',
    )
    expect(all?.slugs).toEqual(['one', 'two', 'twin', 'three'])
  })
})
