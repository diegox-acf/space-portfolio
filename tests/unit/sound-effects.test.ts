import { beforeEach, describe, expect, test, vi } from 'vitest'
import { effect, NAMES, warpLength, type Name } from '../../src/audio/effects.ts'
import { createEngine, makeNoise } from '../../src/audio/engine.ts'
import { skyMotion } from '../../tokens/generated/sky.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { FakeOutput, levelAt } from './support/audio.ts'

const noise = makeNoise()
const D = motion.duration
let out: FakeOutput
beforeEach(() => {
  out = new FakeOutput()
})
const play = (name: Name, how?: Parameters<typeof effect>[2]) =>
  effect(createEngine(out.asContext(), noise), name, how)
/** The loudest moment of the sources together, in seconds from the start. */
const loudest = (until: number) => {
  let best = { at: 0, level: 0 }
  for (let at = 0; at <= until; at += 0.01) {
    const level = out.sources.reduce(
      (sum, node) => sum + (node.startedAt! <= at && node.stopsAt > at ? levelAt(node, at) : 0),
      0,
    )
    if (level > best.level) best = { at, level }
  }
  return best
}

const HELD: Name[] = ['hum', 'trap']

test('every moment of the data model has its sound', () => {
  expect([...NAMES].sort()).toEqual(
    [
      ...['press', 'launch', 'trip', 'turn', 'land', 'cardOpen', 'cardClose', 'key', 'switch'],
      ...['hum', 'zip', 'asteroid', 'crack', 'trap', 'collected'],
    ].sort(),
  )
})

describe.each(NAMES.filter((name) => !HELD.includes(name)))('%s', (name) => {
  test('makes a sound at once, ends in time and leaves nothing running', () => {
    const voice = play(name)
    expect(out.sources.length).toBeGreaterThan(0)
    expect(Math.min(...out.sources.map((node) => node.startedAt!))).toBeLessThanOrEqual(0.02)
    expect(voice.end).toBeLessThan(4)
    out.runTo(voice.end)
    expect(out.left).toHaveLength(0)
  })
})

describe.each(HELD)('%s', (name) => {
  test('is held until it is told to end', () => {
    const voice = play(name)
    out.runTo(120)
    expect(out.left.length).toBeGreaterThan(0)
    expect(levelAt(out.sources[0]!, 120)).toBeGreaterThan(0.005)
    voice.fade(0.5)
    out.runTo(121)
    expect(out.left).toHaveLength(0)
  })
})

describe('the whoosh (contracts/moments.md)', () => {
  test.each([
    ['launch', 'out', D.warp],
    ['trip', 'back', D.warpReturn],
    ['trip', 'far', D.trip],
    ['trip', 'home', D.trip],
  ] as const)('%s, %s: as long as its warp, loudest near the flash', (name, direction, ms) => {
    expect(warpLength(direction)).toBe(ms / 1000)
    const voice = play(name, { length: ms / 1000 })
    const flash = (ms - D.warpFlash) / 1000
    expect(voice.end).toBeGreaterThan(flash + 0.4)
    expect(voice.end).toBeLessThan(ms / 1000 + 0.5)
    const { at } = loudest(ms / 1000)
    expect(at).toBeGreaterThan(flash * 0.7)
    expect(at).toBeLessThanOrEqual(flash + 0.1)
  })

  test('the launch has no stamp of its own: the press makes it', () => {
    play('launch', { length: 3 })
    expect(loudest(0.2).level).toBeLessThan(0.05)
  })
})

describe('reduced motion (FR-014)', () => {
  test.each(['launch', 'trip', 'turn'] as const)(
    '%s is one breath, as short as the fade',
    (name) => {
      const voice = play(name, { calm: true })
      expect(out.sources).toHaveLength(1)
      expect(voice.end).toBeLessThan(D.reduced / 1000 + 0.1)
    },
  )

  test('the rumble is half as loud', () => {
    play('trap')
    const full = levelAt(out.sources[0]!, 5)
    out = new FakeOutput()
    play('trap', { calm: true })
    expect(levelAt(out.sources[0]!, 5) / full).toBeCloseTo(0.5, 2)
  })
})

test('the turn sweeps up on the way in and down on the way out, as long as S5', () => {
  const sweep = (back: boolean, ms: number) => {
    out = new FakeOutput()
    const voice = play('turn', { back })
    expect(voice.end).toBeGreaterThan(ms / 1000 - 0.05)
    expect(voice.end).toBeLessThan(ms / 1000 + 0.1)
    const { frequency } = [...out.sources[0]!.to][0]!.params
    return [frequency!.valueAt(0.011), frequency!.valueAt(ms / 1000 + 0.05)] as const
  }
  const [low, high] = sweep(false, skyMotion.turnIn)
  expect(high).toBeGreaterThan(low * 2)
  const [from, to] = sweep(true, skyMotion.turnOut)
  expect(to).toBeLessThan(from / 2)
})

test('the thump of a landing waits for the ship, and is there at once without the fall', () => {
  play('land', { wait: 0.99 })
  expect(Math.min(...out.sources.map((node) => node.startedAt!))).toBeCloseTo(0.99, 1)
})

test.each(['key', 'zip'] as const)('%s is never twice the same (FR-012)', (name) => {
  const pitch = () => {
    out = new FakeOutput()
    play(name)
    return [...out.sources[0]!.to][0]!.params.frequency!.valueAt(0.011)
  }
  const chance = vi.spyOn(Math, 'random')
  chance.mockReturnValue(0)
  const low = pitch()
  chance.mockReturnValue(0.999)
  const high = pitch()
  chance.mockRestore()
  expect(high / low).toBeGreaterThan(1.2)
  expect(high / low).toBeLessThan(1.4)
})
