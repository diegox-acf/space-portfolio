import type { CameraView } from '../../state/journey-storage.ts'
import type { Handover } from '../../state/pointer-store.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { smooth } from './fall-path.ts'
import { shipPose, type ShipPose } from './ship-pose.ts'
import type { WarpRun } from './warp.ts'

// The visitor's own rocket in the launch (feature 008, data-model.md › Lead; D-132, D-135): it leaves
// where the pointer was, flies ahead through the stars and ends exactly where the ship waits.

const L = motion.lead
const RAD = Math.PI / 180
const UP = -90
/** The drawn rocket's own length and span, in px (cursor/shapes.ts). */
const LONG = 33
const WIDE = 30
/** The flame flickers by this share of its length, once in so many ms (study). */
const FLICKER = { share: 0.16, every: 23 }

export interface Puff {
  x: number
  y: number
  size: number
  /** When it was left behind, on the lead's clock. */
  at: number
}

/** The ship's place as the turn needs it: around the middle of its body. */
interface End {
  x: number
  y: number
  angle: number
  length: number
  span: number
}

export interface Lead {
  /** The nose, in px, and the way it points, in degrees. */
  x: number
  y: number
  angle: number
  /** Its length and width; 1 is the pointer's. */
  long: number
  wide: number
  /** The flame's length: 1 burns fully. */
  flame: number
  /** 1 until the flash, then it fades under it. */
  alpha: number
  /** Milliseconds since the start, also while the warp holds. */
  clock: number
  /** A ring of places: the oldest is used again. */
  puffs: Puff[]
  next: number
  from: Handover
  view: CameraView
  width: number
  height: number
  /** Where the ship is if it faces up, and where it is once its heading is known. */
  guess: End
  known: End | null
  heading: number | null
  knownAt: number
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** From `a` to `b` the short way round, −180 to 180. */
const between = (a: number, b: number) => ((((b - a + 180) % 360) + 360) % 360) - 180

function endOf({ x, y, angle, length, span }: ShipPose): End {
  const half = length / 2
  return {
    x: x - Math.cos(angle * RAD) * half,
    y: y - Math.sin(angle * RAD) * half,
    angle,
    length,
    span,
  }
}

export function createLead(from: Handover, view: CameraView, width: number, height: number): Lead {
  return {
    ...from,
    long: 1,
    wide: 1,
    flame: 0,
    alpha: 1,
    clock: 0,
    puffs: Array.from({ length: Math.ceil(L.puffs.gone / L.puffs.every) + 1 }, () => ({
      x: 0,
      y: 0,
      size: 1,
      at: -Infinity,
    })),
    next: 0,
    from,
    view,
    width,
    height,
    guess: endOf(shipPose(view, 0, width, height)),
    known: null,
    heading: null,
    knownAt: 0,
  }
}

/** The window changed: the ship will be somewhere else. */
export function sizeLead(lead: Lead, width: number, height: number): void {
  lead.width = width
  lead.height = height
  lead.guess = endOf(shipPose(lead.view, 0, width, height))
  if (lead.heading !== null) lead.known = endOf(shipPose(lead.view, lead.heading, width, height))
}

/** Where the nose is at `p` of the run; `late` says how far a heading counts by now. */
function noseAt(lead: Lead, p: number, late: number, out: { x: number; y: number }): void {
  const { from, guess, known, height } = lead
  const end = known ?? guess
  const straight = (L.leave.straight * p) / L.leave.until
  const turned = (UP + between(UP, end.angle) * smooth(L.turn, 1, p) * late) * RAD
  const half = mix(guess.length, end.length, late) / 2
  const below = L.rise.height * height * (1 - smooth(L.rise.from, 1, p))
  const x = mix(guess.x, end.x, late) + Math.cos(turned) * half
  const y = mix(guess.y, end.y, late) + Math.sin(turned) * half + below
  const k = smooth(0, L.leave.until, p)
  out.x = mix(from.x + Math.cos(from.angle * RAD) * straight, x, k)
  out.y = mix(from.y + Math.sin(from.angle * RAD) * straight, y, k)
}

const soon = { x: 0, y: 0 }

/** Follows the warp's clock. `heading` is the waiting ship's, or null until the solar system knows. */
export function stepLead(lead: Lead, run: WarpRun, heading: number | null): void {
  const { stage } = run
  const p = stage === 'run' ? run.elapsed / run.runMs : 1
  const before = lead.clock
  lead.clock = run.elapsed + run.held
  if (heading !== null && heading !== lead.heading) {
    lead.heading = heading
    lead.known = endOf(shipPose(lead.view, heading, lead.width, lead.height))
    lead.knownAt = before
  }
  const revealed = stage === 'reveal' || stage === 'done'
  // A heading that comes late is approached; under the flash, and from above only, it may jump.
  const since = revealed ? 1 : smooth(0, L.late, lead.clock - lead.knownAt)
  const late = lead.known ? since : 0
  const end = lead.known ?? lead.guess

  noseAt(lead, p, late, lead)
  const { at, peak } = L.size
  const grown = smooth(0, at, p)
  const settled = smooth(at, 1, p)
  lead.long = mix(mix(1, peak, grown), mix(lead.guess.length, end.length, late) / LONG, settled)
  lead.wide = mix(mix(1, peak, grown), mix(lead.guess.span, end.span, late) / WIDE, settled)

  // Its own angle, then the way it flies, then up, and at last the ship's.
  noseAt(lead, Math.min(1, p + L.angle.ahead), late, soon)
  const way = Math.atan2(soon.y - lead.y, soon.x - lead.x) / RAD
  const own = lead.from.angle
  let to = own + between(own, way) * smooth(L.angle.from, L.angle.way, p)
  to += between(to, UP) * smooth(L.angle.upFrom, L.angle.up, p)
  to += between(UP, end.angle) * smooth(L.turn, 1, p) * late
  // Where the way is opposite to its nose, it takes its time to turn round. A skip jumps in time too.
  const most = revealed ? 180 : (L.angle.most * (lead.clock - before)) / 1000
  const turn = between(lead.angle, to)
  lead.angle = between(0, lead.angle + Math.max(-most, Math.min(most, turn)))

  lead.flame = smooth(0, L.flame, p) * (1 + FLICKER.share * Math.sin(lead.clock / FLICKER.every))
  lead.alpha = revealed ? Math.max(0, 1 - run.revealed / (run.revealMs * L.under)) : 1
  if (p < L.puffs.until) leavePuff(lead)
}

function leavePuff(lead: Lead): void {
  const { puffs, clock, long, angle } = lead
  const last = puffs[(lead.next + puffs.length - 1) % puffs.length]!
  if (clock - last.at < L.puffs.every) return
  const puff = puffs[lead.next]!
  puff.x = lead.x - Math.cos(angle * RAD) * L.puffs.behind * long
  puff.y = lead.y - Math.sin(angle * RAD) * L.puffs.behind * long
  puff.size = long
  puff.at = clock
  lead.next = (lead.next + 1) % puffs.length
}
