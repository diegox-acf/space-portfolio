import { describe, expect, test } from 'vitest'
import {
  FLIP_LETTERS,
  boardWidth,
  centred,
  flipPlan,
  nextPhrase,
} from '../../src/universe/logic/tagline-board.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// specs/002-loading-and-hero/data-model.md › Tagline board (D-065)
const phrases = ['builds things', 'Java', 'React & Next.js']

/** A seeded random, so the flip letters are the same on every run. */
function seeded(seed = 1) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

describe('the board', () => {
  test('is as wide as the longest phrase', () => {
    expect(boardWidth(phrases)).toBe(15)
  })

  test('centres a phrase: floor((width − length) / 2) blank cells on the left, the rest right', () => {
    expect(centred('Java', 9)).toEqual([' ', ' ', 'J', 'a', 'v', 'a', ' ', ' ', ' '])
    expect(centred('React & Next.js', 15).join('')).toBe('React & Next.js')
    expect(centred('ab', 5).join('')).toBe(' ab  ')
  })

  test('a space is a blank cell, and every cell holds one letter', () => {
    const cells = centred('a b', 5)
    expect(cells).toHaveLength(5)
    expect(cells.every((cell) => cell.length === 1)).toBe(true)
    expect(cells[2]).toBe(' ')
  })

  test('the next phrase wraps after the last', () => {
    expect(nextPhrase(0, 3)).toBe(1)
    expect(nextPhrase(2, 3)).toBe(0)
    expect(nextPhrase(0, 1)).toBe(0)
  })
})

describe('the flip plan', () => {
  const width = boardWidth(phrases)
  const from = centred(phrases[0]!, width)
  const to = centred(phrases[1]!, width)
  const plan = flipPlan(from, to, seeded())

  test('only cells whose letter changes flip', () => {
    const changed = to.flatMap((letter, i) => (letter === from[i] ? [] : [i]))
    expect(plan.map((step) => step.cell)).toEqual(changed)
  })

  test('each changed cell shows `flips` random letters, then its target', () => {
    for (const step of plan) {
      expect(step.letters).toHaveLength(motion.taglineFlap.flips + 1)
      expect(step.letters.at(-1)).toBe(to[step.cell])
      for (const letter of step.letters.slice(0, -1)) expect(FLIP_LETTERS).toContain(letter)
    }
  })

  test('cell i starts i × stagger ms after the turn', () => {
    for (const step of plan) expect(step.delay).toBe(step.cell * motion.taglineFlap.stagger)
  })

  test('the same seed gives the same letters', () => {
    expect(flipPlan(from, to, seeded())).toEqual(plan)
  })

  test('a board already showing the target does not flip', () => {
    expect(flipPlan(to, to, seeded())).toEqual([])
  })
})
