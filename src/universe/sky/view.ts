// Where the visitor looks (feature 009, data-model.md › View), and how that moves: by a hand that drags,
// by the glide after it, and by steps of a button or a key. Angles in degrees, times in ms; `frame` is
// told the time, so nothing here has a clock.
import { skyMotion } from '../../../tokens/generated/sky.ts'
import { motion } from '../../../tokens/generated/tokens.ts'

/** The side where the Moon and the planets cross the sky: south from the north, and the reverse. */
export const frontOf = (lat: number) => (lat >= 0 ? 180 : 0)

interface Aim {
  turn: number
  up: number
}
/** On its way: `by` from `from`, since the first frame that saw it. */
interface Way {
  kind: 'step' | 'glide'
  from: Aim
  by: Aim
  since: number | null
  /** How long it takes. */
  lasts: number
}

const { glide, step: STEP, namesRest } = skyMotion
/** A longer frame than this (a tab that comes back) doesn't make the names jump. */
const LONGEST = 50
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const easeOut = (x: number) => 1 - (1 - x) ** 3

export type View = ReturnType<typeof createView>

export function createView() {
  let room = 0
  let way: Way | null = null
  let held = false
  /** A hand has moved the view, and nobody has been told where it came to rest. */
  let untold = false
  /** The view has moved since the last frame. */
  let moved = false
  let movedAt = -Infinity
  let last = -Infinity

  const bound = (up: number) => clamp(up, 0, room)

  const view = {
    front: 180,
    /** Added to `front`; it has no end. */
    turn: 0,
    /** Added to the opening height. */
    up: 0,
    /** How much of the names shows, 0 to 1. */
    names: 0,

    /** Anew, each time the sky opens. The names show, unless it comes without a move (`calm`). */
    open(lat: number, calm: boolean) {
      view.front = frontOf(lat)
      view.turn = view.up = view.names = 0
      way = null
      held = untold = false
      moved = !calm
      movedAt = -Infinity
    },

    /** How far up the view can go from the opening height; another window size changes it. */
    within(next: number) {
      room = next
      view.up = bound(view.up)
      // The way there may lead too far now.
      if (way) way.by.up = bound(way.from.up + way.by.up) - way.from.up
    },

    az: () => view.front + view.turn,
    stepping: () => way?.kind === 'step',
    /** Where a step will end, or where the view is. */
    target: (): Aim =>
      way?.kind === 'step'
        ? { turn: way.from.turn + way.by.turn, up: way.from.up + way.by.up }
        : { turn: view.turn, up: view.up },

    /** The names show again. */
    wake() {
      moved = true
    },

    /** The names have shown long enough, whatever the next frame's time says. */
    rested() {
      moved = false
      movedAt = -Infinity
    },

    /** A step of a button or a key; one more adds to a step on its way. */
    step(turn: number, up: number, atOnce: boolean): 'moved' | 'top' {
      const aim = view.target()
      const to = { turn: aim.turn + turn, up: bound(aim.up + up) }
      const top = up > 0 && aim.up >= room
      moved = true
      untold = false
      if (atOnce) {
        Object.assign(view, to)
        way = null
      } else if (!top)
        way = {
          kind: 'step',
          from: { turn: view.turn, up: view.up },
          by: { turn: to.turn - view.turn, up: to.up - view.up },
          since: null,
          lasts: STEP,
        }
      return top ? 'top' : 'moved'
    },

    /** A hand takes hold: everything stops under it. */
    hold() {
      held = true
      // A step was announced with where it would end.
      if (way?.kind === 'step') untold = true
      way = null
    },
    drag(turn: number, up: number) {
      view.turn += turn
      view.up = bound(view.up + up)
      moved = untold = true
    },
    /** Let go at this speed, in degrees per ms. */
    release(turn: number, up: number) {
      held = false
      if (Math.hypot(turn, up) <= glide.from) return
      const speed = {
        turn: clamp(turn, -glide.max, glide.max),
        up: clamp(up, -glide.max, glide.max),
      }
      const from = { turn: view.turn, up: view.up }
      way = {
        kind: 'glide',
        from,
        // At the top it goes less far in the same time, so it stops softly there.
        by: {
          turn: speed.turn * glide.decay,
          up: bound(from.up + speed.up * glide.decay) - from.up,
        },
        since: null,
        lasts: glide.decay * Math.log(Math.hypot(speed.turn, speed.up) / glide.stop),
      }
    },

    /** Ends every move without a word: the visitor is leaving. */
    still() {
      way = null
      held = untold = false
    },

    /** One frame. True when a hand's move came to rest in it. */
    frame(now: number, reduced: boolean): boolean {
      if (way) {
        const past = now - (way.since ??= now)
        const share =
          way.kind === 'step'
            ? easeOut(clamp(past / STEP, 0, 1))
            : 1 - Math.exp(-past / glide.decay)
        view.turn = way.from.turn + way.by.turn * share
        view.up = way.from.up + way.by.up * share
        moved = true
        if (past >= way.lasts) way = null
      }
      if (moved) movedAt = now
      moved = false
      const wanted = now - movedAt < namesRest ? 1 : 0
      const passed = clamp(now - last, 0, LONGEST)
      last = now
      view.names = reduced
        ? wanted
        : view.names + (wanted - view.names) * (1 - Math.exp(-passed / motion.duration.hover))
      const rests = untold && !held && !way
      if (rests) untold = false
      return rests
    },
  }
  return view
}
