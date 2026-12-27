import { describe, expect, test } from 'vitest'
import { devNull } from '../../content/index.ts'
import { voidFeed } from '../../content/void-feed.ts'
import {
  createStream,
  driftLeft,
  fallen,
  stepStream,
  stillStream,
  voidLines,
  wordTime,
} from '../../src/universe/logic/void-lines.ts'

// Feature 006, data-model.md › Void line; FR-009, FR-010.
describe('the lines', () => {
  const entry = (name: string, lastCommit?: string) => ({
    slug: name,
    name,
    years: '2020',
    whyAbandoned: '',
    lessons: ['x'],
    lastCommit,
  })

  test('the content’s, then the projects that fell in with their last commits, nothing twice', () => {
    expect(voidLines(['wip', 'a'], [entry('a', 'bye'), entry('b'), entry('c', 'bye')])).toEqual([
      'wip',
      'a',
      'bye',
      'b',
      'c',
    ])
    expect(voidLines([], [])).toEqual([])
  })

  test('from the real content: every abandoned project is in it', () => {
    const lines = voidLines(voidFeed, devNull)
    for (const { name } of devNull) expect(lines).toContain(name)
    expect(new Set(lines).size).toBe(lines.length)
  })
})

describe('the stream', () => {
  const signs = [4, 12, 8]
  const shown = (stream: ReturnType<typeof createStream>) =>
    stream.words.filter((word) => word.line >= 0)

  test('one every 1.5 s, never more than there is room for, and it never runs dry', () => {
    const stream = createStream(5)
    const seen: number[] = []
    let most = 0
    for (let i = 0; i < 60 * 60; i++) {
      const before = stream.next
      stepStream(stream, 1 / 60, signs)
      if (stream.next !== before) seen.push((stream.next - 1) % signs.length)
      most = Math.max(most, shown(stream).length)
      if (i > 60) expect(shown(stream).length).toBeGreaterThan(0)
    }
    expect(most).toBeLessThanOrEqual(5)
    expect(most).toBeGreaterThan(3)
    expect(seen.length).toBeGreaterThan(35)
    expect(seen.slice(0, 5)).toEqual([0, 1, 2, 0, 1])
  })

  test('from both sides in turn, and never straight across the hole', () => {
    const stream = createStream(3)
    let last = 0
    for (let i = 0; i < 60 * 30; i++) {
      const before = stream.next
      stepStream(stream, 1 / 60, signs)
      if (stream.next === before) continue
      const word = shown(stream).find((w) => w.t === 0)!
      expect(word.side).toBe(last === -1 ? 1 : -1)
      expect(Math.abs(word.up)).toBeGreaterThan(0.6)
      last = word.side
    }
  })

  test('a line drifts in, then breaks up from its first letter', () => {
    expect(driftLeft(0)).toBe(1)
    expect(driftLeft(4.6)).toBeCloseTo(0, 9)
    let before = 1
    for (let t = 0.1; t < 4.6; t += 0.1) {
      expect(driftLeft(t)).toBeLessThan(before)
      before = driftLeft(t)
    }
    expect(fallen(4.5, 0)).toBeLessThan(0)
    expect(fallen(5, 0)).toBeGreaterThan(fallen(5, 1))
    expect(fallen(wordTime(10), 9)).toBeCloseTo(1, 9)
  })

  test('no lines at all: nothing, and no error', () => {
    const stream = createStream(3)
    stepStream(stream, 2, [])
    stillStream(stream, 0)
    expect(shown(stream)).toEqual([])
  })

  test('still, under reduced motion: one at each height', () => {
    const stream = createStream(3)
    stillStream(stream, 7)
    expect(stream.words.map((w) => w.line)).toEqual([0, 1, 2])
    expect(new Set(stream.words.map((w) => w.up)).size).toBe(3)
    stillStream(stream, 2)
    expect(shown(stream)).toHaveLength(2)
  })
})
