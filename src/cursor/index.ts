// The ship cursor (feature 008, contracts/pointer.md): the visitor's pointer as the retro rocket, in a
// layer of its own outside React and the 3D. Fetched late and only where the main pointer is fine
// (plain/ship-cursor.tsx). It listens and draws; it never blocks, captures or changes an input.
import { onReducedMotionChange, reducedMotion } from '../plain/motion-preference.ts'
import { modeStore } from '../state/mode-store.ts'
import { terminalStore } from '../state/terminal-store.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import './cursor.css'
import { canRise, createDrawing } from './drawing.ts'
import { barsOf, lookFor, underOf, type Bars, type Look, type Under } from './look.ts'
import { createRocket, press, putDown, settled, stepRocket, type Moment } from './motion.ts'

const { again: AGAIN } = motion.cursor
const FRAME = 1000 / 60

export interface Cursor {
  /** The page changed without the mouse: look again at what is under it (research R5). */
  again: () => void
  /** Removes everything; the system pointer is back at once. */
  stop: () => void
}

/** A rocket can't move while the page is held up, so the system pointer stays until then (FR-007). */
function loading(): boolean {
  const { universe } = modeStore().getState()
  return document.readyState !== 'complete' || universe === 'checking' || universe === 'loading'
}

export function startCursor(): Cursor {
  const root = document.documentElement
  const drawing = createDrawing()
  const rocket = createRocket()
  const listening = new AbortController()

  let x = 0
  let y = 0
  let movedAt = -Infinity
  let inside = false
  let calm = reducedMotion()
  let target: Element | null = null
  let bars: Bars | null = null
  let base: Under = 'page'
  let covered = false
  let look: Look = 'system'
  let docked = false
  /** The dialog the layer was last lifted above. */
  let dialog: Element | null = null
  let frame = 0
  let last = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let until = 0
  let stopped = false
  const unfollows: (() => void)[] = []

  const stop = () => {
    stopped = true
    listening.abort()
    for (const unfollow of unfollows) unfollow()
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    drawing.remove()
    root.removeAttribute('data-cursor')
  }
  /** Whatever fails in here, the visitor has a pointer again (FR-007). */
  const guard =
    <A extends unknown[]>(run: (...args: A) => void) =>
    (...args: A) => {
      try {
        run(...args)
      } catch (error) {
        stop()
        throw error
      }
    }

  const moment = (now: number): Moment => ({ now, x, y, movedAt, free: !docked, calm })
  const step = guard((now: number) => {
    frame = 0
    stepRocket(rocket, moment(now), last ? now - last : FRAME)
    last = now
    drawing.follow(rocket, now)
    if (!settled(rocket, moment(now))) frame = requestAnimationFrame(step)
  })
  /** Draws until everything has settled, and then asks for no more frames (FR-022). */
  const run = () => {
    if (stopped || frame || look !== 'rocket') return
    if (settled(rocket, moment(performance.now()))) return
    last = 0
    frame = requestAnimationFrame(step)
  }

  const reach = (element: Element | null) => {
    target = element
    base = underOf(element)
    bars = barsOf(element)
  }
  const decide = () => {
    // After an error the gate still holds this cursor and calls `again` on every page.
    if (stopped) return
    const under = bars && (x >= bars.right || y >= bars.bottom) ? 'browser' : base
    const next = lookFor({ loading: loading(), inside, covered, under })
    docked = next === 'rocket' && under === 'control'
    drawing.dock(docked)
    if (next !== look) {
      // The drawing and the system pointer change in the same step: never both, never none (FR-006).
      if (next === 'system') {
        cancelAnimationFrame(frame)
        frame = 0
        drawing.clear()
        root.removeAttribute('data-cursor')
      } else {
        if (look === 'system') {
          putDown(rocket, x, y)
          drawing.follow(rocket, performance.now())
        }
        root.dataset.cursor = next
      }
      look = next
    }
    run()
  }
  const gone = guard(() => {
    if (!inside) return
    inside = false
    decide()
  })

  const tick = guard(() => {
    const open = document.querySelector('dialog[open]')
    if (open !== dialog) {
      dialog = open
      if (open) drawing.raise()
    }
    covered = open !== null && !canRise()
    if (inside) reach(document.elementFromPoint(x, y))
    decide()
    timer = performance.now() < until ? setTimeout(tick, AGAIN.every) : undefined
  })
  const again = () => {
    if (stopped) return
    until = performance.now() + AGAIN.stop
    timer ??= setTimeout(tick)
  }
  const onToggle = (event: Event) => {
    again()
    // A dialog that opens covers the rocket: lift it now, not at the next look.
    if (!(event.target instanceof HTMLDialogElement)) return
    clearTimeout(timer)
    tick()
  }

  const onMove = guard((event: PointerEvent) => {
    if (event.pointerType === 'touch') return gone()
    x = event.clientX
    y = event.clientY
    movedAt = performance.now()
    inside = true
    if (event.target !== target) reach(event.target instanceof Element ? event.target : null)
    drawing.place(x, y)
    decide()
  })
  const onDown = guard((event: PointerEvent) => {
    if (event.pointerType === 'touch') return gone()
    if (look !== 'rocket' || calm) return
    press(rocket)
    if (docked && event.button === 0) drawing.stamp(x, y)
    run()
  })
  const onOut = (event: PointerEvent) => {
    if (!event.relatedTarget) gone()
  }
  const onCalm = guard(() => {
    calm = reducedMotion()
    drawing.calm(calm)
    if (calm) drawing.clear()
    run()
  })

  const options = { signal: listening.signal, passive: true, capture: true }
  const listen = () => {
    window.addEventListener('pointermove', onMove, options)
    window.addEventListener('pointerdown', onDown, options)
    window.addEventListener('pointerout', onOut, options)
    // The browser takes the mouse for a drag of its own, with its own pointer.
    window.addEventListener('pointercancel', gone, options)
    const onBlur = (event: Event) => {
      // Heard on the way down: a field that loses the focus is not the window.
      if (event.target === event.currentTarget) gone()
    }
    window.addEventListener('blur', onBlur, options)
    // The browser's menu comes with the system pointer. Heard last, so a page that keeps the menu
    // from opening keeps the rocket.
    const onMenu = (event: Event) => {
      if (!event.defaultPrevented) gone()
    }
    window.addEventListener('contextmenu', onMenu, { signal: listening.signal, passive: true })
    // What can change the page under a still mouse.
    for (const type of ['click', 'keydown', 'scroll', 'resize', 'load'])
      window.addEventListener(type, again, options)
    window.addEventListener('toggle', onToggle, options)
    unfollows.push(
      modeStore().subscribe((state, before) => {
        if (state.universe !== before.universe || state.view !== before.view) again()
      }),
      terminalStore().subscribe((state, before) => {
        if (state.phase !== before.phase) again()
      }),
      onReducedMotionChange(onCalm),
    )
    drawing.calm(calm)
    again()
  }
  guard(listen)()
  return { again, stop }
}
