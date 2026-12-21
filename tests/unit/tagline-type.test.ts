import { describe, expect, test } from 'vitest'
import {
  nextPhrase,
  textAt,
  turnLength,
  turnPlan,
  typeWidth,
} from '../../src/universe/logic/tagline-type.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// specs/002-loading-and-hero/data-model.md › Typed line (D-070)
const T = motion.taglineType
const phrases = ['builds things', 'Java', 'React & Next.js']

/** A seeded random, so the typing rhythm is the same on every run. */
function seeded(seed = 1) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

describe('the typed line', () => {
  test('is as wide as the longest phrase, in letters', () => {
    expect(typeWidth(phrases)).toBe(15)
  })

  test('the next phrase wraps after the last', () => {
    expect(nextPhrase(0, 3)).toBe(1)
    expect(nextPhrase(2, 3)).toBe(0)
    expect(nextPhrase(0, 1)).toBe(0)
  })
})

describe('a turn', () => {
  const from = phrases[0]!
  const to = phrases[1]!
  const plan = turnPlan(from, to, seeded())

  test('erases the old phrase from the end, one letter every `erase` ms', () => {
    for (let i = 1; i <= from.length; i++) {
      expect(textAt(plan, i * T.erase - 1)).toBe(from.slice(0, from.length - i + 1))
      expect(textAt(plan, i * T.erase)).toBe(from.slice(0, from.length - i))
    }
  })

  test('stays empty for the pause, then types the new phrase letter by letter', () => {
    const erased = from.length * T.erase
    expect(textAt(plan, erased + T.pause - 1)).toBe('')
    let shown = ''
    for (let at = erased + T.pause; at <= turnLength(plan); at++) {
      const text = textAt(plan, at)
      if (text !== shown) {
        expect(text).toBe(to.slice(0, shown.length + 1))
        shown = text
      }
    }
    expect(shown).toBe(to)
  })

  test('each letter takes `type` ms plus at most `jitter` ms', () => {
    const typed = plan.filter((step) => step.text.length > 0 && to.startsWith(step.text))
    const start = from.length * T.erase + T.pause
    let previous = start
    for (const step of typed.slice(1)) {
      const gap = step.at - previous
      expect(gap).toBeGreaterThanOrEqual(T.type)
      expect(gap).toBeLessThanOrEqual(T.type + T.jitter)
      previous = step.at
    }
  })

  test('ends on the new phrase, and holds it after the end', () => {
    expect(textAt(plan, turnLength(plan))).toBe(to)
    expect(textAt(plan, turnLength(plan) + 10_000)).toBe(to)
  })

  test('shows the old phrase before it starts', () => {
    expect(textAt(plan, -1)).toBe(from)
    expect(textAt(plan, 0)).toBe(from)
  })

  test('the same seed gives the same rhythm', () => {
    expect(turnPlan(from, to, seeded())).toEqual(plan)
  })
})
