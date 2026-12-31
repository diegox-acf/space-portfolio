import { beforeEach, describe, expect, test } from 'vitest'
import { createEngine, makeNoise, RATE } from '../../src/audio/engine.ts'
import { FakeOutput, levelAt } from './support/audio.ts'

const noise = makeNoise()
let out: FakeOutput
beforeEach(() => {
  out = new FakeOutput()
})
const engine = (loudness?: number) => createEngine(out.asContext(), noise, loudness)

describe('the noise (research R3)', () => {
  test('three seconds of plain numbers, made without an audio output', () => {
    for (const samples of [noise.white, noise.brown]) {
      expect(samples).toHaveLength(3 * RATE)
      expect(samples.every((value) => Number.isFinite(value) && Math.abs(value) < 2)).toBe(true)
    }
  })

  test('the brown one is mostly deep: its steps are small', () => {
    const steps = (samples: Float32Array) =>
      samples.reduce((sum, value, i) => sum + Math.abs(value - (samples[i - 1] ?? value)), 0) /
      samples.length
    expect(steps(noise.brown)).toBeLessThan(steps(noise.white) / 5)
  })
})

describe('a voice', () => {
  test('a tone rises, falls and stops by itself', () => {
    const voice = engine().voice(0.5)
    voice.tone(0.1, { f: 200, to: 100, rise: 0.02, fall: 0.3, loud: 0.8 })
    const [source] = out.sources
    const start = source!.startedAt!
    expect(start).toBeCloseTo(0.1, 1)
    const at = (seconds: number) => levelAt(source!, start + seconds)
    expect(at(0)).toBeLessThan(0.001)
    expect(at(0.02)).toBeCloseTo(0.8 * 0.5 * 0.9, 3)
    expect(at(0.32)).toBeLessThan(0.001)
    expect(source!.stopsAt).toBeGreaterThan(start + 0.32)
    expect(source!.stopsAt).toBeLessThan(start + 0.42)
    expect(voice.end).toBe(source!.stopsAt)
  })

  test('noise goes through its filter, which slides too', () => {
    engine().voice(1).hiss(0, { f: 1000, to: 4000, q: 2, rise: 0.1, fall: 0.1, loud: 1 })
    const own = [...out.sources[0]!.to][0]!
    expect(own.kind).toBe('BiquadFilter')
    expect(own.params.Q!.value).toBe(2)
    const start = out.sources[0]!.startedAt!
    expect(own.params.frequency!.valueAt(start)).toBe(1000)
    expect(own.params.frequency!.valueAt(start + 0.2)).toBeCloseTo(4000)
    expect(out.sources[0]!.loop).toBe(true)
  })

  test('without a fall it is held until the voice fades', () => {
    const voice = engine().voice(1)
    voice.tone(0, { f: 100, rise: 0.2, loud: 0.5 })
    expect(voice.end).toBe(Infinity)
    out.runTo(600)
    expect(levelAt(out.sources[0]!, 600)).toBeCloseTo(0.45, 3)
    voice.fade(0.3)
    expect(levelAt(out.sources[0]!, 600.3)).toBeLessThan(0.02)
    expect(voice.end).toBeLessThan(600.5)
    expect(out.left).toHaveLength(1)
    out.runTo(601)
    expect(out.left).toHaveLength(0)
  })

  test('faded early, what has not begun yet never sounds', () => {
    const voice = engine().voice(1)
    voice.tone(0, { f: 100, fall: 2, loud: 1 })
    voice.tone(1, { f: 200, fall: 1, loud: 1 })
    out.runTo(0.5)
    voice.fade(0.1)
    const [now, later] = out.sources
    expect(now!.stopsAt).toBeCloseTo(0.6, 1)
    expect(later!.stopsAt).toBeLessThan(later!.startedAt!)
  })

  test('its echo fades with it', () => {
    const voice = engine().voice(1)
    voice.tone(0, { f: 100, fall: 2, loud: 1, far: 0.5 })
    const delay = out.nodes.find(({ kind }) => kind === 'Delay')!
    const sends = [...delay.from].filter(({ params }) => params.gain && params.gain.value !== 0.46)
    expect(sends).toHaveLength(1)
    voice.fade(0.1)
    expect(sends[0]!.params.gain!.valueAt(0.12)).toBeLessThan(0.02)
  })

  test('when all of it has ended nothing stays connected', () => {
    const e = engine()
    const before = out.nodes.length
    const voice = e.voice(1)
    voice.tone(0, { f: 100, fall: 0.2, loud: 1, far: 0.3 })
    voice.hiss(0.1, { f: 900, fall: 0.2, loud: 1 })
    out.runTo(5)
    const made = out.nodes.slice(before)
    const outside = new Set(out.nodes.slice(0, before))
    expect(made.flatMap(({ to }) => [...to]).filter((node) => outside.has(node))).toEqual([])
  })
})

describe('the whole', () => {
  test('one limiter stands before the speakers', () => {
    engine()
    const limiter = out.nodes.find(({ kind }) => kind === 'DynamicsCompressor')!
    expect(limiter.params.threshold!.value).toBe(-12)
    expect(limiter.params.ratio!.value).toBe(12)
    expect([...out.destination.from].every((node) => node.from.has(limiter))).toBe(true)
  })

  test('a phone gets everything 3 dB quieter (FR-013)', () => {
    engine(0.708).voice(1).tone(0, { f: 100, rise: 0.1, loud: 1 })
    expect(levelAt(out.sources[0]!, 1)).toBeCloseTo(0.9 * 0.708, 3)
  })

  test('it can be faded out and in, whatever plays', () => {
    const e = engine()
    e.voice(1).tone(0, { f: 100, rise: 0.01, loud: 1 })
    const level = (at: number) => levelAt(out.sources[0]!, at)
    out.runTo(1)
    e.heard(false, 0.3)
    expect(level(1.1)).toBeGreaterThan(0.1)
    expect(level(1.3)).toBeLessThan(0.03)
    out.runTo(2)
    e.heard(true, 0.1)
    expect(level(2.1)).toBeGreaterThan(0.85)
  })

  test('the background steps back to a fifth, and returns by itself (data-model.md › Background)', () => {
    const e = engine()
    const bed = (at: number) => levelAt(e.bed as never, at) / 0.9
    expect(bed(0)).toBe(1)
    e.stepBack(3)
    expect(bed(1.5)).toBeCloseTo(0.2, 1)
    expect(bed(3)).toBeCloseTo(0.2, 1)
    expect(bed(6)).toBeGreaterThan(0.95)
  })

  test('it can return earlier than planned', () => {
    const e = engine()
    e.stepBack(Infinity)
    out.runTo(20)
    const bed = (at: number) => levelAt(e.bed as never, at) / 0.9
    expect(bed(20)).toBeCloseTo(0.2, 2)
    e.stepBack(0)
    expect(bed(23)).toBeGreaterThan(0.95)
  })
})
