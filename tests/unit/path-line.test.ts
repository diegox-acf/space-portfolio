import { describe, expect, test } from 'vitest'
import { createPathLine } from '../../src/universe/system/path-line.ts'
import type { AutopilotRun } from '../../src/universe/logic/autopilot.ts'

// The dotted path reuses its buffers: no new GPU buffer per frame (US2 review).
const run: AutopilotRun = {
  target: '/a',
  side: 0,
  bow: 0.12,
  off: 0,
  p0x: 0,
  p0z: 10,
  cx: 5,
  cz: 5,
  ex: 10,
  ez: 0,
  t: 0,
  duration: 2,
  speed: 0,
}

describe('the autopilot path line', () => {
  test('updates its dash distances in place and hides without a run', () => {
    const path = createPathLine()
    const geometry = path.object.geometry
    path.update(run, 0)
    const distance = geometry.getAttribute('lineDistance')
    expect(path.object.visible).toBe(true)
    path.update(run, 0.5)
    expect(geometry.getAttribute('lineDistance')).toBe(distance)
    expect(distance.getX(distance.count - 1)).toBeGreaterThan(0)
    path.update(null, 0)
    expect(path.object.visible).toBe(false)
  })
})
