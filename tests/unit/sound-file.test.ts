// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { startSound, type Sound } from '../../src/audio/index.ts'
import { journeyStore } from '../../src/state/journey-store.ts'
import { hear } from '../../src/state/sound.ts'
import { FakeOutput, levelAt } from './support/audio.ts'

// The file as the gate gets it (feature 010, D-148): output, chords and director together.
let out: FakeOutput
let sound: Sound
beforeEach(() => {
  vi.useFakeTimers()
  journeyStore().getState().reset()
  out = new FakeOutput()
  sound = startSound(out.asContext(), 1)
})
afterEach(() => vi.useRealTimers())

test('heard: the chords play, a press sounds, and the launch follows the journey', () => {
  sound.audible(true, 0)
  const chords = out.sources.length
  expect(chords).toBeGreaterThan(0)
  hear('press')
  const press = out.sources.length
  expect(press).toBeGreaterThan(chords)
  journeyStore().getState().launch()
  expect(out.sources.length).toBeGreaterThan(press)
})

test('no longer heard: it fades, and only then the output rests', () => {
  sound.audible(true, 0)
  sound.audible(false, 0.3)
  vi.advanceTimersByTime(300)
  expect(out.state).toBe('running')
  vi.advanceTimersByTime(100)
  expect(out.state).toBe('suspended')
  sound.audible(true, 0)
  expect(out.state).toBe('running')
})

test('muted, it is silent within 100 ms (SC-002), and comes back without a click', () => {
  sound.audible(true, 0)
  const out0 = out.nodes[0]!
  const full = levelAt(out0, 0)
  out.runTo(5)
  sound.audible(false, 0.03)
  expect(levelAt(out0, 5.1)).toBeLessThan(full / 1000)
  out.runTo(6)
  sound.audible(true, 0)
  expect(levelAt(out0, 6)).toBeLessThan(full / 1000)
  expect(levelAt(out0, 6.05)).toBeGreaterThan(full * 0.9)
})

test('back in the moment it goes to rest, it is woken: the browser says so only later', () => {
  sound.audible(true, 0)
  out.suspend = () => Promise.resolve()
  const resume = vi.spyOn(out, 'resume')
  sound.audible(false, 0.3)
  vi.advanceTimersByTime(400)
  sound.audible(true, 0)
  expect(resume).toHaveBeenCalled()
})

test('during a phone call nothing is saved up for later', () => {
  sound.audible(true, 0)
  const before = out.sources.length
  out.state = 'interrupted'
  hear('press')
  journeyStore().getState().launch()
  expect(out.sources).toHaveLength(before)
})

test('back before it rests, it stays awake', () => {
  sound.audible(true, 0)
  sound.audible(false, 0.3)
  vi.advanceTimersByTime(100)
  sound.audible(true, 0)
  vi.advanceTimersByTime(1000)
  expect(out.state).toBe('running')
})

test('opened where nothing may be heard, it goes to rest without a sound', () => {
  sound.audible(false, 0.3)
  vi.advanceTimersByTime(400)
  expect(out.state).toBe('suspended')
  expect(out.sources).toHaveLength(0)
})

test('stopped by the browser, the next word from the gate wakes it', () => {
  sound.audible(true, 0)
  out.state = 'interrupted'
  sound.audible(true, 0)
  expect(out.state).toBe('running')
})
