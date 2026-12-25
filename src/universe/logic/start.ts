import { LAYOUT } from '../system/layout.ts'
import { nearestInRange, type Placed } from './range.ts'

// Where every flight starts (data-model.md › Start, FR-010, D-097): beside Earth, facing the sun, at
// the usual spot or, when something is in range there, the nearest clear one around Earth.

export interface StartSpot {
  x: number
  z: number
  heading: number
}

const S = LAYOUT.start
const RADIUS = Math.hypot(S.out, S.aside)
const ASIDE = Math.atan2(S.aside, S.out)

function spotAt(placed: readonly Placed[], turn: number): StartSpot {
  const earth = placed.find((p) => p.id === '/contact')
  const ex = earth?.x ?? 0
  const ez = earth?.z ?? 0
  const a = Math.atan2(ez, ex) + ASIDE + (turn * Math.PI) / 180
  const x = ex + Math.cos(a) * RADIUS
  const z = ez + Math.sin(a) * RADIUS
  return { x, z, heading: Math.atan2(x, z) }
}

/** The spot on Earth's far side from the sun, a little aside. */
export const usualSpot = (placed: readonly Placed[]) => spotAt(placed, 0)

export function startSpot(placed: readonly Placed[]): StartSpot {
  for (let turn = 0; turn <= 180; turn += S.step)
    for (const way of turn === 0 ? [0] : [turn, -turn]) {
      const spot = spotAt(placed, way)
      if (nearestInRange(spot, placed, null) === null) return spot
    }
  return usualSpot(placed)
}
