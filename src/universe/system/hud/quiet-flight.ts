import type { JourneyState } from '../../../state/journey-store.ts'
import type { TerminalState } from '../../../state/terminal-store.ts'

export type FlightNow = Pick<
  JourneyState,
  'phase' | 'autopilot' | 'inRange' | 'offer' | 'falling'
> &
  Pick<TerminalState, 'paused' | 'failed'> & {
    /** The first flight's hint or a note shows. */
    speaking: boolean
    /** The menu is open (feature 013). */
    menu: boolean
    terminal: TerminalState['phase']
  }

/** The ship flies freely, and nothing else speaks or covers it (feature 007, now-dom.md › The message). */
export const quietFlight = (now: FlightNow) =>
  now.phase === 'flying' &&
  !now.autopilot.open &&
  !now.autopilot.target &&
  !now.inRange &&
  !now.offer &&
  !now.falling &&
  !now.speaking &&
  !now.menu &&
  now.terminal === 'closed' &&
  !now.paused &&
  !now.failed
