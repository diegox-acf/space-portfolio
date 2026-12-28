// The pointer's drawing (contracts/pointer.md › The layer): the study's rocket, its docking ring, the
// dots of its trail and the stamps of a press. Everything is moved with CSS transforms on whole
// elements: a transform inside an SVG costs a layout in most frames (research R1).
import { motion, palette } from '../../tokens/generated/tokens.ts'
import type { Rocket } from './motion.ts'
import { FLAME, MARK, RING, ROCKET, type Shape } from './shapes.ts'

const C = motion.cursor
/** The flame starts at the back of the body. */
const FLAME_AT = -30

export interface Drawing {
  /** The nose, in client px. Called in the mouse's own event (FR-002). */
  place: (x: number, y: number) => void
  dock: (docked: boolean) => void
  /** Reduced motion: the ring stands still (FR-020). */
  calm: (calm: boolean) => void
  /** Everything that follows the nose. */
  follow: (rocket: Rocket, now: number) => void
  /** One ring that grows and fades where the mouse was pressed. */
  stamp: (x: number, y: number) => void
  /** Trail and stamps go at once: nothing is left behind (contract › Behaviour). */
  clear: () => void
  /** Puts the layer above a dialog that has just opened (research R3). */
  raise: () => void
  remove: () => void
}

const edged = ({ fill, d, edge }: Shape) => {
  const paint = `fill="${palette[fill]}" stroke="${palette.ink}" stroke-width="${edge}" stroke-linejoin="round"`
  return typeof d === 'string'
    ? `<path d="${d}" ${paint}/>`
    : `<circle cx="${d.x}" r="${d.r}" ${paint}/>`
}
const ring =
  `<circle r="${RING.r}" fill="none" stroke="${palette.ink}" stroke-width="${RING.edge}"/>` +
  `<circle r="${RING.r}" fill="none" stroke="${palette.sun}" stroke-width="${RING.line}" stroke-dasharray="${RING.dash}"/>`
const line = (width: number, colour: string) =>
  `<path d="${MARK.d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`
const mark =
  line(MARK.edge, palette.ink) +
  line(MARK.line, palette.sun) +
  `<circle r="${MARK.dot.r}" fill="${palette.sun}" stroke="${palette.ink}" stroke-width="${MARK.dot.edge}"/>`
const dot = (i: number) =>
  `<circle r="2.25" fill="${i % 2 ? palette.sun : palette.orange}" stroke="${palette.ink}" stroke-width="1.5"/>`

const svg = (name: string, inside: string) =>
  `<svg class="${name}" width="1" height="1">${inside}</svg>`
const times = (n: number, make: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => make(i)).join('')

/** Whether the browser can lift the layer above a modal dialog. */
export const canRise = () => typeof HTMLElement.prototype.showPopover === 'function'

export function createDrawing(): Drawing {
  const layer = document.createElement('div')
  layer.className = 'ship-cursor'
  layer.setAttribute('aria-hidden', 'true')
  layer.style.setProperty('--cursor-fade', `${C.ring.fade}ms`)
  layer.style.setProperty('--cursor-turn', `${C.ring.turn}ms`)
  layer.innerHTML =
    times(C.trail.dots, (i) => svg('cursor-dot', dot(i))) +
    '<div class="cursor-at">' +
    svg('cursor-ring', ring) +
    `<div class="cursor-ship">${svg('cursor-flame', edged(FLAME))}${svg('cursor-body', ROCKET.map(edged).join(''))}</div>` +
    svg('cursor-mark', mark) +
    '</div>' +
    times(C.stamp.count, () => svg('cursor-stamp', ring))
  const all = (selector: string) => [...layer.querySelectorAll<SVGElement>(selector)]
  const one = (selector: string) => layer.querySelector<HTMLElement>(selector)!
  const at = one('.cursor-at')
  const ship = one('.cursor-ship')
  const flame = one('.cursor-flame')
  const aim = one('.cursor-mark')
  const dots = all('.cursor-dot')
  const stamps = all('.cursor-stamp')
  let next = 0
  if (canRise()) layer.popover = 'manual'
  document.body.append(layer)
  const show = () => canRise() && layer.showPopover()
  show()

  return {
    place: (x, y) => {
      at.style.transform = `translate(${x}px,${y}px)`
    },
    dock: (docked) => void layer.toggleAttribute('data-dock', docked),
    calm: (calm) => void layer.toggleAttribute('data-calm', calm),
    follow: ({ angle, press, long, wide, flame: burn, dots: places }, now) => {
      const size = `${(press * long).toFixed(3)},${(press * wide).toFixed(3)}`
      ship.style.transform = `rotate(${angle.toFixed(2)}deg) scale(${size})`
      aim.style.transform = `scale(${press.toFixed(3)})`
      flame.style.transform = `translateX(${FLAME_AT}px) scaleX(${burn.toFixed(3)})`
      dots.forEach((element, i) => {
        const { x, y, at: born } = places[i]!
        const left = 1 - (now - born) / C.trail.gone
        element.style.opacity = left > 0 ? (left * 0.9).toFixed(2) : '0'
        if (left > 0)
          element.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(left * 1.2 + 0.3).toFixed(2)})`
      })
    },
    stamp: (x, y) => {
      const element = stamps[next++ % stamps.length]!
      const put = `translate(${x}px,${y}px)`
      element.animate?.(
        [
          { transform: `${put} scale(0.3)`, opacity: 1 },
          { transform: `${put} scale(1.7)`, opacity: 0 },
        ],
        { duration: C.stamp.gone, easing: motion.easing.slide.css },
      )
    },
    clear: () => {
      for (const element of dots) element.style.opacity = '0'
      for (const element of stamps)
        for (const going of element.getAnimations?.() ?? []) going.cancel()
    },
    raise: () => {
      if (!canRise()) return
      layer.hidePopover()
      show()
    },
    remove: () => layer.remove(),
  }
}
