import { describe, expect, test, vi } from 'vitest'
import { dotSize, drawPrintIn, printGrid } from '../../src/universe/print-in.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// S4, the halftone print-in (motion.md; research R9): dots that grow until they join.
const cells = Array.from({ length: 400 }, (_, n) => [n % 20, Math.floor(n / 20)] as const)

describe('the print-in dots', () => {
  test('nothing at the start, every dot whole at the end', () => {
    for (const [i, j] of cells) {
      expect(dotSize(0, i, j)).toBe(0)
      expect(dotSize(1, i, j)).toBe(dotSize(1, 0, 0))
      expect(dotSize(1, i, j)).toBeGreaterThan(0.6)
    }
  })

  test('each dot only grows, and they don\u2019t all start together', () => {
    for (const [i, j] of cells)
      for (let p = 0; p < 1; p += 0.05)
        expect(dotSize(p + 0.05, i, j)).toBeGreaterThanOrEqual(dotSize(p, i, j))
    const early = cells.filter(([i, j]) => dotSize(0.1, i, j) > 0).length
    expect(early).toBeGreaterThan(0)
    expect(early).toBeLessThan(cells.length)
  })

  test('the grid has the token\u2019s cells across the short side, and reaches past every edge', () => {
    const { cell, columns, rows } = printGrid(1280, 720)
    expect(cell).toBeCloseTo(720 / motion.print.cells, 0)
    expect((columns - 1) * cell).toBeGreaterThanOrEqual(1280)
    expect((rows - 1) * cell).toBeGreaterThanOrEqual(720)
  })

  test('at the end the dots cover every point', () => {
    const { cell, columns, rows } = printGrid(300, 200)
    const covered = (x: number, y: number) => {
      for (let i = 0; i < columns; i++)
        for (let j = 0; j < rows; j++) {
          const dx = i * cell + (j % 2 ? cell / 2 : 0) - x
          if (Math.hypot(dx, j * cell - y) <= dotSize(1, i, j) * cell) return true
        }
      return false
    }
    for (let x = 0; x <= 300; x += 7)
      for (let y = 0; y <= 200; y += 7) expect(covered(x, y), `${x},${y}`).toBe(true)
  })
})

describe('what is copied (feature 009)', () => {
  const canvas = (width: number) => ({ width, height: 800 }) as HTMLCanvasElement
  function print(behind: HTMLCanvasElement | null, scene: HTMLCanvasElement) {
    const context = new Proxy({} as Record<string, unknown>, {
      get: (own, key: string) =>
        (own[key] ??= vi.fn(() => ({ addColorStop: () => {} }))) as unknown,
    })
    const target = { ...canvas(1280), getContext: () => context } as unknown as HTMLCanvasElement
    drawPrintIn(target, scene, behind, 0.5, true)
    return (context['drawImage'] as ReturnType<typeof vi.fn>).mock.calls.map(([layer]) => layer)
  }

  test('the night sky lies under the 3D hill', () => {
    const [sky, hill] = [canvas(2560), canvas(1280)]
    expect(print(sky, hill)).toEqual([sky, hill])
    expect(print(sky, hill)[0]).toBe(sky)
  })

  test('a canvas with nothing in it is left out: copying one is an error', () => {
    const hill = canvas(1280)
    expect(print(canvas(0), hill)).toEqual([hill])
    expect(print(null, hill)).toEqual([hill])
  })
})
