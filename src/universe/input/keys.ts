// The flight keys (contracts/controls.md › Keyboard). The flight area listens only while it has
// focus (WCAG 2.1.4); this module turns its key events into held actions and commands. Keys are
// tracked by physical key, so releasing one of two keys bound to the same action (W and ↑, the two
// Shifts) keeps the action while the other is still held.

export type Held = 'up' | 'down' | 'left' | 'right' | 'boost'
export type KeyCommand = 'autopilot' | 'land' | 'camera' | 'terminal'

const HELD: Record<string, Held> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
}

const COMMANDS: Record<string, KeyCommand> = { f: 'autopilot', e: 'land', c: 'camera' }

export interface KeyInput {
  thrust: number
  turn: number
  boost: boolean
}

type KeyLike = {
  code: string
  key: string
  repeat: boolean
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  shiftKey?: boolean
  getModifierState?: (key: 'AltGraph') => boolean
}

/** The backtick, or the key left of 1 (D-106, D-112); typed with AltGr it is just a letter. */
const isBacktick = (event: KeyLike) =>
  !event.getModifierState?.('AltGraph') &&
  (event.key === '`' || (event.code === 'Backquote' && !event.shiftKey))

export interface KeyResult {
  /** The page should not act on it (no scroll on arrows or Space). */
  handled: boolean
  /** A held flight action that just started (or repeats). */
  held?: Held
  command?: KeyCommand
}

export interface FlightKeys {
  down: (event: KeyLike) => KeyResult
  /** Returns true when a held key was let go. */
  up: (code: string) => boolean
  /** Lets go of every key (focus left, Land, Meta). Returns true when any was held. */
  release: () => boolean
  read: (out: KeyInput) => void
}

export function createKeys(): FlightKeys {
  const held = new Set<string>()
  return {
    down: (event) => {
      // A key released while Meta is held sends no keyup (macOS): let go of everything.
      if (event.metaKey) held.clear()
      if (event.altKey || event.ctrlKey || event.metaKey) return { handled: false }
      const action = HELD[event.code]
      if (action) {
        held.add(event.code)
        return { handled: true, held: action }
      }
      if (event.key === ' ') return { handled: true }
      const command = isBacktick(event) ? 'terminal' : COMMANDS[event.key.toLowerCase()]
      if (!command || event.repeat) return { handled: false }
      return { handled: true, command }
    },
    up: (code) => held.delete(code),
    release: () => {
      const any = held.size > 0
      held.clear()
      return any
    },
    read: (out) => {
      const on = new Set([...held].map((code) => HELD[code]))
      out.thrust = (on.has('up') ? 1 : 0) - (on.has('down') ? 1 : 0)
      out.turn = (on.has('left') ? 1 : 0) - (on.has('right') ? 1 : 0)
      out.boost = on.has('boost')
    },
  }
}
