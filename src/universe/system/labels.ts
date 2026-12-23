// The destination labels (contracts/flight-dom.md › Layers): one element per destination with
// `data-dest`, placed with `style.translate` from projected points, written only when it moved by
// half a pixel or more. Only the nearest destination shows its kind line.
import type { Camera, Vector3 } from 'three'
import type { Destination } from '../logic/world.ts'
import type { Placed } from './assemble.ts'

interface Tag {
  element: HTMLElement
  kind: HTMLElement
  x: number
  y: number
  shown: boolean
  near: boolean
}

export interface Labels {
  place: (
    camera: Camera,
    placed: readonly Placed[],
    ship: { x: number; z: number },
    width: number,
    height: number,
    scratch: Vector3,
  ) => void
  /** The destination whose label is under a point, in client coordinates (a click on a label). */
  hit: (clientX: number, clientY: number) => string | null
  dispose: () => void
}

export function createLabels(layer: HTMLElement, destinations: readonly Destination[]): Labels {
  const tags: Tag[] = destinations.map((d) => {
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
    return { element, kind, x: NaN, y: NaN, shown: false, near: false }
  })

  return {
    place: (camera, placed, ship, width, height, scratch) => {
      let nearest = -1
      let best = Infinity
      for (let i = 0; i < placed.length; i++) {
        const p = placed[i]!
        const gap = Math.hypot(p.x - ship.x, p.z - ship.z) - p.size
        if (gap < best) {
          best = gap
          nearest = i
        }
      }
      for (let i = 0; i < placed.length; i++) {
        const p = placed[i]!
        const tag = tags[i]
        if (!tag) continue
        scratch.set(p.x, p.size + 0.6, p.z).project(camera)
        const show = scratch.z < 1 && Math.abs(scratch.x) < 1.1 && Math.abs(scratch.y) < 1.1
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
        const near = i === nearest
        if (near !== tag.near) {
          tag.near = near
          tag.kind.hidden = !near
          tag.element.toggleAttribute('data-near', near)
        }
      }
    },
    hit: (clientX, clientY) => {
      for (let i = tags.length - 1; i >= 0; i--) {
        const tag = tags[i]!
        if (!tag.shown) continue
        const box = tag.element.getBoundingClientRect()
        if (
          clientX >= box.left &&
          clientX <= box.right &&
          clientY >= box.top &&
          clientY <= box.bottom
        )
          return tag.element.dataset.dest ?? null
      }
      return null
    },
    dispose: () => {
      for (const tag of tags) tag.element.remove()
    },
  }
}
