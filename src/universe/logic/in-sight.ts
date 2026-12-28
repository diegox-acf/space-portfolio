import type { Phase } from '../../state/journey-store.ts'

// Whether the visitor's ship is on the screen, for their pointer (feature 008, data-model.md › `ship`
// by phase): with a ship in sight a second rocket would only confuse (D-131).

/**
 * In a landing and a take-off it goes and comes with the camera, so the scene says when
 * (system/scene.tsx); until then it stays as it `was`.
 */
export function shipInSight(phase: Phase, was: boolean): boolean {
  switch (phase) {
    case 'hero':
    case 'parked':
    case 'landed':
    // Tonight's sky has no ship.
    case 'turning':
    case 'sky':
      return false
    case 'landing':
    case 'takingOff':
      return was
    case 'warping':
    case 'returning':
    case 'printing':
    case 'flying':
    case 'approaching':
    case 'trapped':
      return true
  }
}

/** The 2D layer over everything plays: a warp, or S2's circle. */
export const coversPage = (phase: Phase): boolean =>
  phase === 'warping' || phase === 'returning' || phase === 'trapped'
