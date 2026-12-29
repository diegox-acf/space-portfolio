// The lens (feature 009, research R6): from a direction in the sky to a point on the stage and back. A
// stereographic projection, so every shape stays true, also at 120° across. Pure numbers; the values
// are the picked study's. A direction is [north, west, up], one unit long (src/sky/horizon.ts).
import { skyMotion } from '../../../tokens/generated/sky.ts'
import type { Vec } from '../../sky/horizon.ts'
import { LAYOUT, type LayoutName } from '../observatory/places.ts'

const RAD = Math.PI / 180
/** The strip's height on the hill, in px. */
export const STRIP: Record<LayoutName, number> = { laptop: 72, phone: 152 }
/** How far under the ridge the horizon lies, as a share of the stage: the hill falls off to the sides. */
const UNDER: Record<LayoutName, number> = { laptop: 0.015, phone: 0.0875 }
/** At least this much of the sky's edge stays above the strip, in px. */
const CLEAR = 12
/** Behind the visitor: the projection runs away to infinity there. */
const BEHIND = 0.14

export interface Point {
  x: number
  y: number
}

export type Lens = ReturnType<typeof createLens>

export function createLens() {
  let layout: LayoutName = 'laptop'
  let width = 1
  let height = 1
  /** Px per unit. */
  let k = 1
  /** Where the lens itself looks, in degrees: half as high as the visitor, so the horizon curves little. */
  let centre = 0
  let middle = 0
  let opening = 30
  let looking = 30
  let horizon = 0
  let atRest = 0
  const at = { x: 0, y: 0 }
  const forward: Vec = [1, 0, 0]
  const right: Vec = [0, -1, 0]
  const up: Vec = [0, 0, 1]

  /** Points the middle of the picture `height` degrees up; answers where the horizon is, in px. */
  const tilt = (alt: number) => {
    centre = alt / 2
    at.y = middle + 2 * k * Math.tan(((alt - centre) / 2) * RAD)
    return at.y + 2 * k * Math.tan((centre / 2) * RAD)
  }
  const stretch = () => Math.cos(((looking - centre) / 2) * RAD) ** 2

  return {
    /** The stage's size; the picture may be wider than it at the right (research R7). */
    size(next: { width: number; height: number; layout: LayoutName }) {
      ;({ width, height, layout } = next)
      k = width / (4 * Math.tan((skyMotion.lens[layout] / 4) * RAD))
      middle = (height - STRIP[layout]) / 2
      at.x = width / 2
      const edge = Math.min(
        (LAYOUT[layout].ridge + UNDER[layout]) * height,
        height - STRIP[layout] - CLEAR,
      )
      let [low, high] = [5, 70]
      for (let i = 0; i < 30; i++) {
        const half = (low + high) / 2
        if (tilt(half) < edge) low = half
        else high = half
      }
      opening = low
      horizon = atRest = tilt(opening)
    },

    /** Looks toward `az` (degrees from north through east), `raised` degrees above the opening view. */
    aim(az: number, raised: number) {
      looking = Math.min(skyMotion.top, opening + raised)
      horizon = tilt(looking)
      const [a, c] = [az * RAD, centre * RAD]
      forward[0] = Math.cos(c) * Math.cos(a)
      forward[1] = -Math.cos(c) * Math.sin(a)
      forward[2] = Math.sin(c)
      right[0] = -Math.sin(a)
      right[1] = -Math.cos(a)
      up[0] = -Math.sin(c) * Math.cos(a)
      up[1] = Math.sin(c) * Math.sin(a)
      up[2] = Math.cos(c)
    },

    /** Where a direction lands, in px; false when it is behind the visitor. Nothing is allocated. */
    project(north: number, west: number, high: number, out: Point): boolean {
      const depth = 1 + north * forward[0] + west * forward[1] + high * forward[2]
      if (depth <= BEHIND) return false
      out.x = at.x + (2 * k * (north * right[0] + west * right[1])) / depth
      out.y = at.y - (2 * k * (north * up[0] + west * up[1] + high * up[2])) / depth
      return true
    },

    /** The direction under a point. */
    toward(x: number, y: number): Vec {
      const [p, q] = [(x - at.x) / (2 * k), (at.y - y) / (2 * k)]
      const r = p * p + q * q
      const part = (i: 0 | 1 | 2) =>
        ((1 - r) * forward[i] + 2 * p * right[i] + 2 * q * up[i]) / (1 + r)
      return [part(0), part(1), part(2)]
    },

    /** Px per degree at the middle of the picture, across and up: how a drag follows the hand. */
    perDegree: () => ({
      x: (k * RAD * Math.cos(Math.min(looking, 66) * RAD)) / stretch(),
      y: (k * RAD) / stretch(),
    }),

    /** The horizon under the middle of the picture, in px from the top. */
    horizon: () => horizon,
    /** How far it lies under its place in the opening view, in px: as far as the hill has sunk. */
    sunk: () => horizon - atRest,
    /** How high the opening view looks, in degrees: the horizon then lies on the hill's ridge. */
    opening: () => opening,
    /** How far up the view can go from there. */
    room: () => Math.max(0, skyMotion.top - opening),
    stage: () => ({ width, height, layout }),
  }
}
