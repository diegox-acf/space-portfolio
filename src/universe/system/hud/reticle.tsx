'use client'

// The reticle and the printed label of the place the visitor points at (landing-dom.md › Reticle and
// label; FR-012 to FR-016). The scene says each frame what is pointed at and where; this draws it
// with transforms only. React renders only when the place changes, which also replays the snap.
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { pointerStore } from '../../../state/pointer-store.ts'
import { labelPlace, placeLabel, type ShownLabel } from '../../logic/label-place.ts'
import { flightRuntime, paintPointing, type PointingView } from '../runtime.ts'

/** The size the ring is drawn at; a transform gives it the real one. */
const DRAWN = 100
const RING = 'M40 0A40 40 0 1 1 -40 0A40 40 0 1 1 40 0'
const TICKS = 'M0-50V-38M0 50V38M-50 0H-38M50 0H38'
const px = (value: number) => value.toFixed(1)

type Shown = Pick<PointingView, 'id' | 'name' | 'kind' | 'held'>

export function Reticle() {
  const [shown, setShown] = useState<Shown | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const ring = useRef<SVGGElement>(null)
  const leader = useRef<SVGGElement>(null)
  const label = useRef<HTMLDivElement>(null)
  const view = useRef<PointingView | null>(null)
  const last = useRef<Shown | null>(null)
  /** The label as it is on screen, and the screen it was measured on. */
  const printed = useRef<ShownLabel>({ id: '', at: labelPlace(), width: 0, height: 0 })
  const screen = useRef({ width: 0, height: 0 })

  const draw = useCallback(() => {
    const now = view.current
    if (!now || !ring.current) return
    const { x, y, size: across, stretch, angle } = now.reticle
    const scale = across / DRAWN
    const turn = (angle * 180) / Math.PI
    ring.current.setAttribute(
      'transform',
      `translate(${px(x)} ${px(y)}) rotate(${px(turn)}) scale(${(scale * stretch).toFixed(3)} ${(scale / Math.sqrt(stretch)).toFixed(3)})`,
    )
    // On the way from one place to the next, React hasn't printed the new label yet.
    if (!label.current || !leader.current || label.current.dataset.dest !== now.id) return
    const print = printed.current
    if (
      print.id !== now.id ||
      screen.current.width !== now.width ||
      screen.current.height !== now.height
    ) {
      print.id = now.id
      screen.current = { width: now.width, height: now.height }
      print.width = label.current.offsetWidth
      print.height = label.current.offsetHeight
    }
    const at = placeLabel(now.reticle, print, now, print.at)
    flightRuntime().label = print
    label.current.style.translate = `${px(at.x)}px ${px(at.y)}px`
    // A line one unit long, turned and stretched to reach the label.
    const dx = at.toX - at.fromX
    const dy = at.toY - at.fromY
    leader.current.setAttribute(
      'transform',
      `matrix(${px(dx)} ${px(dy)} ${px(-dy)} ${px(dx)} ${px(at.fromX)} ${px(at.fromY)})`,
    )
  }, [])

  useLayoutEffect(
    () =>
      paintPointing((next) => {
        view.current = next
        // Where it marks the mouse's place itself, the pointer goes (feature 008, D-131).
        const { reticle, tell } = pointerStore().getState()
        if (reticle !== (next?.atMouse ?? false)) tell({ reticle: !reticle })
        if (!next?.id) flightRuntime().label = null
        const before = last.current
        if (next?.id !== before?.id || next?.held !== before?.held) {
          last.current = next && { id: next.id, name: next.name, kind: next.kind, held: next.held }
          setShown(last.current)
          const hud = root.current?.closest('.flight-hud')
          if (next?.id) hud?.setAttribute('data-hover', next.id)
          else hud?.removeAttribute('data-hover')
        }
        draw()
      }),
    [draw],
  )

  useLayoutEffect(() => () => pointerStore().getState().tell({ reticle: false }), [])

  // A new label is measured once, then placed before the browser paints it.
  useLayoutEffect(() => {
    printed.current.id = ''
    draw()
  }, [shown, draw])

  return (
    <div ref={root} className="reticle-layer" aria-hidden="true">
      {shown && (
        <svg className="reticle-svg">
          {shown.id && (
            <g ref={leader}>
              <path className="reticle-under" d="M0 0H1" />
              <path className="reticle-line" d="M0 0H1" />
            </g>
          )}
          <g ref={ring}>
            <g key={shown.id ?? ''} className="reticle" data-free={shown.id ? undefined : ''}>
              <path className="reticle-under" d={RING + TICKS} />
              <path className="reticle-line" d={RING + TICKS} />
            </g>
          </g>
        </svg>
      )}
      {shown?.id && (
        <div ref={label} className="place-label" data-dest={shown.id}>
          <div key={shown.id} className="place-label-card">
            <span className="place-label-name">{shown.name}</span>
            <span className="place-label-kind">{shown.kind}</span>
            {shown.held && <span className="place-label-go">Tap again to go</span>}
          </div>
        </div>
      )}
    </div>
  )
}
