// What the HUD shows about the gravity trap (feature 006, trap.md): the warning while the ship falls,
// and the words on S2's closed picture. A screen reader hears both from the live region.
import { useVoid } from '../../../state/void-store.ts'

export const WARNING = 'Too close! Only the autopilot gets you out'
/** The note after S2. */
export const FREED = 'You were freed from memory. Try the autopilot.'

export function TrapWarning() {
  return (
    <p className="void-warning" aria-hidden="true">
      {WARNING}
    </p>
  )
}

export function TrapWords() {
  const named = useVoid((state) => state.named)
  return named ? (
    <p className="void-caught" aria-hidden="true">
      garbage-collected
    </p>
  ) : null
}
