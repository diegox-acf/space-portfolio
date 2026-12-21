'use client'

// The universe entry: the only module the loader imports (research R5). Everything 3D lives behind
// this file: the Observatory scene, its frame driver, and the two 2D layers of the name loop.
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import {
  Component,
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
import { createDriver, type Driver } from './driver.ts'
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

/** Puts the HTML name back whole: on reduced motion, on unmount. */
function restore(mark: Wordmark | null) {
  if (!mark) return
  for (const glyph of mark.glyphs) glyph.classList.remove('glyph-hidden', 'glyph-pop')
  mark.hero.dataset.phase = 'whole'
}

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
    let driver: Driver | null = null
    let mark: Wordmark | null = null
    let glyphs: Glyph[] = []
    let phase: Phase = 'whole'
    let width = 1
    let height = 1

    const measure = () => {
      glyphs = mark
        ? measureGlyphs(mark.glyphs, mark.wordmark, mark.baseline, layer.getBoundingClientRect())
        : []
    }
    const watch = new ResizeObserver(() => {
      measure()
      driver?.invalidate()
    })
    /** Finds the wordmark again when the hero was replaced (another route and back). */
    const ensureWordmark = () => {
      if (mark?.wordmark.isConnected) return
      watch.disconnect()
      mark = findWordmark()
      wasHidden.fill(false)
      // A new hero renders whole: the next frame writes the current phase.
      phase = 'whole'
      if (mark) watch.observe(mark.wordmark)
      measure()
    }

    /** Places everything for the stage's size and pixel ratio, then draws a frame. */
    const relayout = () => {
      const { size: stage, viewport } = get()
      width = Math.max(1, stage.width)
      height = Math.max(1, stage.height)
      observatory.layout(camera, width, height, viewport.dpr)
      for (const canvas of [trailCanvas, inkCanvas]) {
        canvas.width = Math.round(width * viewport.dpr)
        canvas.height = Math.round(height * viewport.dpr)
      }
      tctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0)
      ictx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0)
      measure()
      // Resizing cleared every canvas: draw again, even when the loop is held still.
      driver?.invalidate()
    }
    controls.current = {
      relayout,
      setTier: (next) => {
        observatory.setTier(next)
        relayout()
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

    driver = createDriver({
      target: layer,
      still: reducedMotion,
      onError: () => callbacks.current.onFail(),
      onResume: () => setResumes((count) => count + 1),
      frame: (now, delta) => {
        const active = !reducedMotion()
        const t = (loopTime.current = active ? advanceLoop(loopTime.current, delta, 1) : 0)
        loopAt(t, loop)
        ensureWordmark()
        syncWordmark(active)
        observatory.frame(camera, now, active ? delta : 0, active && flaring(t), active)
        flightAt(t, active, glyphs, width, height, flight)
        observatory.placeRock(camera, flight.rock, flight.x, flight.y, flight.r, width, height, t)
        advance(now)
        diskFrame(observatory.blackHole, camera, width, height, disk)
        drawTrail(tctx, width, height, flight)
        drawInk(ictx, width, height, active ? loop : null, glyphs, disk)
        tagline.frame(delta, active)
        if (!drawn.current) {
          drawn.current = true
          callbacks.current.onFirstFrame()
        }
      },
    })

    // A lost context (a GPU reset, a driver crash, the browser reclaiming memory) can't be drawn
    // through: the failure path takes over (FR-024).
    const onContextLost = () => {
      driver?.dispose()
      callbacks.current.onFail()
    }
    gl.domElement.addEventListener('webglcontextlost', onContextLost)
    // Lost before the listener was added: no event will come.
    if (gl.getContext().isContextLost()) onContextLost()

    // Reduced motion changed: the name is whole at once; turning it off starts from `whole`.
    const stopMotion = subscribeMotion(() => {
      loopTime.current = 0
      tagline.reset()
      restore(mark)
      wasHidden.fill(false)
      phase = 'whole'
      driver?.invalidate()
    })

    return () => {
      gl.domElement.removeEventListener('webglcontextlost', onContextLost)
      driver?.dispose()
      tagline.dispose()
      watch.disconnect()
      stopMotion()
      restore(mark)
      controls.current = null
      scene.remove(observatory.root)
      observatory.dispose()
      gl.renderLists.dispose()
    }
  }, [get, trail, ink])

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
            <ObservatoryScene
              tier={tier}
              trail={trail}
              ink={ink}
              onFirstFrame={onFirstFrame}
              onFail={onFail}
            />
          </Canvas>
        </UniverseBoundary>
      </div>
      {/* Outside the scene's fade, so they stack with the HTML name (behind and above it). */}
      <canvas ref={trail} className="universe-trail" aria-hidden="true" />
      <canvas ref={ink} className="universe-ink" aria-hidden="true" />
    </>
  )
}
