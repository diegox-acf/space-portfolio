'use client'

// The universe entry: the only module the loader imports (research R5). Everything 3D lives behind
// this file: the stage's one frame driver (feature 003 research R2), the Observatory scene that
// registers its frame with it, and the two 2D layers of the name loop.
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import {
  Component,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react'
import type { PerspectiveCamera } from 'three'
import { onMotionChange, reducedMotion } from '../plain/motion-preference.ts'
import { modeStore } from '../state/mode-store.ts'
import { DPR_CAP } from '../state/tier.ts'
import type { RunningTier, UniverseProps } from '../state/universe-types.ts'
import { damp } from 'maath/easing'
import { motion } from '../../tokens/generated/tokens.ts'
import { createDriver, createStage, type Stage } from './stage-driver.ts'
import { createDrag } from './input/drag.ts'
import { createPointer } from './input/pointer.ts'
import { createTilt } from './input/tilt.ts'
import { driftAt, pointerInput, usedInput, type Input, type InputChoice } from './logic/parallax.ts'
import { pullDistance, pullScale } from './logic/pull.ts'
import { createCameraRig } from './observatory/camera-rig.ts'
import { LAYOUT } from './observatory/layout.ts'
import { GLYPHS, advanceLoop, loopAt, type Phase } from './logic/loop.ts'
import { createObservatory, type Observatory } from './observatory/scene.ts'
import { createDiskFrame, diskFrame, measureGlyphs, type Glyph } from './overlay/geometry.ts'
import { drawInk, flaring } from './overlay/ink.ts'
import { createTaglineType } from './overlay/tagline-type.ts'
import { createFlight, drawTrail, flightAt } from './overlay/trail.ts'

/** The finalize step finds the universe's chunks by this string (contracts/commands.md). */
export const UNIVERSE_MARKER = 'sp:universe-entry'

/**
 * Catches errors from the 3D tree, such as a WebGL context that can't be created, and hands them
 * to `onFail` (FR-024). It is one of three capture points (research R6): the driver catches errors
 * thrown in a frame, and a `webglcontextlost` listener catches a lost context. The failure unmounts
 * the scene: its cleanup frees the scene's geometries and materials, and R3F disposes the renderer
 * it owns and releases the WebGL context (FR-028).
 */
class UniverseBoundary extends Component<
  { onFail: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const StageContext = createContext<Stage | null>(null)

/** The stage the canvas's driver runs: scenes register their frame with it (D-080). */
function useStage(): Stage {
  const stage = useContext(StageContext)
  if (!stage) throw new Error('A scene must render inside the stage driver')
  return stage
}

/**
 * Owns the canvas's one frame driver and its lost-context listener (feature 003 research R2): the
 * scene inside registers its frame, so scenes can be swapped without a second loop or canvas. The
 * driver watches the stage element (the 2D layers' parent) to pause while it is off screen.
 */
function StageDriver({
  layer,
  onFail,
  children,
}: {
  layer: RefObject<HTMLCanvasElement | null>
  onFail: () => void
  children: ReactNode
}) {
  const get = useThree((state) => state.get)
  const [stage] = useState(createStage)
  const fail = useRef(onFail)
  useEffect(() => {
    fail.current = onFail
  }, [onFail])

  useEffect(() => {
    const target = layer.current?.parentElement
    if (!target) {
      fail.current()
      return
    }
    const driver = createDriver({
      target,
      still: reducedMotion,
      idle: stage.idle,
      frame: stage.frame,
      onResume: stage.resume,
      onError: () => fail.current(),
    })
    stage.attach(driver)
    // A lost context (a GPU reset, a driver crash, the browser reclaiming memory) can't be drawn
    // through: the failure path takes over (FR-024).
    const { gl } = get()
    const onContextLost = () => {
      driver.dispose()
      fail.current()
    }
    gl.domElement.addEventListener('webglcontextlost', onContextLost)
    // Lost before the listener was added: no event will come.
    if (gl.getContext().isContextLost()) onContextLost()
    return () => {
      gl.domElement.removeEventListener('webglcontextlost', onContextLost)
      driver.dispose()
      stage.attach(null)
    }
  }, [get, layer, stage])

  return <StageContext.Provider value={stage}>{children}</StageContext.Provider>
}

/** The HTML wordmark the name loop moves: found again whenever the hero mounts anew. */
interface Wordmark {
  hero: HTMLElement
  wordmark: HTMLElement
  baseline: HTMLElement
  glyphs: HTMLElement[]
}

function findWordmark(): Wordmark | null {
  const hero = document.querySelector<HTMLElement>('.hero')
  const wordmark = hero?.querySelector<HTMLElement>('.wordmark')
  const baseline = wordmark?.querySelector<HTMLElement>('[data-baseline]')
  const glyphs = wordmark ? [...wordmark.querySelectorAll<HTMLElement>('[data-glyph]')] : []
  if (!hero || !wordmark || !baseline || glyphs.length !== GLYPHS) return null
  return { hero, wordmark, baseline, glyphs }
}

const REDUCE = '(prefers-reduced-motion: reduce)'

/** Calls `listener` when reduced motion changes: the device setting or the site's switch. */
function subscribeMotion(listener: () => void) {
  const media = window.matchMedia(REDUCE)
  media.addEventListener('change', listener)
  const stop = onMotionChange(listener)
  return () => {
    media.removeEventListener('change', listener)
    stop()
  }
}

/** Puts the HTML name back whole and at rest: on reduced motion, on unmount. */
function restore(mark: Wordmark | null) {
  if (!mark) return
  for (const glyph of mark.glyphs) glyph.classList.remove('glyph-hidden', 'glyph-pop')
  mark.hero.dataset.phase = 'whole'
  delete mark.hero.dataset.look
  mark.wordmark.style.removeProperty('translate')
}

const COARSE = '(pointer: coarse)'

interface SceneProps {
  tier: RunningTier
  trail: RefObject<HTMLCanvasElement | null>
  ink: RefObject<HTMLCanvasElement | null>
  onFirstFrame: () => void
  onFail: () => void
}

/** What the effects below reach on the running scene. */
interface SceneControls {
  relayout: () => void
  setTier: (tier: RunningTier) => void
}

function ObservatoryScene({ tier, trail, ink, onFirstFrame, onFail }: SceneProps) {
  const get = useThree((state) => state.get)
  const stage = useStage()
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const callbacks = useRef({ onFirstFrame, onFail })
  useEffect(() => {
    callbacks.current = { onFirstFrame, onFail }
  }, [onFirstFrame, onFail])
  const controls = useRef<SceneControls | null>(null)
  const startTier = useRef(tier)
  // Kept across a remount: the loop doesn't jump back, and the first frame is told once.
  const loopTime = useRef(0)
  const drawn = useRef(false)
  // Changes after every pause, so the frame-rate monitor starts its averages over.
  const [resumes, setResumes] = useState(0)

  useEffect(() => {
    const { gl, scene, advance } = get()
    const camera = get().camera as PerspectiveCamera
    const trailCanvas = trail.current
    const inkCanvas = ink.current
    const tctx = trailCanvas?.getContext('2d')
    const ictx = inkCanvas?.getContext('2d')
    const layer = inkCanvas?.parentElement
    if (!trailCanvas || !inkCanvas || !tctx || !ictx || !layer) {
      // No 2D drawing: the scene can't run, so the failure path takes over (FR-024).
      callbacks.current.onFail()
      return
    }

    const observatory: Observatory = createObservatory(startTier.current)
    scene.add(observatory.root)
    const loop = loopAt(0)
    const flight = createFlight()
    const disk = createDiskFrame()
    const tagline = createTaglineType()
    const wasHidden: boolean[] = Array.from({ length: GLYPHS }, () => false)
    // Depth (US5): the camera nudge, the inputs that aim it, the name layer and the pull.
    const rig = createCameraRig()
    const pointer = createPointer()
    const tilt = createTilt(reducedMotion)
    const drag = createDrag()
    const coarse = window.matchMedia(COARSE)
    const pointerIn: Input = { x: 0, y: 0 }
    const driftIn: Input = { x: 0, y: 0 }
    const nameOff: Input = { x: 0, y: 0 }
    const choice: InputChoice = { reduced: false, pointer: null, tilt: null, drift: null }
    /** The offset now written on the wordmark (rounded), and the yaw on the hero's data-look. */
    const applied: Input = { x: 0, y: 0 }
    /** The yaw last written on the hero's `data-look`: a hook for the browser tests (FR-015). */
    let look = 0
    /** The stage's top left in page px, so the pull reads no layout per frame (scroll moves it). */
    const stageAt = { left: 0, top: 0 }
    /** The window's size and scroll, kept by listeners: reading them in a frame forces layout. */
    const view = { width: 1, height: 1, scrollX: 0, scrollY: 0 }
    const onScroll = () => {
      view.scrollX = window.scrollX
      view.scrollY = window.scrollY
    }
    const onResize = () => {
      view.width = window.innerWidth
      view.height = window.innerHeight
      onScroll()
    }
    onResize()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    /** Whether the trail and the ink drew last frame: an empty canvas isn't cleared again. */
    const painted = { trail: true, ink: true }
    const pull = { scale: 1 }
    let mark: Wordmark | null = null
    /** Where the letters sit at rest, and where they are drawn this frame (moved with the name). */
    let glyphs: Glyph[] = []
    let shown: Glyph[] = []
    let phase: Phase = 'whole'
    let width = 1
    let height = 1

    const measure = () => {
      const stage = layer.getBoundingClientRect()
      stageAt.left = stage.left + window.scrollX
      stageAt.top = stage.top + window.scrollY
      glyphs = mark ? measureGlyphs(mark.glyphs, mark.wordmark, mark.baseline, stage) : []
      // The measure includes the name layer's offset on the wordmark: take it out.
      for (const glyph of glyphs) {
        glyph.x -= applied.x
        glyph.y -= applied.y
      }
      shown = glyphs.map((glyph) => ({ ...glyph }))
    }

    /** Moves the name layer, when it moved by a tenth of a px or more. `translate` on the wordmark
     *  alone (not an inherited variable), so the letters' styles aren't recomputed each time. */
    const placeName = (x: number, y: number) => {
      const rx = Math.round(x * 10) / 10
      const ry = Math.round(y * 10) / 10
      if (!mark || (rx === applied.x && ry === applied.y)) return
      applied.x = rx
      applied.y = ry
      mark.wordmark.style.translate = `${rx}px ${ry}px`
    }

    /** The loop's time scale for the pointer's place: faster near the black hole (FR-012). The
     *  black hole's own nudge (at most 0.4 × 28 px) is left out: the zone is a third of the width. */
    const pullTarget = (active: boolean) => {
      if (!active || !pointer.state.inside) return 1
      const hole = LAYOUT[observatory.layoutName].blackHole
      const distance = pullDistance(
        pointer.state.x + view.scrollX - stageAt.left,
        pointer.state.y + view.scrollY - stageAt.top,
        hole[0] * width,
        hole[1] * height,
        width,
      )
      return pullScale(distance, observatory.layoutName)
    }
    const watch = new ResizeObserver(() => {
      measure()
      stage.invalidate()
    })
    /** Finds the wordmark again when the hero was replaced (another route and back). */
    const ensureWordmark = () => {
      if (mark?.wordmark.isConnected) return
      watch.disconnect()
      mark = findWordmark()
      applied.x = applied.y = 0
      look = 0
      drag.reset()
      wasHidden.fill(false)
      // A new hero renders whole: the next frame writes the current phase.
      phase = 'whole'
      if (mark) watch.observe(mark.wordmark)
      measure()
    }

    /** Places everything for the stage's size and pixel ratio, then draws a frame. */
    const relayout = () => {
      const { size: area, viewport } = get()
      width = Math.max(1, area.width)
      height = Math.max(1, area.height)
      observatory.layout(camera, width, height, viewport.dpr)
      for (const canvas of [trailCanvas, inkCanvas]) {
        const w = Math.round(width * viewport.dpr)
        const h = Math.round(height * viewport.dpr)
        // Setting a canvas's size clears and reallocates it, even when it is the same.
        if (canvas.width !== w) canvas.width = w
        if (canvas.height !== h) canvas.height = h
      }
      tctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0)
      ictx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0)
      measure()
      // Resizing cleared every canvas: draw again, even when the loop is held still.
      stage.invalidate()
    }
    controls.current = {
      relayout,
      // The pixel ratio a tier brings is laid out by the [size, dpr] effect below.
      setTier: (next) => {
        observatory.setTier(next, camera)
        stage.invalidate()
      },
    }

    /** The HTML side of the loop: hidden letters, the pop as each lands, the phase. */
    const syncWordmark = (active: boolean) => {
      if (!mark) return
      for (let i = 0; i < GLYPHS; i++) {
        const hidden = active && (loop.letters[i]?.hidden ?? false)
        if (hidden === wasHidden[i]) continue
        const glyph = mark.glyphs[i]!
        glyph.classList.toggle('glyph-hidden', hidden)
        // Removed while hidden, added as it lands: the animation restarts every loop.
        glyph.classList.toggle('glyph-pop', !hidden && loop.letters[i]?.state === 'home')
        wasHidden[i] = hidden
      }
      const next: Phase = active ? loop.phase : 'whole'
      if (next !== phase) {
        phase = next
        mark.hero.dataset.phase = next
      }
    }

    // The stage's driver runs this frame (and catches what it throws, D-062).
    const unregister = stage.register({
      onResume: () => setResumes((count) => count + 1),
      frame: (now, delta) => {
        const active = !reducedMotion()
        ensureWordmark()

        // Depth: pick the input, follow it, move the camera and the name layer (data-model.md ›
        // Parallax). Under reduced motion everything rests.
        const phone = coarse.matches
        const tilted = phone ? tilt.read() : null
        choice.reduced = !active
        choice.pointer = pointer.state.inside
          ? pointerInput(pointer.state.x, pointer.state.y, view.width, view.height, pointerIn)
          : null
        choice.tilt = tilted
        choice.drift = phone && !tilted ? driftAt(now / 1000, driftIn) : null
        if (active) rig.aim(usedInput(choice))
        else rig.rest()
        const yaw = active ? drag.state.yaw : 0
        rig.apply(camera, height, yaw)
        rig.nameOffset(nameOff)
        placeName(active ? nameOff.x : 0, active ? nameOff.y : 0)
        if (mark && yaw !== look) {
          look = yaw
          mark.hero.dataset.look = yaw.toFixed(3)
        }
        for (let i = 0; i < shown.length; i++) {
          shown[i]!.x = glyphs[i]!.x + applied.x
          shown[i]!.y = glyphs[i]!.y + applied.y
        }

        // The pull runs faster while the pointer is near the black hole, eased in and out.
        damp(pull, 'scale', pullTarget(active), motion.duration.follow / 1000, delta)
        const t = (loopTime.current = active ? advanceLoop(loopTime.current, delta, pull.scale) : 0)
        loopAt(t, loop)
        syncWordmark(active)
        observatory.frame(camera, now, active ? delta : 0, active && flaring(t), active)
        flightAt(t, active, shown, width, height, flight)
        observatory.placeRock(camera, flight.rock, flight.x, flight.y, flight.r, width, height, t)
        advance(now)
        diskFrame(observatory.blackHole, camera, width, height, disk)
        painted.trail = drawTrail(tctx, width, height, flight, painted.trail)
        painted.ink = drawInk(ictx, width, height, active ? loop : null, shown, disk, painted.ink)
        tagline.frame(delta, active)
        if (!drawn.current) {
          drawn.current = true
          callbacks.current.onFirstFrame()
        }
      },
    })

    // Reduced motion changed: the name is whole at once; turning it off starts from `whole`.
    const stopMotion = subscribeMotion(() => {
      loopTime.current = 0
      tagline.reset()
      restore(mark)
      wasHidden.fill(false)
      phase = 'whole'
      stage.invalidate()
    })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      rig.dispose()
      pointer.dispose()
      tilt.dispose()
      drag.dispose()
      unregister()
      tagline.dispose()
      watch.disconnect()
      stopMotion()
      restore(mark)
      controls.current = null
      scene.remove(observatory.root)
      observatory.dispose()
      gl.renderLists.dispose()
    }
  }, [get, stage, trail, ink])

  // A new stage size or pixel ratio (and the first layout, right after the effect above).
  useEffect(() => controls.current?.relayout(), [size, dpr])

  // A lower tier: fewer stars, in place. The scene isn't rebuilt, so the loop keeps going.
  useEffect(() => {
    if (tier === startTier.current) return
    startTier.current = tier
    controls.current?.setTier(tier)
  }, [tier])

  // Lowers the tier one step when the frame rate stays low (data-model.md › Device tier). Only
  // while the loop moves (held still, frames are sparse and would read as slow), and started
  // over after every pause, whose gap would otherwise count as one very slow sample.
  const still = useSyncExternalStore(subscribeMotion, reducedMotion, () => true)
  return still ? null : (
    <PerformanceMonitor key={resumes} onDecline={() => modeStore().getState().dropTier()} />
  )
}

export function Universe({ tier, onFirstFrame, onFail }: UniverseProps) {
  const trail = useRef<HTMLCanvasElement>(null)
  const ink = useRef<HTMLCanvasElement>(null)
  return (
    <>
      <div className="universe-scene" data-entry={UNIVERSE_MARKER}>
        <UniverseBoundary onFail={onFail}>
          <Canvas
            frameloop="never"
            flat
            dpr={[1, DPR_CAP[tier]]}
            camera={{ fov: 40, near: 0.1, far: 400, position: [0, 0, 0], rotation: [0, 0, 0] }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            aria-hidden="true"
          >
            <StageDriver layer={ink} onFail={onFail}>
              <ObservatoryScene
                tier={tier}
                trail={trail}
                ink={ink}
                onFirstFrame={onFirstFrame}
                onFail={onFail}
              />
            </StageDriver>
          </Canvas>
        </UniverseBoundary>
      </div>
      {/* Outside the scene's fade, so they stack with the HTML name (behind and above it). */}
      <canvas ref={trail} className="universe-trail" aria-hidden="true" />
      <canvas ref={ink} className="universe-ink" aria-hidden="true" />
    </>
  )
}
