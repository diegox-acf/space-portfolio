import { describe, expect, test } from 'vitest'
import { countdown, offerShown, segments, type ProgressInput } from '../../src/state/progress.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Loading progress.
const at = (input: Partial<ProgressInput>): ProgressInput => ({
  manifest: 'listed',
  bytesRead: 0,
  bytesTotal: 1000,
  codeLoaded: false,
  firstFrame: false,
  ...input,
})

describe('segments, with a manifest', () => {
  test.each([
    [0, 0],
    [90, 0],
    [91, 1],
    [500, 5],
    [999, 10],
    [1000, 11],
  ])('%i of 1000 bytes lights %i segments', (bytesRead, lit) => {
    expect(segments(at({ bytesRead }))).toBe(lit)
  })

  test('never passes 11 before the first frame, even if more bytes arrive than listed', () => {
    expect(segments(at({ bytesRead: 1400 }))).toBe(11)
  })

  test('the loaded code counts as every byte', () => {
    expect(segments(at({ bytesRead: 700, codeLoaded: true }))).toBe(11)
  })

  test('the first frame lights the twelfth segment', () => {
    expect(segments(at({ bytesRead: 1000, codeLoaded: true, firstFrame: true }))).toBe(12)
  })
})

describe('segments, before the manifest is read', () => {
  test('nothing is lit and the countdown waits at T–03', () => {
    const reading = at({ manifest: 'reading', bytesTotal: 0 })
    expect(segments(reading)).toBe(0)
    expect(countdown(reading)).toBe('T–03')
  })
})

describe('segments, without a manifest (milestones)', () => {
  const dev = (input: Partial<ProgressInput>) =>
    at({ manifest: 'missing', bytesTotal: 0, ...input })
  test('check done = 1, code loaded = 11, first frame = 12', () => {
    expect(segments(dev({}))).toBe(1)
    expect(segments(dev({ codeLoaded: true }))).toBe(11)
    expect(segments(dev({ codeLoaded: true, firstFrame: true }))).toBe(12)
  })
  test('a manifest that lists no bytes falls back to milestones', () => {
    expect(segments(at({ bytesTotal: 0 }))).toBe(1)
  })
})

describe('countdown', () => {
  test.each([
    [0, 'T–03'],
    [333, 'T–03'],
    [334, 'T–02'],
    [666, 'T–02'],
    [667, 'T–01'],
    [1000, 'T–01'],
  ])('%i of 1000 bytes shows %s', (bytesRead, text) => {
    expect(countdown(at({ bytesRead }))).toBe(text)
  })

  test('T–01 holds until the first frame, then T–00', () => {
    expect(countdown(at({ bytesRead: 1000, codeLoaded: true }))).toBe('T–01')
    expect(countdown(at({ bytesRead: 1000, codeLoaded: true, firstFrame: true }))).toBe('T–00')
  })

  test('milestones: T–03 while the code loads, T–01 once it has', () => {
    expect(countdown(at({ manifest: 'missing', bytesTotal: 0 }))).toBe('T–03')
    expect(countdown(at({ manifest: 'missing', bytesTotal: 0, codeLoaded: true }))).toBe('T–01')
  })
})

describe('offerShown', () => {
  test('after plainOffer (8 s) since loading began, not before', () => {
    expect(motion.plainOffer).toBe(8000)
    expect(offerShown(0)).toBe(false)
    expect(offerShown(7999)).toBe(false)
    expect(offerShown(8000)).toBe(true)
  })
})
