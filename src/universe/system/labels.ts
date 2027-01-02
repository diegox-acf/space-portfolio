// The destination labels (contracts/flight-dom.md › Layers): one element per destination with
// `data-dest`, placed with `style.translate` from projected points, written only when it moved by
// half a pixel or more. Only the nearest destination shows its kind line. The names close to Earth wait
// until Earth is big enough on screen, and a dashed ring pulses around the newest mission (FR-010).
import { MathUtils, type PerspectiveCamera, type Vector3 } from 'three'
import { motion } from '../../../tokens/generated/tokens.ts'
import { stepsAside, type Placed } from '../logic/range.ts'

const P = motion.pointing
/** How much the newest mission's ring grows in one pulse. */
const RING_GROWTH = 0.5

/** Something with a name on it: a destination, or a body with only a note. */
export interface Named {
  id: string
  name: string
  kind: string
  label: string
  /** Close to Earth: its name waits until Earth is big enough on screen (FR-014). */
  nearEarth: boolean
}

interface Tag {
  element: HTMLElement
  kind: HTMLElement
  x: number
  y: number
  shown: boolean
  near: boolean
  pointed: boolean
  /** Its size, measured when it first shows and when its kind comes or goes. */
  width: number
  height: number
}

export interface Labels {
  place: (
    camera: PerspectiveCamera,
    /** In the labels' order; null for what isn't there to see (the other area's places). */
    placed: readonly (Placed | null)[],
    ship: { x: number; z: number },
    width: number,
    height: number,
    scratch: Vector3,
    /** The newest mission's ring: how far into its pulse (0 to 1, 0 holds it still), or none. */
    pulse: number | null,
    /** What the reticle is on: its own label is there instead (hud/reticle.tsx). */
    pointed: string | null,
    /** What the land prompt names: it carries the kind line, before whatever is nearest. */
    inRange: string | null,
  ) => void
  /** One more name, after the others (Planet 404's, once the ship is out there). */
  add: (d: Named) => void
  /** The place whose name is under a point of the layer. */
  hit: (x: number, y: number) => string | null
  dispose: () => void
}

/** Labels for `named`, in the same order as the places given to `place()`. */
export function createLabels(
  layer: HTMLElement,
  names: readonly Named[],
  newest: string | null,
): Labels {
  const named = [...names]
  const earth = named.findIndex((d) => d.kind === 'earth')
  const newestAt = named.findIndex((d) => d.id === newest)
  const ring = document.createElement('div')
  ring.className = 'flight-newest'
  ring.hidden = true
  layer.append(ring)
  let ringShown = false
  let ringSize = 0
  const tagFor = (d: Named): Tag => {
    const element = document.createElement('div')
    element.className = 'flight-label'
    element.dataset.dest = d.id
    element.dataset.kind = d.kind
    const name = document.createElement('span')
    name.className = 'flight-label-name'
    name.textContent = d.name
    const kind = document.createElement('span')
    kind.className = 'flight-label-kind'
    kind.textContent = d.label
    kind.hidden = true
    element.append(name, kind)
    element.hidden = true
    layer.append(element)
    return {
      element,
      kind,
      x: NaN,
      y: NaN,
      shown: false,
      near: false,
      pointed: false,
      width: 0,
      height: 0,
    }
  }
  const tags = named.map(tagFor)

  return {
    add: (d) => {
      named.push(d)
      tags.push(tagFor(d))
    },
    place: (camera, placed, ship, width, height, scratch, pulse, pointed, inRange) => {
      /** World units to pixels at a distance of 1. */
      const scale = height / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2))
      const pixels = (p: Placed) =>
        (p.radius / Math.max(0.1, scratch.set(p.x, p.y, p.z).distanceTo(camera.position))) * scale
      const home = earth >= 0 ? placed[earth] : null
      const roomAtEarth = home ? pixels(home) >= P.namesFrom : false

      const target = pulse !== null && newestAt >= 0 ? placed[newestAt] : null
      let ringNow = false
      if (target) {
        const size = pixels(target) * 2 + P.reticlePad
        scratch.set(target.x, target.y, target.z).project(camera)
        ringNow = scratch.z < 1 && Math.abs(scratch.x) < 1.1 && Math.abs(scratch.y) < 1.1
        if (ringNow) {
          const grow = pulse ?? 0
          ring.style.scale = (1 + grow * RING_GROWTH).toFixed(3)
          ring.style.opacity = (1 - grow * 0.9).toFixed(2)
          // Its size is layout: written only when it really changed.
          if (Math.abs(size - ringSize) >= 0.5) {
            ringSize = size
            ring.style.width = ring.style.height = `${size.toFixed(1)}px`
          }
          const x = ((scratch.x + 1) / 2) * width
          const y = ((1 - scratch.y) / 2) * height
          ring.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
        }
      }
      if (ringNow !== ringShown) {
        ringShown = ringNow
        ring.hidden = !ringNow
      }

      /** Waiting for Earth to be big enough on screen. */
      const waits = (i: number) => !roomAtEarth && (named[i]?.nearEarth ?? false)

      let nearest = -1
      let best = Infinity
      for (let i = 0; i < placed.length; i++) {
        const p = placed[i]
        if (!p?.landable || waits(i) || stepsAside(ship, p)) continue
        if (p.id === inRange) {
          nearest = i
          break
        }
        const gap = Math.hypot(p.x - ship.x, p.z - ship.z) - p.radius
        if (gap < best) {
          best = gap
          nearest = i
        }
      }
      // Every name, also one whose place isn't given now: Planet 404's, back inside the edge.
      for (const [i, tag] of tags.entries()) {
        const p = placed[i]
        // Just over the body; small things carry their name closer.
        if (p) scratch.set(p.x, p.y + p.radius + Math.min(0.6, p.radius * 0.6), p.z).project(camera)
        const show =
          p !== null &&
          p !== undefined &&
          !waits(i) &&
          scratch.z < 1 &&
          Math.abs(scratch.x) < 1.1 &&
          Math.abs(scratch.y) < 1.1
        if (show !== tag.shown) {
          tag.shown = show
          tag.element.hidden = !show
        }
        if (!show) continue
        const x = ((scratch.x + 1) / 2) * width
        const y = ((1 - scratch.y) / 2) * height
        // Written only when it moved by half a pixel or more (NaN at first: always written).
        if (!(Math.abs(x - tag.x) < 0.5 && Math.abs(y - tag.y) < 0.5)) {
          tag.x = x
          tag.y = y
          tag.element.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
        }
        const isPointed = p.id === pointed
        if (isPointed !== tag.pointed) {
          tag.pointed = isPointed
          // Out of sight, but still there: the pointer may be on the name itself.
          tag.element.toggleAttribute('data-pointed', isPointed)
        }
        const near = i === nearest
        if (near !== tag.near) {
          tag.near = near
          tag.width = 0
          tag.kind.hidden = !near
          tag.element.toggleAttribute('data-near', near)
        }
      }
    },
    hit: (x, y) => {
      for (let i = tags.length - 1; i >= 0; i--) {
        const tag = tags[i]!
        if (!tag.shown) continue
        // It sits centred over its point. Asked every frame, so it isn't measured every time.
        if (tag.width === 0) {
          tag.width = tag.element.offsetWidth
          tag.height = tag.element.offsetHeight
        }
        if (Math.abs(x - tag.x) <= tag.width / 2 && y <= tag.y && y >= tag.y - tag.height)
          return tag.element.dataset.dest ?? null
      }
      return null
    },
    dispose: () => {
      for (const tag of tags) tag.element.remove()
      ring.remove()
    },
  }
}
