// What the 3D tells the visitor's pointer about the flight (feature 008, data-model.md › Pointer store).
import { atPlace, journeyStore, type Phase } from '../state/journey-store.ts'
import { pointerStore, type Hole } from '../state/pointer-store.ts'
import { coversPage, shipInSight } from './logic/in-sight.ts'

/** Where a hole may pull the pointer: the hero, and beside the open `/dev/null` card (FR-013). */
const pulls = (phase: Phase) => phase === 'hero' || phase === 'landed'

/** Tells the pointer of every change of the flight, from now until the 3D stops. */
export function followJourney(): () => void {
  const pointer = pointerStore().getState()
  const say = () => {
    const { phase } = journeyStore().getState()
    const { ship, hole } = pointerStore().getState()
    pointer.tell({
      ship: shipInSight(phase, ship),
      warp: coversPage(phase),
      hole: pulls(phase) ? hole : null,
    })
  }
  say()
  const unsubscribe = journeyStore().subscribe(() => {
    say()
    // A card, a prompt or a menu comes and goes with the flight, also under a still mouse.
    pointer.look()
  })
  return () => {
    unsubscribe()
    pointer.stop()
  }
}

/** The scene's word on the ship while it lands or takes off, when only the camera knows. */
export function tellShip(seen: boolean): void {
  const { ship, tell } = pointerStore().getState()
  if (ship === seen) return
  const { phase } = journeyStore().getState()
  if (atPlace(phase) && phase !== 'landed') tell({ ship: seen })
}

/** Each frame, with the same object: its place changes inside it. */
export function pullPointer(hole: Hole): void {
  const now = pointerStore().getState()
  if (now.hole !== hole && pulls(journeyStore().getState().phase)) now.tell({ hole })
}

/** A pen in the air points like a mouse; pressed, it is a finger (contracts/launch.md › In space). */
export const hovers = ({ pointerType, buttons }: { pointerType: string; buttons: number }) =>
  pointerType === 'mouse' || (pointerType === 'pen' && buttons === 0)
