// The ship cursor (feature 008, contracts/pointer.md): the visitor's pointer as the retro rocket, in a
// layer of its own outside React and the 3D. Fetched late and only where the main pointer is fine
// (plain/ship-cursor.tsx). It listens and draws; it never blocks, captures or changes an input.
import { onReducedMotionChange, reducedMotion } from '../plain/motion-preference.ts'
import { modeStore } from '../state/mode-store.ts'
import { pointerStore, type Handover, type PointerState } from '../state/pointer-store.ts'
import { terminalStore } from '../state/terminal-store.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import './cursor.css'
import { canRise, createDrawing } from './drawing.ts'
import {
  barBoxes,
  barsOf,
  lookFor,
  underOf,
  within,
  type Bars,
  type Box,
  type Look,
  type Under,
} from './look.ts'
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
  /** What `decide` made of it. */
  let under: Under = 'page'
  /** The flight bar's buttons, and whether they may have moved since. */
  let bar: Box[] = []
  let barMoved = true
  /** The mouse went down on the sky and steers: it stays on the sky, wherever it goes. */
  let steering = false
  let covered = false
  /** The rocket left with the launch; the mouse hasn't moved since. */
  let left = false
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
    pointerStore()
      .getState()
      .tell({ leave: () => null })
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

  const moment = (now: number): Moment => {
    const free = look === 'rocket' && !docked
    const open = under === 'sky' || under === 'hero'
    const hole = free && open ? pointerStore().getState().hole : null
    return { now, x, y, movedAt, free, calm, hole }
  }
  const step = guard((now: number) => {
    frame = 0
    stepRocket(rocket, moment(now), last ? now - last : FRAME)
    last = now
    drawing.follow(rocket, now)
    if (!settled(rocket, moment(now))) frame = requestAnimationFrame(step)
  })
  /** Draws until everything has settled, and then asks for no more frames (FR-022). */
  const run = () => {
    if (stopped || frame || (look !== 'rocket' && look !== 'mark')) return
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
    const { ship, reticle, warp } = pointerStore().getState()
    // A warp covers everything, and a hold steers over everything, but the terminal can open above.
    const sky = (warp || steering) && !terminalStore().getState().paused
    if (bars && (x >= bars.right || y >= bars.bottom)) under = 'browser'
    else under = sky ? 'sky' : base
    const level = !sky && within(bar, x, y)
    const next = lookFor({ loading: loading(), inside, covered, left, ship, reticle, level, under })
    docked = next === 'rocket' && under === 'control'
    drawing.dock(docked)
    if (next !== look) {
      // The drawing and the system pointer change in the same step: never both, never none (FR-006).
      if (next === 'system' || next === 'none') {
        cancelAnimationFrame(frame)
        frame = 0
        drawing.clear()
      } else if (look === 'system' || look === 'none') {
        putDown(rocket, x, y)
        drawing.follow(rocket, performance.now())
      }
      if (next === 'system') root.removeAttribute('data-cursor')
      else root.dataset.cursor = next
      look = next
    }
    run()
  }
  /** For the 3D's frames and for Launch: an error in here must not reach them (FR-007). */
  const decideSafely = () => {
    try {
      decide()
    } catch (error) {
      stop()
      setTimeout(() => {
        throw error
      })
    }
  }
  /** Launch takes the rocket along: the warp draws it from here on (contracts/launch.md › The launch). */
  const leave = (): Handover | null => {
    if (stopped || look !== 'rocket') return null
    left = true
    decideSafely()
    return stopped ? null : { x, y, angle: rocket.angle }
  }
  const gone = guard(() => {
    steering = false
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
    if (barMoved) {
      bar = barBoxes()
      // Until the last look: the bar may be drawn a moment after the flight changed.
      barMoved = performance.now() < until
    }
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
    // The browser also sends one when only the page under a still mouse has changed.
    if (event.clientX !== x || event.clientY !== y) left = false
    x = event.clientX
    y = event.clientY
    movedAt = performance.now()
    inside = true
    if ((event.buttons & 1) === 0) steering = false
    if (event.target !== target) reach(event.target instanceof Element ? event.target : null)
    drawing.place(x, y)
    decide()
  })
  const onDown = guard((event: PointerEvent) => {
    if (event.pointerType === 'touch') return gone()
    // On a place too, where the reticle shows: a hold there steers as well.
    steering = event.button === 0 && under === 'sky' && (look === 'mark' || look === 'none')
    if ((look !== 'rocket' && look !== 'mark') || calm) return
    press(rocket)
    if (docked && event.button === 0) drawing.stamp(x, y)
    run()
  })
  const onUp = () => {
    if (!steering) return
    steering = false
    again()
  }
  /** The flight changed. Called inside the 3D's own frame, so an error here must not reach it. */
  const onFlight = (now: PointerState, before: PointerState) => {
    // The reticle comes and goes with the mouse, and moves no button.
    if (now.reticle === before.reticle) barMoved = true
    // No ship to wait for any more: a Back, or a failure (FR-012).
    if (before.ship && !now.ship) left = false
    again()
    decideSafely()
  }
  const onResize = () => {
    barMoved = true
    again()
  }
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
    window.addEventListener('pointerup', onUp, options)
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
    for (const type of ['click', 'scroll', 'load']) window.addEventListener(type, again, options)
    // A key held to fly changes nothing more after the first time.
    const onKey = (event: KeyboardEvent) => {
      if (!event.repeat) again()
    }
    window.addEventListener('keydown', onKey, options)
    window.addEventListener('resize', onResize, options)
    window.addEventListener('toggle', onToggle, options)
    unfollows.push(
      modeStore().subscribe((state, before) => {
        if (state.universe !== before.universe || state.view !== before.view) again()
      }),
      terminalStore().subscribe((state, before) => {
        if (state.phase !== before.phase) again()
      }),
      pointerStore().subscribe(onFlight),
      onReducedMotionChange(onCalm),
    )
    pointerStore().getState().tell({ leave })
    drawing.calm(calm)
    again()
  }
  guard(listen)()
  return { again, stop }
}
