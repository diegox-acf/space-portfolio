// The frame driver (research R6, D-062): one requestAnimationFrame loop that runs every per-frame
// update and R3F's advance() inside a try/catch, so an error in any frame reaches the failure
// path. Idle means still: it stops when the tab is hidden, when the stage is off screen (scrolled
// away, or hidden on another route), and under reduced motion after one still frame.

/** The longest step a frame may take, in seconds, so a slow frame doesn't jump the loop. */
const MAX_DELTA = 0.05

export interface DriverOptions {
  /** Watched for visibility: the driver pauses while it is off screen. */
  target: Element
  /** Draws one frame. `delta` is seconds since the last frame, 0 after a pause. */
  frame: (now: number, delta: number) => void
  /** An error thrown in a frame: the driver has stopped. */
  onError: (error: unknown) => void
  /** Whether to hold still (reduced motion): draw only the frames asked for. */
  still: () => boolean
  /** Frames run again after a pause, with motion: frame-rate averages should start over. */
  onResume?: () => void
}

export interface Driver {
  /** Draws a frame soon, even when still (resize, tier or motion changes). */
  invalidate: () => void
  dispose: () => void
}

export function createDriver({ target, frame, onError, still, onResume }: DriverOptions): Driver {
  let request = 0
  let last = 0
  let wanted = 1
  let visible = !document.hidden
  let onScreen = true
  let stopped = false
  let paused = false

  const pause = () => {
    last = 0
    paused = true
  }

  const tick = (now: number) => {
    request = 0
    if (stopped) return
    const delta = last ? Math.min(MAX_DELTA, (now - last) / 1000) : 0
    last = now
    try {
      if (paused) {
        paused = false
        if (!still()) onResume?.()
      }
      frame(now, delta)
    } catch (error) {
      dispose()
      onError(error)
      return
    }
    schedule()
  }

  const schedule = () => {
    if (request || stopped) return
    if (!visible || !onScreen) return pause()
    if (still()) {
      if (wanted <= 0) return pause()
      wanted--
    }
    request = requestAnimationFrame(tick)
  }

  const invalidate = () => {
    wanted = 1
    schedule()
  }

  const onVisibility = () => {
    visible = !document.hidden
    if (visible) invalidate()
  }
  document.addEventListener('visibilitychange', onVisibility)

  const observer =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => {
          // Records can arrive batched: the newest one is the current state.
          onScreen = entries.at(-1)?.isIntersecting ?? true
          if (onScreen) invalidate()
        })
  observer?.observe(target)

  function dispose() {
    stopped = true
    cancelAnimationFrame(request)
    request = 0
    document.removeEventListener('visibilitychange', onVisibility)
    observer?.disconnect()
  }

  schedule()
  return { invalidate, dispose }
}
