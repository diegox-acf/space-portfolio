import { describe, expect, test, vi } from 'vitest'
import { direction } from '../../src/sky/horizon.ts'
import { drawCompass, DEGREE } from '../../src/universe/sky/compass.ts'
import { createLens } from '../../src/universe/sky/lens.ts'
import { drawNames, figureAt } from '../../src/universe/sky/names.ts'
import type { Box } from '../../src/universe/sky/paint.ts'
import { facing } from '../../src/universe/sky/look.ts'

// FR-018, FR-019; contracts/screen.md › What is drawn › Names.
const lens = createLens()
lens.size({ width: 1280, height: 800, layout: 'laptop' })
lens.aim(180, 0)
const ROOM: Box = [4, 62, 1276, 690]
const names = ['Orion', 'Lepus', 'Taurus', 'Vela']
const stands = (...at: [number, number][]) =>
  Float64Array.from(at.flatMap(([az, alt]) => [...direction(az, alt)]))

function board() {
  const printed: { text: string; x: number; y: number; alpha: number }[] = []
  const g = {
    globalAlpha: 1,
    measureText: (text: string) => ({ width: text.length * 9 }),
    strokeText: vi.fn(),
    fillText(text: string, x: number, y: number) {
      printed.push({ text, x, y, alpha: this.globalAlpha })
    },
  }
  return { g: g as unknown as CanvasRenderingContext2D, printed }
}
const draw = (at: Float64Array, amount: number, over = -1, taken: Box[] = []) => {
  const { g, printed } = board()
  drawNames(g, { names, stands: at, amount, over }, lens, ROOM, taken)
  expect(g.globalAlpha).toBe(1)
  return printed
}

describe('constellation names', () => {
  test('they show while the view moves, and not at rest', () => {
    const at = stands([180, 30], [150, 30], [210, 30], [180, 55])
    expect(draw(at, 1).map(({ text }) => text)).toEqual(['ORION', 'LEPUS', 'TAURUS', 'VELA'])
    expect(draw(at, 0)).toEqual([])
    expect(draw(at, 0.5)[0]!.alpha).toBeCloseTo(draw(at, 1)[0]!.alpha / 2)
  })

  test('the figure under a resting mouse shows its name alone', () => {
    const at = stands([180, 30], [150, 30], [210, 30], [180, 55])
    expect(draw(at, 0, 1).map(({ text }) => text)).toEqual(['LEPUS'])
  })

  test('the brightest gets its place first; one without room waits', () => {
    // All at the same spot: the second finds room under it, the others none.
    const same = stands([180, 30], [180, 30], [180, 30], [180, 30])
    expect(draw(same, 1).map(({ text }) => text)).toEqual(['ORION', 'LEPUS'])
  })

  test('clear of the observatory, the bar and the strip, and nothing below the horizon', () => {
    const at = { x: 0, y: 0 }
    lens.project(...direction(180, 30), at)
    const observatory: Box = [at.x - 100, at.y - 100, at.x + 100, 800]
    expect(draw(stands([180, 30], [180, 1], [180, -8], [0, 20]), 1, -1, [observatory])).toEqual([])
    lens.aim(180, 0)
    for (const { x, y } of draw(stands([180, 30], [140, 12], [220, 40], [130, 50]), 1)) {
      expect(y).toBeGreaterThan(ROOM[1])
      expect(y).toBeLessThan(ROOM[3])
      expect(x).toBeGreaterThan(ROOM[0])
    }
  })

  test('the nearest figure within reach is the one the mouse rests on', () => {
    const at = stands([180, 30], [150, 30], [210, 30], [180, -20])
    const spot = { x: 0, y: 0 }
    lens.project(...direction(150, 30), spot)
    expect(figureAt({ x: spot.x + 20, y: spot.y - 20 }, at, lens)).toBe(1)
    expect(figureAt({ x: spot.x + 60, y: spot.y + 60 }, at, lens)).toBe(-1)
    lens.project(...direction(180, -20), spot)
    expect(figureAt(spot, at, lens)).toBe(-1)
  })
})

describe('the compass', () => {
  const letters = (az: number) => {
    const { g, printed } = board()
    Object.assign(g, {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      fill: vi.fn(),
    })
    drawCompass(g, { width: 150, height: 40, dpr: 2 }, az)
    return printed
  }

  test('the way ahead is in the middle, and east is left of south', () => {
    const south = letters(180)
    expect(south.find(({ text }) => text === 'S')!.x).toBeCloseTo(75)
    expect(south.find(({ text }) => text === 'SE')!.x).toBeCloseTo(75 - 45 * DEGREE)
    expect(south.find(({ text }) => text === 'SW')!.x).toBeCloseTo(75 + 45 * DEGREE)
    expect(south.some(({ text }) => text === 'N')).toBe(false)
  })

  test('it is right across north, and after many turns', () => {
    for (const az of [0, 360, -720, 1080])
      expect(letters(az).find(({ text }) => text === 'N')!.x).toBeCloseTo(75)
    expect(letters(350).find(({ text }) => text === 'N')!.x).toBeCloseTo(75 + 10 * DEGREE)
  })
})

test('the direction in words', () => {
  expect(facing(135, 30)).toBe('Facing south-east, looking halfway up')
  expect(facing(-360, 12)).toBe('Facing north, looking low')
  expect(facing(540, 82)).toBe('Facing south, looking almost overhead')
})
