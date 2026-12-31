import { beforeEach, describe, expect, test, vi } from 'vitest'
import { palette } from '../../tokens/generated/tokens.ts'
import { createWarpPainter } from '../../src/universe/warp/painter.ts'

// The stars on the way to Planet 404 (feature 011, research R5): streaks only, out of the lamp's place.
const calls: { move: [number, number][]; line: [number, number][]; fills: string[] } = {
  move: [],
  line: [],
  fills: [],
}
const cleared = vi.fn()
const ctx = {
  globalAlpha: 1,
  fillStyle: '',
  setTransform: () => {},
  clearRect: cleared,
  beginPath: () => {},
  stroke: () => {},
  fillRect: () => calls.fills.push(`${ctx.fillStyle} ${ctx.globalAlpha.toFixed(2)}`),
  moveTo: (x: number, y: number) => calls.move.push([x, y]),
  lineTo: (x: number, y: number) => calls.line.push([x, y]),
}
const painter = () => {
  vi.stubGlobal(
    'Path2D',
    class {
      arc() {}
    },
  )
  const made = createWarpPainter({ getContext: () => ctx } as unknown as HTMLCanvasElement)!
  made.resize(1000, 600, 1)
  return made
}
/** Mean length of the lines drawn. */
const long = () =>
  calls.line.reduce(
    (sum, [x, y], i) => sum + Math.hypot(x - calls.move[i]![0], y - calls.move[i]![1]),
    0,
  ) / calls.line.length

beforeEach(() => {
  calls.move = []
  calls.line = []
  calls.fills = []
  cleared.mockClear()
})

describe('stretch', () => {
  test('lines away from the point, longer the further it goes, and nothing else', () => {
    const p = painter()
    p.stretch(0.2, 300, 200, 0)
    const short = long()
    for (const [i, [x, y]] of calls.line.entries()) {
      const [fx, fy] = calls.move[i]!
      expect(Math.hypot(x - 300, y - 200)).toBeGreaterThan(Math.hypot(fx - 300, fy - 200))
      // The lamp's own place stays clear.
      expect(Math.hypot(fx - 300, fy - 200)).toBeGreaterThan(40)
    }
    calls.move = []
    calls.line = []
    p.stretch(1, 300, 200, 0)
    expect(long()).toBeGreaterThan(short * 3)
    expect(calls.fills).toEqual([])
  })

  test('reduced motion: only the night colour', () => {
    painter().stretch(0, 300, 200, 0.5)
    expect(calls.line).toEqual([])
    expect(calls.fills).toEqual([`${palette.hill} 0.50`])
  })

  test('cleared once when it is over', () => {
    const p = painter()
    p.stretch(1, 0, 0, 0)
    cleared.mockClear()
    p.stretch(0, 0, 0, 0)
    p.stretch(0, 0, 0, 0)
    expect(cleared).toHaveBeenCalledTimes(1)
  })
})
