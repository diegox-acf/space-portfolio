'use client'

// The universe entry: the only module the loader imports (research R5). Everything 3D lives behind
// this file: the stage's one frame driver (feature 003 research R2), the scene that registers its
// frame with it (the Observatory, or the System after the warp, one at a time), the warp that
// swaps them, and the 2D layers of the name loop. The System arrives as its own chunk (D-080).
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import {
  Component,
  createContext,
  useCallback,
  useMemo,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import type { PerspectiveCamera } from 'three'
import { whenIdle } from '../plain/after-first-paint.ts'
import { onReducedMotionChange, reducedMotion } from '../plain/motion-preference.ts'
import { focusHeading, swapTo, switchToPlain } from '../plain/switch-view.ts'
import { destinations, isWrong } from '../lib/destinations.ts'
import {
  atPlace,
  CAMERA_NAMES,
  HOME,
  inFlight,
  inSky,
  journeyStore,
  onTrip,
  useJourney,
  type JourneyState,
  type Offer,
  type Warp,
} from '../state/journey-store.ts'
import { modeStore, useMode } from '../state/mode-store.ts'
import { pointerStore, type Hole } from '../state/pointer-store.ts'
import { hear } from '../state/sound.ts'
import { terminalStore } from '../state/terminal-store.ts'
import { announce } from '../ui/announcer.tsx'
import { s3Swap } from '../ui/s3-swap.ts'
import type { RunningTier, UniverseProps } from '../state/universe-types.ts'
import { damp } from 'maath/easing'
import { motion } from '../../tokens/generated/tokens.ts'
import { useAddress } from './address.ts'
import { createDriver, createStage, type Stage } from './stage-driver.ts'
import { createPort } from './terminal-port.ts'
import { createDrag } from './input/drag.ts'
import { createPointer } from './input/pointer.ts'
import { createTilt } from './input/tilt.ts'
import { driftAt, pointerInput, usedInput, type Input, type InputChoice } from './logic/parallax.ts'
import { pullDistance, pullScale } from './logic/pull.ts'
import { createCameraRig } from './observatory/camera-rig.ts'
import { LAYOUT } from './observatory/layout.ts'
import { createLead, sizeLead, stepLead, type Lead } from './logic/lead.ts'
import { GLYPHS, advanceLoop, loopAt, type Phase } from './logic/loop.ts'
import { createObservatory, type Observatory } from './observatory/scene.ts'
import { SkySign } from './observatory/sign.tsx'
import { placeWayIn, wayIn, type WayInPlace } from './observatory/way-in.ts'
import { createDiskFrame } from './logic/fall-path.ts'
import { diskFrame, measureGlyphs, type Glyph } from './overlay/geometry.ts'
import { drawInk, flaring } from './overlay/ink.ts'
import { createTaglineType } from './overlay/tagline-type.ts'
import { createFlight, drawTrail, flightAt } from './overlay/trail.ts'
import {
  createWarp,
  skipWarp,
  stepWarp,
  warpFrame,
  type WarpEvents,
  type WarpRun,
} from './logic/warp.ts'
import { watchTrap } from './iris-driver.ts'
import { followJourney, pullPointer } from './pointer-facts.ts'
import { WARNING } from './system/hud/void-notices.tsx'
import { clearPrintIn, drawPrintIn } from './print-in.ts'
import { SKY } from '../state/start-decision.ts'
import { skyFiles, useSkyFiles, type SkyModule } from './sky-files.ts'
import { startGate } from './sound/gate.ts'
import { HeroCorner } from './overlay/hero-corner.tsx'
import { tellRound } from './sound/round.ts'
import { groundFor, stepTurn, TRAVEL, turnPose } from './turn.ts'
import { PLANET_404, PLANET_NAME } from '../lib/planet-404.ts'
import { createWarpPainter } from './warp/painter.ts'
import { warpShared } from './warp/state.ts'

type SystemModule = typeof import('./system/index.ts')
type Sky = ReturnType<SkyModule['createSky']>

/** A second Launch during the warp asks for a skip (hero-actions.tsx sends it). */
const SKIP_EVENT = 'sp:skip-warp'

let systemImport: Promise<SystemModule> | null = null

/** The System's chunk, fetched once (research R1); a failed fetch is tried again next time. */
function loadSystem(): Promise<SystemModule> {
  return (systemImport ??= import('./system/index.ts').catch((error: unknown) => {
    systemImport = null
    throw error
  }))
}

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
      // Under the terminal it holds still; a resize clears the canvas and still gets its one frame.
      // A warp plays every frame, even under reduced motion (its crossfade).
      still: () => terminalStore().getState().paused || (!stage.busy() && reducedMotion()),
      idle: stage.idle,
      frame: stage.frame,
      onResume: stage.resume,
      onError: () => fail.current(),
    })
    stage.attach(driver)
    const stopTerminal = terminalStore().subscribe((state, previous) => {
      if (previous.paused && !state.paused) driver.invalidate()
    })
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
      stopTerminal()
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

/** Puts the HTML name back whole and at rest: on reduced motion, on unmount. */
function restore(mark: Wordmark | null) {
  if (!mark) return
  for (const glyph of mark.glyphs) glyph.classList.remove('glyph-hidden', 'glyph-pop')
  mark.hero.dataset.phase = 'whole'
  delete mark.hero.dataset.look
  mark.wordmark.style.removeProperty('translate')
  slideHero(mark.hero, 0, 1)
}

/** S5 takes the hero's texts with it (feature 009); at rest nothing of it is left on the page. */
function slideHero(hero: HTMLElement, px: number, fade: number) {
  if (px === 0 && fade === 1) {
    delete hero.dataset.turning
    hero.style.removeProperty('--slide')
    hero.style.removeProperty('--fade')
    return
  }
  hero.dataset.turning = ''
  hero.style.setProperty('--slide', `${px}px`)
  hero.style.setProperty('--fade', String(fade))
}

/** How wide the browser draws a scrollbar: 0 where it lies over the page. */
function scrollbarWidth(): number {
  const box = document.createElement('div')
  box.style.cssText = 'position:absolute;width:50px;height:50px;overflow:scroll;visibility:hidden'
  document.body.append(box)
  const width = box.offsetWidth - box.clientWidth
  box.remove()
  return width
}

const COARSE = '(pointer: coarse)'

interface SceneProps {
  tier: RunningTier
  trail: RefObject<HTMLCanvasElement | null>
  ink: RefObject<HTMLCanvasElement | null>
  sky: RefObject<HTMLCanvasElement | null>
  onFirstFrame: () => void
  /** This mount has drawn its first frame (the warp's reveal waits for it). */
  onDrawn: () => void
  onFail: () => void
}

/** What the effects below reach on the running scene. */
interface SceneControls {
  relayout: () => void
  setTier: (tier: RunningTier) => void
}

function ObservatoryScene({ tier, trail, ink, sky, onFirstFrame, onDrawn, onFail }: SceneProps) {
  const get = useThree((state) => state.get)
  const stage = useStage()
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const callbacks = useRef({ onFirstFrame, onDrawn, onFail })
  useEffect(() => {
    callbacks.current = { onFirstFrame, onDrawn, onFail }
  }, [onFirstFrame, onDrawn, onFail])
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
    const skyCanvas = sky.current
    if (!trailCanvas || !inkCanvas || !tctx || !ictx || !layer || !skyCanvas) {
      // No 2D drawing: the scene can't run, so the failure path takes over (FR-024).
      callbacks.current.onFail()
      return
    }

    const observatory: Observatory = createObservatory(startTier.current)
    scene.add(observatory.root)
    let mountDrawn = false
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
    /** How wide the picture is: more than `width` while the scrollbar is gone (research R7). */
    let shownWide = 1
    const scrollbar = scrollbarWidth()

    // Tonight's sky (feature 009): how far the turn is, and what it has written on the page.
    const journey = () => journeyStore().getState()
    const begins = journey()
    const comesHome = begins.phase === 'returning' && begins.homeTo === 'sky'
    let turnedTo = comesHome || (inSky(begins) && begins.phase !== 'turning') ? 1 : 0
    let tonight: Sky | null = null
    let skyOpen = false
    let slid = 0
    let faded = 1
    /** Pointing at the observatory: how much of its light is on, and since when. */
    const light = { on: 0, since: 0 }
    const place: WayInPlace = {
      layout: 'laptop',
      rest: { x: 0, y: 0 },
      lens: { x: 0, y: 0 },
      foot: { x: 0, y: 0 },
      dome: 0,
      sign: 1,
    }
    Object.assign(wayIn, { wake: stage.invalidate, say: announce, calm: reducedMotion })

    /** The sky for this frame, or null on the hill, where its canvas gives its memory back. */
    const skyNow = (): Sky | null => {
      if (turnedTo <= 0) {
        if (skyOpen) tonight?.close()
        skyOpen = false
        return null
      }
      const { module } = skyFiles().getState()
      if (!module) return null
      tonight ??= module.createSky(skyCanvas)
      if (!skyOpen) {
        skyOpen = true
        tonight.open()
        sizeSky()
      }
      return tonight
    }
    const sizeSky = () =>
      tonight?.size({
        width,
        height,
        shown: shownWide,
        dpr: get().viewport.dpr,
        layout: observatory.layoutName,
      })

    /** The black hole for the visitor's rocket (feature 008, FR-013): where the name's pull is too. */
    const forPointer: Hole = { x: 0, y: 0, reach: 0 }
    const placeHole = () => {
      const [x, y] = LAYOUT[observatory.layoutName].blackHole
      forPointer.x = stageAt.left + x * width - view.scrollX
      forPointer.y = stageAt.top + y * height - view.scrollY
      forPointer.reach = motion.pull.zone[observatory.layoutName] * width
      pullPointer(forPointer)
    }

    const measure = () => {
      const stage = layer.getBoundingClientRect()
      stageAt.left = stage.left + window.scrollX
      stageAt.top = stage.top + window.scrollY
      glyphs = mark ? measureGlyphs(mark.glyphs, mark.wordmark, mark.baseline, stage) : []
      // The measure includes the name layer's offset on the wordmark: take it out.
      for (const glyph of glyphs) {
        glyph.x -= applied.x - slid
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
      const found = findWordmark()
      // Over a page without the hero there is nothing to measure.
      if (!found && !mark) return
      watch.disconnect()
      mark = found
      applied.x = applied.y = 0
      // The new hero stands in its place, and so must what is drawn with it.
      slid = 0
      faded = 1
      for (const canvas of [gl.domElement, trailCanvas, inkCanvas]) {
        canvas.style.translate = canvas.style.opacity = ''
      }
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
      shownWide = Math.max(1, area.width)
      ;({ width, height } = groundFor(
        { width: shownWide, height: Math.max(1, area.height) },
        { width, height },
        turnedTo > 0 || inSky(journey()),
        scrollbar,
      ))
      observatory.layout(camera, width, height, viewport.dpr, shownWide)
      // The sign's place doesn't follow the depth effect: measured from a camera at rest.
      rig.apply(camera, height, 0, 0)
      place.layout = observatory.layoutName
      place.dome = observatory.domeWidth()
      observatory.lensAt(camera, place.rest)
      if (skyOpen) sizeSky()
      for (const canvas of [trailCanvas, inkCanvas]) {
        // In px, so a scrollbar that comes or goes doesn't stretch it until the next layout.
        canvas.style.width = `${shownWide}px`
        const w = Math.round(shownWide * viewport.dpr)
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
      // The sharpness that goes down with it is laid out by the [size, dpr] effect below.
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
      // The turn plays under reduced motion too, as a short fade.
      get continuous() {
        return journey().phase === 'turning'
      },
      frame: (now, delta) => {
        const active = !reducedMotion()
        ensureWordmark()

        // S5: one number moves the landing page's things and the sky (turn.ts).
        const { phase: at, turn, turned, homeTo } = journey()
        if (at === 'turning' && turn) {
          turnedTo = stepTurn(turnedTo, turn, delta * 1000, !active)
          if (turnedTo === (turn === 'in' ? 1 : 0)) turned()
        } else if (inSky(journey())) turnedTo = 1
        // Under a warp the picture stays as it was.
        else if (at === 'hero' || (at === 'returning' && homeTo === 'hero')) turnedTo = 0
        const pose = turnPose(turnedTo, !active)
        const slide = Math.round(-pose.slide * width * 10) / 10
        if (slide !== slid || pose.fade !== faded) {
          slid = slide
          faded = pose.fade
          if (mark) slideHero(mark.hero, slid, faded)
          for (const canvas of [trailCanvas, inkCanvas]) canvas.style.translate = `${slid}px`
          for (const canvas of [gl.domElement, trailCanvas, inkCanvas])
            canvas.style.opacity = String(faded)
        }
        const onHill = turnedTo === 0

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
        rig.apply(camera, height, yaw, 1 - pose.mix)
        observatory.slide(camera, pose.slide, TRAVEL)
        // The launch tilts the camera up while the wash rises (motion.md › S1).
        if (warpShared.tilt) {
          camera.rotation.x = warpShared.tilt
          camera.updateMatrixWorld()
        }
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
        placeHole()
        // Looking up in the sky: the hill sinks with the horizon (FR-009).
        const above = skyNow()
        observatory.sink(camera, above ? above.look(now, pose.mix) : 0)
        damp(pull, 'scale', pullTarget(active), motion.duration.follow / 1000, delta)
        // Out of the picture the loop waits, and goes on when it is back.
        const passed = onHill ? delta : 0
        const before = loopTime.current
        const t = (loopTime.current = active ? advanceLoop(before, passed, pull.scale) : 0)
        if (active) tellRound(before, t)
        loopAt(t, loop)
        syncWordmark(active)
        observatory.frame(camera, now, active ? delta : 0, active && flaring(t), active)
        flightAt(t, active, shown, width, height, flight)
        const { rock } = flight
        observatory.placeRock(
          camera,
          rock && onHill,
          flight.x,
          flight.y,
          flight.r,
          width,
          height,
          t,
        )
        // Somebody points at the observatory: it lights up, and its tube breathes (FR-002).
        if (wayIn.pointed && light.on === 0) light.since = now
        const wanted = wayIn.pointed ? 1 : 0
        if (active)
          damp(light, 'on', wanted, motion.duration.hover / 2000, delta, Infinity, undefined, 0.005)
        else light.on = wanted
        observatory.pointedAt(light.on, active ? now - light.since : 0)
        observatory.lensAt(camera, place.lens)
        observatory.footAt(camera, place.foot)
        place.sign = pose.sign
        placeWayIn(place)
        above?.frame(now, {
          shift: slid + TRAVEL * width,
          fade: pose.fade,
          settled: turnedTo === 1,
          reduced: !active,
          tier: startTier.current,
          observatory: [
            place.foot.x - place.dome * 0.62,
            place.foot.y - place.dome * 1.15,
            place.foot.x + place.dome * 0.62,
            height,
          ],
        })
        advance(now)
        diskFrame(observatory.blackHole, camera, width, height, disk)
        painted.trail = drawTrail(tctx, width, height, flight, painted.trail)
        painted.ink = drawInk(ictx, width, height, active ? loop : null, shown, disk, painted.ink)
        tagline.frame(passed, active)
        if (!drawn.current) {
          drawn.current = true
          callbacks.current.onFirstFrame()
        }
        // A return that ends in the sky holds until its files are there, or don't come (K11, K14).
        if (!mountDrawn && !(homeTo === 'sky' && skyFiles().getState().status === 'loading')) {
          mountDrawn = true
          callbacks.current.onDrawn()
        }
      },
    })

    // Reduced motion changed: the name is whole at once; turning it off starts from `whole`.
    const stopMotion = onReducedMotionChange(() => {
      loopTime.current = 0
      tagline.reset()
      restore(mark)
      wasHidden.fill(false)
      phase = 'whole'
      stage.invalidate()
    })

    // The turn begins, or the sky is left: also when the picture holds still.
    const stopJourney = journeyStore().subscribe((state, previous) => {
      if (state.phase !== previous.phase || state.turn !== previous.turn) stage.invalidate()
    })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      stopJourney()
      wayIn.wake = () => {}
      tonight?.close()
      for (const canvas of [gl.domElement, trailCanvas, inkCanvas]) {
        canvas.style.translate = canvas.style.opacity = ''
        if (canvas !== gl.domElement) canvas.style.width = ''
      }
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
  }, [get, stage, trail, ink, sky])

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
  const still = useSyncExternalStore(onReducedMotionChange, reducedMotion, () => true)
  return still ? null : <SlowWatch key={resumes} />
}

/**
 * A laptop keeps the monitor's own limit. A phone may go down to 28 frames a second, under its budget of
 * 30: the monitor counts both ends of a quarter of a second, so it reads those as 32.
 */
const PHONE_BOUNDS = (): [number, number] => [32, 60]
const dropTier = () => modeStore().getState().dropTier()
/** Lowers the tier and the sharpness one step when the frame rate stays low (D-164). */
function SlowWatch() {
  return (
    <PerformanceMonitor
      {...(coarsePointer() ? { bounds: PHONE_BOUNDS } : {})}
      onDecline={dropTier}
    />
  )
}

/**
 * Plays the warp on the stage's second slot (research R3, data-model.md › Warp): it steps the
 * warp's clock each frame, swaps the scenes at the swap point, holds until the new scene has drawn,
 * then reveals it. Click, tap, Space or Esc skip it. The journey store starts it. A trip to the
 * black hole and back keeps the scene and swaps the ship's area (feature 006, D-119).
 */
function WarpDriver({
  canvas,
  ready,
  onSwap,
}: {
  canvas: RefObject<HTMLCanvasElement | null>
  ready: RefObject<boolean>
  onSwap: (direction: Warp['direction']) => void
}) {
  const stage = useStage()
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const swap = useRef(onSwap)
  useEffect(() => {
    swap.current = onSwap
  }, [onSwap])
  const painter = useRef<ReturnType<typeof createWarpPainter>>(null)
  /** The visitor's own rocket, when it leads this launch (feature 008, D-132). */
  const leader = useRef<Lead>(null)
  const get = useThree((state) => state.get)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const paint = createWarpPainter(element)
    painter.current = paint
    const store = journeyStore()
    let run: WarpRun | null = null
    // A warp has the canvas to itself.
    warpShared.stretch = (...how) => {
      if (!run) paint?.stretch(...how)
    }
    let unregister: (() => void) | null = null

    const finish = () => {
      run = null
      warpShared.tilt = 0
      warpShared.skip = () => {}
      if (leader.current) pointerStore().getState().tell({ lead: null })
      leader.current = null
      unregister?.()
      unregister = null
      paint?.draw(null)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', skip, true)
      window.removeEventListener(SKIP_EVENT, skip)
    }
    const apply = (current: WarpRun, events: WarpEvents) => {
      if (events.swap) {
        // The same scene shows the other area from its next frame, which comes before the reveal.
        if (current.direction === 'out' || current.direction === 'back') ready.current = false
        swap.current(current.direction)
        store.getState().swapped()
      }
      if (events.revealed) store.getState().revealed()
      if (events.done) finish()
    }
    function skip() {
      hear('skip')
      if (run) apply(run, skipWarp(run))
      stage.invalidate()
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== ' ' && event.key !== 'Escape') return
      if (!run || run.stage !== 'run') return
      event.preventDefault()
      skip()
    }
    const start = (warp: Warp) => {
      // Read first: `finish` forgets the rocket of a launch that is still being revealed.
      const { lead } = pointerStore().getState()
      finish()
      const current = createWarp(warp.direction, warp.crossfade)
      run = current
      warpShared.heading = null
      if (lead && warp.direction === 'out' && !warp.crossfade) {
        const { width, height } = get().size
        leader.current = createLead(lead, store.getState().camera, width, height)
        // The pointer has just hidden: its rocket is here in the same frame.
        paint?.draw(warpFrame(current), leader.current)
      }
      warpShared.skip = skip
      window.addEventListener('keydown', onKey, true)
      window.addEventListener('pointerdown', skip, true)
      window.addEventListener(SKIP_EVENT, skip)
      unregister = stage.register(
        {
          frame: (_now, delta) => {
            if (run !== current) return
            apply(current, stepWarp(current, delta * 1000, ready.current))
            if (run !== current) return
            const frame = warpFrame(current)
            warpShared.tilt = frame.tilt
            const lead = leader.current
            if (lead) stepLead(lead, current, warpShared.heading)
            // The return runs the streaks backwards (the flight study).
            paint?.draw(
              current.direction === 'back' ? { ...frame, progress: 1 - frame.progress } : frame,
              lead,
            )
          },
        },
        'warp',
      )
    }
    const unsubscribe = store.subscribe((state, previous) => {
      if (state.warp && state.warp !== previous.warp) start(state.warp)
      // Cleared before its reveal (a failure, plain view): stop at once.
      else if (!state.warp && run && run.stage !== 'reveal') finish()
    })
    const now = store.getState().warp
    if (now) start(now)
    return () => {
      unsubscribe()
      finish()
      warpShared.stretch = () => {}
      painter.current = null
    }
  }, [canvas, get, ready, stage])

  useEffect(() => {
    painter.current?.resize(size.width, size.height, dpr)
    if (leader.current) sizeLead(leader.current, size.width, size.height)
  }, [size, dpr])

  return null
}

/** The hero has shown in this visit: an arrival after that isn't how the visit began. */
let heroShown = false

/**
 * Prints the System in over a page (S4, research R9, D-096): once an arrival's scene has drawn, the
 * journey starts at its place, and the scene's frames are copied through growing dots until they
 * join. It uses the warp's slot and canvas: only one of them can run.
 */
function PrintDriver({
  canvas,
  behind,
  drawn,
}: {
  canvas: RefObject<HTMLCanvasElement | null>
  behind: RefObject<HTMLCanvasElement | null>
  /** The scene for this address has drawn a frame since it mounted. */
  drawn: (path: string) => boolean
}) {
  const get = useThree((state) => state.get)
  const stage = useStage()
  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const scene = get().gl.domElement
    let unregister: (() => void) | null = null
    const stop = () => {
      unregister?.()
      unregister = null
      clearPrintIn(element)
    }
    const wait = () => {
      if (unregister) return
      /** Milliseconds into the print, or null while the scene isn't ready. */
      let time: number | null = null
      const frame = (_now: number, delta: number) => {
        const journey = journeyStore().getState()
        if (time === null) {
          const mode = modeStore().getState()
          if (!mode.arrival) return stop()
          const { path } = mode.arrival
          if (mode.universe !== 'ready' || !drawn(path)) return
          if (path === SKY) journey.printSky(!heroShown)
          else if (isWrong(path)) journey.printLost(!heroShown)
          else journey.printIn(path === '/system' ? null : path, !heroShown)
          mode.printing()
          time = 0
        } else {
          // Stopped from outside: a failure or plain view.
          if (journey.phase !== 'printing') return stop()
          time += delta * 1000
        }
        const reduced = reducedMotion()
        const p = time / (reduced ? motion.duration.reduced : motion.duration.printIn)
        if (p < 1) drawPrintIn(element, scene, behind.current, p, reduced)
        else {
          stop()
          journeyStore().getState().printed()
        }
      }
      unregister = stage.register({ frame }, 'warp')
    }
    const unsubscribe = modeStore().subscribe((state, previous) => {
      if (state.arrival && !previous.arrival) wait()
    })
    if (modeStore().getState().arrival) wait()
    return () => {
      unsubscribe()
      stop()
    }
  }, [canvas, behind, drawn, get, stage])
  return null
}

/** S2, when the black hole has the ship (feature 006, iris-driver.ts). */
function IrisDriver({ canvas }: { canvas: RefObject<HTMLCanvasElement | null> }) {
  const stage = useStage()
  useEffect(() => (canvas.current ? watchTrap(stage, canvas.current) : undefined), [canvas, stage])
  return null
}

/** The System or the sky has the screen: the plain page under it is out of reach. */
const underway = (state: JourneyState) => inSky(state) || inSystem(state) || skyward(state)
/** On the way home to the sky: its page is under the warp already. */
const skyward = ({ phase, homeTo }: JourneyState) => phase === 'returning' && homeTo === 'sky'
const inSystem = ({ scene, phase }: Pick<JourneyState, 'scene' | 'phase'>) =>
  scene === 'system' &&
  (phase === 'warping' ||
    phase === 'printing' ||
    phase === 'trapped' ||
    inFlight(phase) ||
    atPlace(phase))

/** Focus on the plain page's heading, once a poster swap has shown it. */
const focusPage = () => focusHeading()

/** At least half of the hero shows: of the screen, when the hero is taller (feature 005, O13). */
function heroOnScreen(): boolean {
  const box = document.querySelector('.hero')?.getBoundingClientRect()
  if (!box) return false
  const screen = window.innerHeight
  return Math.min(box.bottom, screen) - Math.max(box.top, 0) >= Math.min(box.height, screen) / 2
}

const coarsePointer = () => window.matchMedia(COARSE).matches

/** A System chunk that hasn't arrived by then takes the failure path (it would hold forever). */
const SYSTEM_TIMEOUT = 15_000

const NAMES = new Map(destinations.map((d) => [d.id, d.name]))
const nameOf = (id: string) =>
  id === PLANET_404 ? PLANET_NAME : id === HOME ? 'Earth' : (NAMES.get(id) ?? id)
const landSays = () => (coarsePointer() ? 'Tap Land.' : 'Press E to land.')

/** The trip to the black hole and back (feature 006, trip.md › Announcements). */
const TRIP_SAYS = {
  far: { start: 'Warping to the black hole.', end: 'Beside the black hole.' },
  home: { start: 'Warping home.', end: 'Back beside Earth.' },
} as const
/** The gravity trap (trap.md › Announcements). */
const TRAP_SAYS = {
  falling: `${WARNING}.`,
  freed: 'Garbage-collected. You were freed from memory. Back beside Earth. Try the autopilot.',
} as const
const offerSays = (offer: Offer) => {
  const how = coarsePointer() ? 'Tap Warp to' : 'Press E to'
  return `${how} ${offer === 'far' ? 'warp to the black hole' : 'warp home'}.`
}

/** The autopilot's and the range's announcements (contracts/flight-dom.md › Announcements). */
function sayFlight(state: JourneyState, previous: JourneyState) {
  if (onTrip(state) && !previous.warp) {
    announce(TRIP_SAYS[state.warp.direction].start)
    return
  }
  if (state.falling && !previous.falling) {
    announce(TRAP_SAYS.falling)
    return
  }
  if (state.offer && !previous.offer) announce(offerSays(state.offer))
  if (state.camera !== previous.camera) announce(`Camera: ${CAMERA_NAMES[state.camera]}.`)
  const target = state.autopilot.target
  const before = previous.autopilot.target
  if (target && target !== before) {
    announce(`Autopilot: flying to ${nameOf(target)}.`)
    return
  }
  if (state.phase === 'landing' && previous.phase !== 'landing' && state.at) {
    announce(`Landing at ${nameOf(state.at)}`)
    return
  }
  // Take-off has settled, or a landing was called off: the prompt's place is the one it left.
  if (
    previous.phase === 'takingOff' &&
    previous.at &&
    (state.phase === 'approaching' || state.phase === 'flying')
  ) {
    announce(`Back in flight near ${nameOf(previous.at)}`)
    return
  }
  if (state.inRange && state.inRange !== previous.inRange && !target)
    announce(`${nameOf(state.inRange)} in range. ${landSays()}`)
}

const REVEAL_SAYS = {
  fine: 'Solar system. Fly with W A S D, or open the autopilot with F.',
  coarse: 'Solar system. Steer with the joystick, or tap Autopilot.',
} as const

const noUpdates = () => () => {}

/** Where the visitor is now, in the sky. */
function sayPlace(before: string) {
  const title = skyFiles().getState().module?.titleNow()
  if (title) announce(before + title)
}

/** Focus on the hero's name after a return (feature 02's switch rule). */
function focusHero() {
  const heading = document.getElementById('hero-name')
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: true })
}

/** The plain page under the flight (contracts/flight-dom.md › Layers): inert while flying. */
function plainRegions(): HTMLElement[] {
  return [
    document.querySelector<HTMLElement>('body > header'),
    document.getElementById('main'),
    document.querySelector<HTMLElement>('body > footer'),
  ].filter((element): element is HTMLElement => element !== null)
}

const SKIP = {
  content: { href: '#main', text: 'Skip to content' },
  flight: { href: '#flight-area', text: 'Skip to flight' },
  sky: { href: '#sky-area', text: 'Skip to the sky' },
}

export function Universe({ tier, onFirstFrame, onFail }: UniverseProps) {
  const trail = useRef<HTMLCanvasElement>(null)
  const ink = useRef<HTMLCanvasElement>(null)
  const sky = useRef<HTMLCanvasElement>(null)
  const warp = useRef<HTMLCanvasElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const ready = useRef(true)
  const [system, setSystem] = useState<SystemModule | null>(null)
  /** The System has drawn since it mounted: an arrival prints in from then on. */
  const systemDrawn = useRef(false)
  /** The same for the Observatory, and the sky over it. */
  const hillDrawn = useRef(false)
  const scene = useJourney((state) => state.scene)
  const flying = useJourney(underway)
  const skyShows = useJourney(inSky)
  const printing = useJourney((state) => state.phase === 'printing')
  const arriving = useMode((state) => state.arrival !== null)
  const toSky = useMode((state) => state.arrival?.path === SKY)
  // An arrival's first scene is the System: the Observatory is never built for it (R9). The sky's is
  // the Observatory (feature 009, K6).
  const stageScene = toSky ? 'observatory' : arriving ? 'system' : scene
  const pathname = usePathname()
  const address = useAddress()
  /** The way back from the sky has ended: the focus goes to the sign. */
  const backOnSign = useRef(false)
  const fail = useRef(onFail)
  useEffect(() => {
    fail.current = onFail
  }, [onFail])

  const markDrawn = useCallback(() => {
    ready.current = true
    hillDrawn.current = true
  }, [])
  const first = useRef(onFirstFrame)
  useEffect(() => {
    first.current = onFirstFrame
  }, [onFirstFrame])
  const showHero = useCallback(() => {
    if (!modeStore().getState().arrival) heroShown = true
    first.current()
  }, [])
  const markSystemDrawn = useCallback(() => {
    ready.current = true
    systemDrawn.current = true
    first.current()
  }, [])
  useEffect(() => {
    if (stageScene === 'observatory') systemDrawn.current = false
    else hillDrawn.current = false
  }, [stageScene])
  const drawnFor = useCallback(
    (path: string) =>
      path === SKY
        ? hillDrawn.current && skyFiles().getState().status === 'ready'
        : systemDrawn.current,
    [],
  )

  // Declared before the effect whose cleanup resets the journey, so it lets go first.
  useEffect(() => followJourney(), [])
  // What can be heard lasts as long as the universe shows (feature 010).
  useEffect(() => startGate(), [])

  // Announcements, focus and the route work queued for the reveal (contracts/flight-dom.md).
  // Declared before the effect whose cleanup resets the journey, so it unsubscribes first.
  useEffect(
    () =>
      journeyStore().subscribe((state, previous) => {
        if (onTrip(previous) && state.phase === 'flying') {
          if (address.onRevealed(state, false)) return
          if (!state.autopilot.target) announce(TRIP_SAYS[previous.warp.direction].end)
        } else if (previous.phase === 'trapped' && state.phase === 'flying') {
          // A Back or another page asked for meanwhile comes first.
          if (address.onRevealed(state, false)) return
          announce(TRAP_SAYS.freed)
          return
        } else if (previous.phase === 'warping' && state.phase === 'flying') {
          if (address.onRevealed(state, true)) return
          announce(coarsePointer() ? REVEAL_SAYS.coarse : REVEAL_SAYS.fine)
        }
        // Lost in space says so itself (lost-box.tsx).
        if (
          previous.phase === 'printing' &&
          (state.phase === 'landed' || state.phase === 'flying') &&
          state.outside !== 'lost'
        )
          announce(`Universe on. ${state.at ? nameOf(state.at) : 'Solar system'}`)
        sayFlight(state, previous)
        if (state.phase === 'sky' && previous.phase !== 'sky') {
          sayPlace(previous.phase === 'printing' ? 'Universe on. ' : '')
        }
        if (state.phase === 'hero' && previous.phase !== 'hero') {
          // Another page may have come meanwhile (K15), or the sky's own, without it (K14).
          const onHill = window.location.pathname === '/'
          const returned = previous.phase === 'returning'
          const fromSky = previous.phase === 'turning' && onHill
          if (onHill && (returned || fromSky)) announce('Observatory.')
          // The page is out of reach until this change has been rendered.
          if (fromSky) backOnSign.current = true
          else if (returned && !onHill) focusPage()
          else focusHero()
        }
      }),
    [address],
  )

  // The System's chunk: fetched at idle once the hero is ready, silently tried again on a failed
  // idle fetch; at Launch a failure (or a fetch that never ends) takes the failure path (R1).
  useEffect(() => {
    let cancelIdle = () => {}
    let disposed = false
    let stalled: ReturnType<typeof setTimeout> | undefined
    const take = (module: SystemModule) => {
      if (disposed) return
      clearTimeout(stalled)
      setSystem(() => module)
    }
    const fetchIdle = () => {
      cancelIdle()
      cancelIdle = whenIdle(() => {
        loadSystem().then(take, () => {})
      })
    }
    /** Asks for the chunk now; a failure, or a fetch that never ends, takes the failure path. */
    const fetchNow = (waiting: () => boolean) => {
      clearTimeout(stalled)
      stalled = setTimeout(() => {
        if (disposed || !waiting()) return
        // A hung request: the next attempt (after "try again") asks again instead of waiting on it.
        systemImport = null
        fail.current()
      }, SYSTEM_TIMEOUT)
      loadSystem().then(take, () => !disposed && fail.current())
    }
    const mode = modeStore()
    const arrive = () => {
      if (mode.getState().arrival?.path === SKY) skyFiles().want()
      else fetchNow(() => mode.getState().arrival !== null)
    }
    // Its page stays, and says so (K14).
    const stopSky = skyFiles().subscribe(({ status }) => {
      const journey = journeyStore().getState()
      const coming = skyward(journey)
      if (status !== 'failed' || !(coming || mode.getState().arrival?.path === SKY)) return
      if (coming) journey.hillOnly()
      else mode.getState().giveUp()
      address.skyFailed()
    })
    if (mode.getState().arrival) arrive()
    else if (mode.getState().universe === 'ready') fetchIdle()
    const stopMode = mode.subscribe((state, previous) => {
      if (state.arrival && !previous.arrival) arrive()
      else if (state.universe === 'ready' && previous.universe !== 'ready') fetchIdle()
    })
    const stopJourney = journeyStore().subscribe((state, previous) => {
      if (skyward(state) && !skyward(previous)) skyFiles().want()
      if (state.phase !== 'warping' || previous.phase === 'warping') return
      if (state.scene !== 'observatory') return
      fetchNow(() => journeyStore().getState().phase === 'warping')
    })
    return () => {
      disposed = true
      clearTimeout(stalled)
      cancelIdle()
      stopSky()
      stopMode()
      stopJourney()
      // Unmounted (plain view, a failure): the journey starts over at the hero.
      journeyStore().getState().reset()
    }
  }, [address])

  // The plain page is inert while flying, and the skip link goes to the flight area (focused
  // directly, so it adds no history entry). Again after every route change: a new page brings a
  // new main.
  useEffect(() => {
    const regions = plainRegions()
    for (const region of regions) region.inert = flying
    const link = document.querySelector<HTMLAnchorElement>('body > a.sr-only')
    const skipTo = skyShows ? SKIP.sky : flying ? SKIP.flight : SKIP.content
    if (link && link.getAttribute('href') !== skipTo.href) {
      link.setAttribute('href', skipTo.href)
      link.textContent = skipTo.text
    }
    const toFlight = (event: MouseEvent) => {
      event.preventDefault()
      // An open card has the keyboard: the flight area behind it does nothing.
      const card = document.getElementById('land-title')
      ;(card ?? document.querySelector<HTMLElement>(skipTo.href))?.focus()
    }
    if (flying) link?.addEventListener('click', toFlight)
    // Not while the page is being printed over: losing its scrollbar would shift it.
    if (flying && !printing) document.documentElement.dataset.flight = ''
    else delete document.documentElement.dataset.flight
    if (!flying && backOnSign.current) {
      backOnSign.current = false
      document.querySelector<HTMLElement>('.sky-sign')?.focus({ preventScroll: true })
    }
    return () => link?.removeEventListener('click', toFlight)
  }, [flying, skyShows, printing, pathname])
  useEffect(
    () => () => {
      for (const region of plainRegions()) region.inert = false
      const link = document.querySelector<HTMLAnchorElement>('body > a.sr-only')
      if (link) {
        link.setAttribute('href', SKIP.content.href)
        link.textContent = SKIP.content.text
      }
      delete document.documentElement.dataset.flight
    },
    [],
  )

  // The way in (contracts/screen.md › The sign): a new hero brings a new empty place for it.
  // React asks again after each change of page.
  const slot = useSyncExternalStore(noUpdates, () => document.querySelector('.sky-sign-slot'))
  const corner = useSyncExternalStore(noUpdates, () => document.querySelector('.corner-slot'))
  const pressSign = useCallback(() => {
    skyFiles().press({ go: address.enterSky, fail: address.skyFailed })
    if (skyFiles().getState().waiting) announce('Loading the sky')
  }, [address])

  const hud = useMemo(
    () => ({
      onObservatory: address.goHome,
      onSky: address.flyToSky,
      onPlain: () => void switchToPlain(),
      // Another page of the site with S3, writing nothing: a link in a card (rule 16). The address change parks the flight, and Back brings it back.
      // Focus moves to the page's heading: the HUD that held it is hidden.
      onPage: (href: string) => {
        const go = () => void swapTo(href, address.push).then(focusPage)
        // Picked on the way to another place, that flight ends first, so Back finds the map (rule 13).
        if (inFlight(journeyStore().getState().phase)) address.whenFlying(go)
        else go()
      },
    }),
    [address],
  )

  // How the terminal asks the universe (feature 005).
  useEffect(() => {
    const { setPort } = terminalStore().getState()
    setPort(
      createPort({
        journey: () => journeyStore().getState(),
        settled: address.settled,
        heroOnScreen,
        openPage: hud.onPage,
        // An open card closes first.
        parkOnMap: () =>
          address.whenFlying(
            () =>
              void s3Swap(() => journeyStore().getState().park(), {
                reduced: reducedMotion(),
                onChanged: focusPage,
              }),
          ),
        focusFlight: () => document.getElementById('flight-area')?.focus({ preventScroll: true }),
        enterSky: pressSign,
        flyToSky: address.flyToSky,
      }),
    )
    return () => setPort(null)
  }, [address, hud, pressSign])

  const sharpness = useMode((state) => state.sharpness)
  const skyModule = useSkyFiles((state) => state.module)
  const SkyHud = skyModule?.SkyHud
  const Hud = system?.SystemHud
  const SystemScene = system?.SystemScene
  return (
    <>
      <div className="universe-scene" data-entry={UNIVERSE_MARKER}>
        {/* Behind the 3D canvas, which is clear where the sky is (feature 009, D-143). */}
        <canvas ref={sky} className="universe-sky" aria-hidden="true" width={0} height={0} />
        <UniverseBoundary onFail={onFail}>
          <Canvas
            frameloop="never"
            flat
            dpr={[1, sharpness]}
            camera={{ fov: 40, near: 0.1, far: 400, position: [0, 0, 0], rotation: [0, 0, 0] }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            aria-hidden="true"
          >
            <StageDriver layer={ink} onFail={onFail}>
              {stageScene === 'observatory' ? (
                <ObservatoryScene
                  tier={tier}
                  trail={trail}
                  ink={ink}
                  sky={sky}
                  onFirstFrame={showHero}
                  onDrawn={markDrawn}
                  onFail={onFail}
                />
              ) : SystemScene ? (
                <SystemStage
                  Scene={SystemScene}
                  tier={tier}
                  labels={labels}
                  ink={ink}
                  onDrawn={markSystemDrawn}
                />
              ) : null}
              <WarpDriver canvas={warp} ready={ready} onSwap={address.onSwap} />
              <PrintDriver canvas={warp} behind={sky} drawn={drawnFor} />
              <IrisDriver canvas={warp} />
            </StageDriver>
          </Canvas>
        </UniverseBoundary>
      </div>
      {/* Outside the scene's fade, so they stack with the HTML name (behind and above it). */}
      <canvas
        ref={trail}
        className="universe-trail"
        aria-hidden="true"
        hidden={stageScene !== 'observatory'}
      />
      <canvas ref={ink} className="universe-ink" aria-hidden="true" />
      <div ref={labels} className="flight-labels" aria-hidden="true" />
      <canvas ref={warp} className="universe-warp" aria-hidden="true" />
      {Hud && scene === 'system' ? <Hud {...hud} /> : null}
      {SkyHud && skyShows ? <SkyHud onBack={address.leaveSky} onPlain={hud.onPlain} /> : null}
      {slot && scene === 'observatory' ? createPortal(<SkySign onPress={pressSign} />, slot) : null}
      {/* The sky's bar has its own, in the same corner. */}
      {corner && scene === 'observatory'
        ? createPortal(<HeroCorner hidden={skyShows} />, corner)
        : null}
    </>
  )
}

/** The System scene with the stage it registers on (the context doesn't cross the chunk). */
function SystemStage({
  Scene,
  tier,
  labels,
  ink,
  onDrawn,
}: {
  Scene: SystemModule['SystemScene']
  tier: RunningTier
  labels: RefObject<HTMLDivElement | null>
  ink: RefObject<HTMLCanvasElement | null>
  onDrawn: () => void
}) {
  const base = useStage()
  // Parked, the loop is paused; during a launch the scene is still being built behind the streaks.
  const measured = useJourney(({ phase }) => phase !== 'parked' && phase !== 'warping')
  // A pause (parked, a hidden tab) starts the monitor over, so its gap isn't one very slow sample.
  const [resumes, setResumes] = useState(0)
  const stage = useMemo<Stage>(
    () => ({
      ...base,
      register: (entry, slot) =>
        base.register(
          {
            ...entry,
            onResume: () => {
              entry.onResume?.()
              setResumes((count) => count + 1)
            },
          },
          slot,
        ),
    }),
    [base],
  )
  return (
    <>
      <Scene tier={tier} stage={stage} labels={labels} ink={ink} onDrawn={onDrawn} />
      {/* During flight too (world-3d.md › Device tiers). */}
      {measured && <SlowWatch key={resumes} />}
    </>
  )
}
