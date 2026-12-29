import { describe, expect, test } from 'vitest'
import { groundFor, stepTurn, TRAVEL, turnPose } from '../../src/universe/turn.ts'

// research R7; contracts/screen.md › The turn (FR-003, FR-030).
const play = (from: number, way: 'in' | 'out', reduced = false) => {
  let at = from
  let ms = 0
  while (at !== (way === 'in' ? 1 : 0) && ms < 5000) {
    at = stepTurn(at, way, 10, reduced)
    ms += 10
  }
  return ms
}

describe('the turn', () => {
  test('1.3 s in, 1.04 s back, a quarter of a second with reduced motion', () => {
    expect(play(0, 'in')).toBeCloseTo(1300, -2)
    expect(play(1, 'out')).toBeCloseTo(1040, -2)
    expect(play(0, 'in', true)).toBeLessThanOrEqual(260)
    expect(play(1, 'out', true)).toBeLessThanOrEqual(260)
  })

  test('turned round in the middle, it goes back from where it is', () => {
    const middle = stepTurn(0, 'in', 650, false)
    expect(middle).toBeCloseTo(0.5)
    expect(stepTurn(middle, 'out', 10, false)).toBeLessThan(middle)
    expect(stepTurn(middle, 'out', 10, false)).toBeGreaterThan(0.48)
    expect(play(middle, 'out')).toBeCloseTo(520, -2)
  })

  test('at the ends everything is in its place', () => {
    for (const reduced of [false, true]) {
      expect(turnPose(0, reduced)).toEqual({ slide: 0, mix: 0, sign: 1, fade: 1 })
      expect(turnPose(1, reduced)).toEqual({ slide: TRAVEL, mix: 1, sign: 0, fade: 1 })
    }
  })

  test('it only ever goes one way, and the sign goes first', () => {
    let last = -1
    for (let at = 0; at <= 1; at += 0.02) {
      const pose = turnPose(at, false)
      expect(pose.slide).toBeGreaterThanOrEqual(last)
      if (pose.slide > 0.1) expect(pose.sign).toBe(0)
      last = pose.slide
    }
  })

  test('with reduced motion nothing slides: it fades out, changes, and fades in', () => {
    for (const at of [0.01, 0.25, 0.49]) expect(turnPose(at, true).slide).toBe(0)
    for (const at of [0.5, 0.75, 0.99]) expect(turnPose(at, true).slide).toBe(TRAVEL)
    expect(turnPose(0.25, true).fade).toBeCloseTo(0.5)
    expect(turnPose(0.5, true).fade).toBe(0)
  })
})

describe('the ground everything stands on', () => {
  const before = { width: 1265, height: 800 }
  test('the scrollbar goes: the hill keeps its place', () => {
    expect(groundFor({ width: 1280, height: 800 }, before, true, 15)).toEqual(before)
  })
  test('nothing has changed yet', () => {
    expect(groundFor(before, before, true, 15)).toEqual(before)
  })
  test('a new window size lays it out again, as it will be on the way back', () => {
    expect(groundFor({ width: 1000, height: 700 }, before, true, 15)).toEqual({
      width: 985,
      height: 700,
    })
  })
  test('on the hill, or without a scrollbar, it is the stage', () => {
    const stage = { width: 1280, height: 800 }
    expect(groundFor(stage, before, false, 15)).toEqual(stage)
    expect(groundFor(stage, before, true, 0)).toEqual(stage)
  })
})
