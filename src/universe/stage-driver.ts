// The stage's frame driver (feature 002 research R6, D-062; feature 003 research R2, D-080): one
// requestAnimationFrame loop for the canvas that runs the mounted scene's frame (and R3F's
// advance() inside it) in a try/catch, so an error in any frame reaches the failure path. Idle
// means still: it stops when the tab is hidden, when the stage is off screen (scrolled away, or
// hidden on another route), under reduced motion after one still frame, and when no scene is
// registered. Scenes register with the stage (`createStage()`), one at a time.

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
  /** Nothing to draw (no scene registered): pause until the next invalidate. */
  idle?: () => boolean
}

export interface Driver {
  /** Draws a frame soon, even when still (resize, tier or motion changes). */
  invalidate: () => void
  dispose: () => void
}

export function createDriver({
  target,
  frame,
  onError,
  still,
  onResume,
  idle,
}: DriverOptions): Driver {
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
    if (!visible || !onScreen || idle?.()) return pause()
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

/** What a scene gives the stage: its frame, and what to do when frames resume after a pause. */
export interface StageEntry {
  frame: (now: number, delta: number) => void
  onResume?: () => void
  /** Runs every frame even under reduced motion: the System's orbits keep going, slowly (D-078). */
  continuous?: boolean
}

/** The scene's frame, and the warp's after it (feature 003 research R2: the warp paints over). */
export type StageSlot = 'scene' | 'warp'

/** What scenes reach through the stage context. */
export interface Stage {
  /** Makes this frame the one the driver runs in its slot; returns its unregister. */
  register: (entry: StageEntry, slot?: StageSlot) => () => void
  /** Draws a frame soon, even when still. */
  invalidate: () => void
}

/** The stage as the canvas owns it: the scene registry plus the hooks the driver calls. */
export interface StageHandle extends Stage {
  frame: (now: number, delta: number) => void
  resume: () => void
  idle: () => boolean
  /** A warp is playing, or the scene asks for every frame: the driver runs even under reduced
   *  motion (the warp's crossfade, the System's slow orbits). */
  busy: () => boolean
  /** The driver now running the stage, or null once it is gone. */
  attach: (driver: Driver | null) => void
}

/**
 * The one-scene-at-a-time registry between the canvas's driver and its scenes, plus the warp's
 * slot, painted after the scene. A scene that mounts before the driver exists still runs: the
 * driver checks `idle()` when it starts.
 */
export function createStage(): StageHandle {
  const entries: Record<StageSlot, StageEntry | null> = { scene: null, warp: null }
  let driver: Driver | null = null
  return {
    register(next, slot = 'scene') {
      entries[slot] = next
      driver?.invalidate()
      return () => {
        // A late cleanup of the old entry must not remove the new one.
        if (entries[slot] === next) entries[slot] = null
      }
    },
    invalidate: () => driver?.invalidate(),
    frame: (now, delta) => {
      entries.scene?.frame(now, delta)
      entries.warp?.frame(now, delta)
    },
    resume: () => entries.scene?.onResume?.(),
    idle: () => entries.scene === null && entries.warp === null,
    busy: () => entries.warp !== null || entries.scene?.continuous === true,
    attach(next) {
      driver = next
    },
  }
}
