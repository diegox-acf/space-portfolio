import { describe, expect, test } from 'vitest'
import { motion } from '../../tokens/generated/tokens.ts'
import { createCameraRig, snapCamera, stepCamera } from '../../src/universe/logic/cameras.ts'
import { createFlight, stepFlight, wrap } from '../../src/universe/logic/flight.ts'
import { knobAt, mergeInput, pushed, steerByKnob } from '../../src/universe/logic/knob.ts'

// contracts/flying.md › The joystick (FL1 to FL4, FL9); SC-003.
const { reach, dead } = motion.knob
const NO_KEYS = { thrust: 0, turn: 0, boost: false }
const aim = () => ({ thrust: 0, turn: 0, most: 1 })
const DEGREE = Math.PI / 180

describe('the knob', () => {
  test('follows the finger, and stops at its reach in the finger’s direction', () => {
    expect(knobAt(0, 0)).toEqual({ x: 0, y: 0 })
    expect(knobAt(reach / 2, -reach / 2)).toEqual({ x: 0.5, y: -0.5 })
    const far = knobAt(300, -400)
    expect(far.x).toBeCloseTo(0.6, 6)
    expect(far.y).toBeCloseTo(-0.8, 6)
  })

  test('near the middle it does nothing', () => {
    expect(pushed(knobAt(0, 0))).toBe(false)
    expect(pushed({ x: dead, y: 0 })).toBe(false)
    expect(pushed({ x: dead + 0.01, y: 0 })).toBe(true)
  })
})

describe('the ship under the knob', () => {
  test('pushed a little it flies slowly: thrust and top speed are the share', () => {
    const out = steerByKnob({ x: 0, y: -0.3 }, 0, 0, aim())
    expect(out).toEqual({ thrust: 0.3, turn: 0, most: 0.3 })
    const after = (push: number) => {
      const ship = createFlight(0, 0)
      mergeInput(NO_KEYS, steerByKnob({ x: 0, y: -push }, 0, 0, aim()), false, ship.input)
      for (let i = 0; i < 600; i++) stepFlight(ship, 1 / 60, [], false)
      return ship.speed
    }
    expect(after(0.3) / after(1)).toBeCloseTo(0.3, 1)
  })

  test('far off its course it turns with little thrust', () => {
    const out = steerByKnob({ x: 0.1, y: 1 }, 0, 0, aim())
    expect(Math.abs(out.turn)).toBe(1)
    expect(out.thrust).toBe(motion.steer.wide)
  })

  for (const fps of [30, 60, 120])
    for (const push of [1, 0.3])
      test(`from above it heads where the knob points within two seconds: eight ways, push ${push}, ${fps} fps (SC-003)`, () => {
        for (let way = 0; way < 8; way++) {
          const to = way * 45 * DEGREE
          const knob = { x: Math.sin(to) * push, y: -Math.cos(to) * push }
          const ship = createFlight(0, 0)
          for (let i = 0; i < 2 * fps; i++) {
            mergeInput(NO_KEYS, steerByKnob(knob, 0, ship.heading, aim()), false, ship.input)
            stepFlight(ship, 1 / fps, [], false)
          }
          // A heading grows to the left, the knob's angle to the right.
          expect(Math.abs(wrap(ship.heading + to)), `${way * 45}°`).toBeLessThan(15 * DEGREE)
        }
      })

  for (const view of ['chase', 'high'] as const)
    test(`${view}: up is straight ahead, a side turns to that side`, () => {
      const fly = (x: number, y: number) => {
        const ship = createFlight(0, 0, 2)
        const rig = createCameraRig()
        snapCamera(rig, view, ship)
        for (let i = 0; i < 120; i++) {
          mergeInput(
            NO_KEYS,
            steerByKnob({ x, y }, rig.yaw, ship.heading, aim()),
            false,
            ship.input,
          )
          stepFlight(ship, 1 / 60, [], false)
          stepCamera(rig, view, ship, 1 / 60, false)
        }
        expect(ship.speed).toBeGreaterThan(1)
        // Not wrapped: held to a side it goes on turning.
        return ship.heading - 2
      }
      expect(fly(0, -1)).toBeCloseTo(0, 6)
      expect(fly(-1, 0)).toBeGreaterThan(0.5)
      expect(fly(1, 0)).toBeLessThan(-0.5)
    })
})

describe('the controls together', () => {
  const merged = (
    ...[keys, hold, push]: [typeof NO_KEYS, ReturnType<typeof aim> | null, boolean]
  ) => {
    const { input } = createFlight(0, 0)
    mergeInput(keys, hold, push, input)
    return input
  }

  test('Boost alone flies straight ahead, Shift alone does nothing (FL9)', () => {
    expect(merged(NO_KEYS, null, true)).toEqual({ thrust: 1, turn: 0, boost: true, most: 1 })
    expect(merged({ ...NO_KEYS, boost: true }, null, false)).toMatchObject({
      thrust: 0,
      boost: true,
    })
  })

  test('the knob and Boost together: the knob steers', () => {
    const hold = { thrust: 0.5, turn: -1, most: 0.5 }
    expect(merged(NO_KEYS, hold, true)).toEqual({ ...hold, boost: true })
  })

  test('the keys win over a hold, at full speed', () => {
    const hold = { thrust: 0.5, turn: -1, most: 0.5 }
    expect(merged({ thrust: 1, turn: 1, boost: false }, hold, false)).toEqual({
      ...{ thrust: 1, turn: 1, boost: false, most: 1 },
    })
  })

  test('let go: nothing, and the full top speed again', () => {
    expect(merged(NO_KEYS, null, false)).toEqual({ thrust: 0, turn: 0, boost: false, most: 1 })
  })
})
