import type { Name } from '../../src/audio/effects.ts'
import { expect, test } from '@playwright/test'
import { openLab, render } from './support/sound.ts'

// How loud each sound is, against the listening page Diego picked from (feature 010, SC-003, FR-013,
// contracts/moments.md › Loudness). Nothing plays: the browser renders the sounds and measures them.
test.skip(({ isMobile }) => isMobile, 'the same numbers on any screen')

const LOUDEST: Record<Exclude<Name, 'hum'>, number> = {
  launch: -19,
  trip: -19,
  trap: -17,
  land: -13,
  turn: -27,
  press: -17,
  switch: -20,
  key: -27,
  cardOpen: -25,
  cardClose: -25,
  zip: -22,
  asteroid: -26,
  crack: -21,
  collected: -21,
}

test.beforeEach(({ page }) => openLab(page))

test('every sound is as loud as in the study, and still there on a small speaker', async ({
  page,
}) => {
  const far: string[] = []
  for (const [name, expected] of Object.entries(LOUDEST) as [Exclude<Name, 'hum'>, number][]) {
    const { loudest, phone } = await render(page, { seconds: 5, cues: [{ name }] })
    if (Math.abs(loudest - expected) > 3)
      far.push(`${name}: ${loudest.toFixed(1)}, not ${expected}`)
    if (phone < -36) far.push(`${name}: ${phone.toFixed(1)} on a phone`)
  }
  expect(far).toEqual([])
})

test('the chords stay behind everything, and the hum is steady', async ({ page }) => {
  const chords = await render(page, { seconds: 40, chords: true, from: 10 })
  expect(Math.abs(chords.average + 29)).toBeLessThan(3)
  expect(chords.phoneAverage).toBeGreaterThan(-36)
  const hum = await render(page, { seconds: 6, cues: [{ name: 'hum', at: 1 }], from: 2 })
  expect(Math.abs(hum.average + 23)).toBeLessThan(3)
  expect(hum.loudest - hum.average).toBeLessThan(1)
})

test('with reduced motion a movement is one breath (FR-014)', async ({ page }) => {
  for (const name of ['launch', 'trip', 'turn'] as const) {
    const { loudest } = await render(page, { seconds: 2, cues: [{ name, how: { calm: true } }] })
    expect(Math.abs(loudest + 28), name).toBeLessThan(3)
  }
})

test('everything at once doesn’t distort (SC-003), and a phone gets 3 dB less', async ({
  page,
}) => {
  const cues = [{ name: 'launch' as Name, at: 1 }]
  for (let i = 0; i < 12; i++)
    cues.push(
      { name: 'zip', at: 2 + i * 0.05 },
      { name: 'press', at: 2.1 + i * 0.05 },
      { name: 'land', at: 2.5 + i * 0.05 },
    )
  const all = await render(page, { seconds: 6, chords: true, cues })
  expect(all.peak).toBeLessThan(-1)
  const phone = await render(page, { seconds: 6, chords: true, cues, loudness: 0.708 })
  expect(all.average - phone.average).toBeCloseTo(3, 0)
})
