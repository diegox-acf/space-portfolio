'use client'

// The System scene: the real solar system on the visit's date (feature 004), the ship waiting beside
// Earth, the camera following it, the labels layer, autopilot flights, the land range and picking a
// destination under a press. It registers its frame with the stage's
// one driver (research R2) and frees every geometry and material on unmount (FR-003).
import { useThree } from '@react-three/fiber'
import { gsap } from 'gsap'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import {
  devNull,
  experiments,
  extras,
  projects,
  roles,
  stack,
  voidFeed,
} from '../../../content/index.ts'
import { planet404Motion } from '../../../tokens/generated/planet-404.ts'
import { layout, motion } from '../../../tokens/generated/tokens.ts'
import { isWrong } from '../../lib/destinations.ts'
import { reducedMotion } from '../../plain/motion-preference.ts'
import { areaOf } from '../../state/area.ts'
import {
  atPlace,
  HOME,
  inFlight,
  journeyStore,
  onTrip,
  type Area,
  type CameraView,
  type JourneyState,
} from '../../state/journey-store.ts'
import { modeStore } from '../../state/mode-store.ts'
import { hear } from '../../state/sound.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { voidStore } from '../../state/void-store.ts'
import {
  createCameraRig,
  snapCamera,
  stepCamera,
  wantedPose,
  type CameraPose,
} from '../logic/cameras.ts'
import { BESIDE, EDGES, offerAt, startIn } from '../logic/area.ts'
import { clearFor, hideInTheWay } from '../logic/aside.ts'
import { planAutopilot, stepAutopilot, type AutopilotRun, type Pose } from '../logic/autopilot.ts'
import {
  createDeparture,
  departurePose,
  stepDeparture,
  type DepartureRun,
} from '../logic/departure.ts'
import { stepFlight, wrap } from '../logic/flight.ts'
import {
  createWay,
  crossed,
  edgesOutside,
  flyNearEdge,
  fromSun,
  leaveCourse,
  leavingView,
  letGo,
  PLANET,
  stepSince,
  toPlanet,
  type LeavingView,
} from '../logic/heliopause.ts'
import {
  blocksView,
  createLanding,
  startTakeOff,
  stepLanding,
  type LandingRun,
  type TakeOffRun,
} from '../logic/landing.ts'
import { mergeInput, steerByKnob } from '../logic/knob.ts'
import { onLabel, onLeader } from '../logic/label-place.ts'
import type { Hole } from '../../state/pointer-store.ts'
import { announce } from '../../ui/announcer.tsx'
import { pickSpot, type ScreenSpot } from '../logic/pointing.ts'
import { createRangeTracker, keepsRange, type Placed } from '../logic/range.ts'
import { reticleOn, reticleToward } from '../logic/reticle.ts'
import { SHIP_SCALE } from '../logic/ship-pose.ts'
import { steerToward } from '../logic/steer.ts'
import { LAYOUT } from './layout.ts'
import { enters, longer, stepFall, stretch, thinner } from '../logic/trap.ts'
import { voidLines } from '../logic/void-lines.ts'
import { buildScenery, planet404, type LandingPlace } from '../logic/world.ts'
import { pullPointer, tellShip } from '../pointer-facts.ts'
import type { Stage } from '../stage-driver.ts'
import { warpShared } from '../warp/state.ts'
import { systemSteps, type SystemWorld } from './assemble.ts'
import { BODIES, type BodyId } from './bodies.ts'
import { NOZZLE } from './ship.ts'
import { resetRuntime, showLeaving, showPointing, type PointingView } from './runtime.ts'
import { createLabels, type Named } from './labels.ts'
import { abandon, buildInSlices } from './slices.ts'
import { createVoidWords } from './void-words.ts'

export interface SystemSceneProps {
  tier: RunningTier
  stage: Stage
  labels: RefObject<HTMLDivElement | null>
  /** The 2D canvas over the 3D: the texts that fall into the black hole (feature 006, R6). */
  ink: RefObject<HTMLCanvasElement | null>
  /** The System has drawn its first frame: the warp may reveal it. */
  onDrawn: () => void
}

/** How the ship leans into an autopilot turn: radians at most, per radian a second, and how fast. */
const BANK = { max: 0.5, perTurn: 0.35, ease: 9 }

/** Nothing to bump into, while the ship rests beside a destination. */
const NO_BODIES: SystemWorld['colliders'] = []
/** How far ahead a hold above the horizon aims, in world units (past the soft edge). */
const FAR_AIM = 100

/** What a laptop's card takes of the right side: its width and its margin. */
const CARD = layout.width.card + layout.space['4']

/** On the way out of a card, the ship shows again once the camera is this far from it. */
const SHIP_CLEAR = 4
/** Bodies that step aside when they stand in a landing's view: never Earth (FR-019), except for the
 * comet (D-127). */
const MAY_HIDE = (Object.keys(BODIES) as BodyId[]).filter((id) => id !== 'earth')

/** The camera the Observatory set up, put back when the System unmounts. */
interface CameraBefore {
  fov: number
  near: number
  far: number
}

/** The place an arrival is loading for, or null (also for free flight). */
const arrivingAt = () => modeStore().getState().arrival?.path ?? null

/** The area on screen: an arrival behind its page already shows the one it will print in at. */
function areaShown(arriving: string | null, { area, parkedFrom }: JourneyState): Area {
  if (arriving === null) return area
  // The map goes on with a paused flight where it was; otherwise it starts beside Earth.
  if (arriving === '/system') return parkedFrom && parkedFrom !== 'landed' ? area : 'system'
  return areaOf(arriving)
}

/** The longest the first frame waits for the GPU's programs, in ms: a driver may never answer. */
const COMPILE_WAIT = 2000
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export function SystemScene({ tier, stage, labels, ink, onDrawn }: SystemSceneProps) {
  const get = useThree((state) => state.get)
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const drawnRef = useRef(onDrawn)
  useEffect(() => {
    drawnRef.current = onDrawn
  }, [onDrawn])
  const controls = useRef<{ relayout: () => void; setTier: (tier: RunningTier) => void } | null>(
    null,
  )
  const startTier = useRef(tier)
  // Thrown while rendering, so the stage's boundary shows the plain page (FR-040).
  const [failure, setFailure] = useState<{ error: unknown } | null>(null)
  if (failure) throw failure.error

  useEffect(() => {
    const { gl, scene, advance } = get()
    const camera = get().camera as PerspectiveCamera
    // The one time the date is read (D-085): from here the two clocks run on flown seconds.
    const lists = { projects, experiments, extras, roles, stack }
    const steps = systemSteps(lists, startTier.current, Date.now())

    /** Runs the built System; returns what undoes it. */
    const start = (world: SystemWorld) => {
      const before: CameraBefore = { fov: camera.fov, near: camera.near, far: camera.far }
      camera.near = 0.1
      camera.far = 600
      const { placed, scenery, planet } = world.places
      /** The area the ship is in, as last drawn. */
      let area: Area = 'system'
      const runtime = resetRuntime(startIn(area, placed))
      runtime.placed = placed
      const flight = runtime.flight
      warpShared.heading = flight.heading
      const rig = createCameraRig()
      snapCamera(rig, journeyStore().getState().camera, flight)
      const labelLayer = labels.current
      // Destinations, then the bodies no mission goes to.
      const bare = buildScenery(lists)
      const named: Named[] = [
        ...world.destinations.map(({ id, name, kind, label, host }) => ({
          id,
          name,
          kind,
          label,
          nearEarth: kind !== 'earth' && (host === 'earth' || host === 'moon'),
        })),
        ...bare.map(({ id, name }) => ({
          id,
          name,
          kind: 'scenery',
          label: 'no mission yet',
          nearEarth: id === 'moon',
        })),
      ]
      const all: readonly Placed[] = [...placed, ...scenery]
      /** Planet 404 comes last in every list, and only once the ship is out there (FR-001, FR-006). */
      const beyond: readonly Placed[] = [...all, planet]
      let named404 = false
      /** What can be pointed at and has a name in each area, in the labels' order. */
      const spotsIn: Record<Area, readonly (Placed | null)[]> = {
        system: all,
        void: all.map((d) => (d.id === BESIDE.id ? BESIDE : null)),
      }
      /** Turning toward the warp, low over the plane, all names would pile up on the sun. */
      const unnamed: readonly null[] = beyond.map(() => null)
      const inReach: Record<Area, readonly Placed[]> = { system: placed, void: [BESIDE] }
      const reachBeyond: readonly Placed[] = [...placed, planet]
      const way = createWay()
      const wayOut: LeavingView = { words: false, dots: null, stretch: 0 }
      /** The stars, or the night over them, were drawn in the last frame. */
      let stretching = false
      /** Reduced motion: the way through is a short fade, unless the autopilot's own cut covers it. */
      let fades = false
      const lampFrom = { distance: 0, toPlanet: Infinity, border: false }
      /** Out there, and close enough for the planet to show and have its name (D-159). */
      let beyondNow = false
      const newest = world.destinations.find((d) => d.kind === 'mission')?.id ?? null
      const newestKind = `${named.find((d) => d.id === newest)?.label ?? ''} · newest`
      const tags = labelLayer ? createLabels(labelLayer, named, newest) : null
      const eat = (id: number) => {
        hear('zip')
        voidStore().getState().eaten(id)
      }
      const words = ink.current
        ? createVoidWords(
            ink.current,
            world.hole,
            voidLines(voidFeed, devNull),
            () => voidStore().getState().meals,
            eat,
          )
        : null
      const inSight = { dt: 0, reduced: false, camera, right: 1, bottom: 1 }
      const earth = placed.find((d) => d.id === '/contact')
      const stationId = world.destinations.find((d) => d.kind === 'station')?.id
      /** Places close to Earth or the Moon, where the autopilot picks its side. */
      const crowded = new Set(
        world.destinations.filter((d) => d.host === 'earth' || d.host === 'moon').map((d) => d.id),
      )
      const tip = new Vector3()
      const point = new Vector3()
      let time = 0
      let width = 1
      let height = 1
      let drawn = false
      let snaps = runtime.snaps
      const ease = gsap.parseEase(motion.easing.travel.gsap ?? 'none')
      const pose: Pose = { x: 0, z: 0, heading: 0 }
      // The ship only lands at the black hole in its own area.
      const byId = new Map([...placed, planet].map((d) => [d.id, d.id === BESIDE.id ? BESIDE : d]))
      /** The autopilot flight now, and its reduced-motion cut (ms into it), if any. */
      let run: AutopilotRun | null = null
      let cut: number | null = null
      let jumped = false
      /** Turning toward the other area, before the warp (R2). */
      let departure: DepartureRun | null = null
      /** How far the black hole has the ship stretched, 0…1. */
      let stretched = 0
      /** After an arrival: the destination the ship rests at, what it moves along with (the destination,
       * but Earth for the station, which circles it too fast to follow, D-098), and where that was. */
      const keep = { id: null as string | null, with: placed[0]!, x: 0, z: 0 }
      const keepAt = (at: Placed) => {
        keep.id = at.id
        keep.with = at.id === stationId && earth ? earth : at
        keep.x = keep.with.x
        keep.z = keep.with.z
      }
      /** The place the ship was put beside by a print-in, while it plays. */
      let seated: string | null = null
      /** Arriving by address, the ship is where the autopilot would have left it. */
      const seat = (at: Placed) => {
        const there = planAutopilot(flight, at, at.id, crowded.has(at.id) ? world.nearEarth : [])
        stepAutopilot(there, there.duration, ease, at, pose)
        flight.x = pose.x
        flight.z = pose.z
        flight.heading = facing(at.x, at.z)
        flight.speed = 0
        flight.bank = 0
        keepAt(at)
      }
      /** Arriving at a wrong address: beside Planet 404, between it and the sun, facing it. */
      const seatLost = () => {
        const share = 1 - LAYOUT.planet404.lost / fromSun(planet)
        flight.x = planet.x * share
        flight.z = planet.z * share
        flight.heading = facing(planet.x, planet.z)
        flight.speed = 0
        flight.bank = 0
        keep.id = null
        runtime.snaps++
      }
      let track = createRangeTracker()
      /** Where "Autopilot home" ends: the spot every flight starts at, which moves along with Earth. */
      const home = { id: HOME, x: 0, z: 0, radius: 0, stop: 0, heading: 0 }
      const aside = { x: 0, z: 0 }
      const findHome = () => {
        Object.assign(home, startIn('system', placed))
        aside.x = home.x - (earth?.x ?? 0)
        aside.z = home.z - (earth?.z ?? 0)
        return home
      }
      const homeNow = () => {
        home.x = aside.x + (earth?.x ?? 0)
        home.z = aside.z + (earth?.z ?? 0)
        return home
      }
      /** The autopilot has arrived, and the ship is at rest. */
      const arrived = (id: string) => {
        if (id === HOME) {
          flight.heading = home.heading
          announce('Back beside Earth.')
        } else keepAt(byId.get(id)!)
        journeyStore().getState().arrive(id)
      }

      // Landings (FR-017 to FR-022): the swoop in, the card's slow orbit, and the way back out.
      const placeOf = new Map<string, LandingPlace>(world.destinations.map((d) => [d.id, d]))
      placeOf.set(planet.id, planet404())
      const landScene = { places: world.places, beside: BESIDE }
      const view = { aspect: 1, phone: false, width: 1, height: 1 }
      const hole: Hole = { x: 0, y: 0, reach: 0 }
      const pose3: CameraPose = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 }
      const back: CameraPose = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 }
      const spot = { x: 0, y: 0 }
      let landing: LandingRun | null = null
      let leaving: TakeOffRun | null = null
      const endLanding = () => {
        landing = null
        leaving = null
        world.hidden.clear()
        world.clear.on = false
        world.ship.object.visible = true
        runtime.spot = null
        track = createRangeTracker(journeyStore().getState().inRange)
      }
      const canvas = gl.domElement
      const endRun = () => {
        run = null
        cut = null
        jumped = false
        canvas.style.opacity = ''
        world.path.update(null, 0)
        // Count ranges afresh from the store's own `inRange`, the truth after a flight.
        track = createRangeTracker(journeyStore().getState().inRange)
      }
      /** The visitor stays after all: whatever is in range shows its prompt again. */
      const endDeparture = () => {
        if (!departure) return
        departure = null
        track = createRangeTracker(journeyStore().getState().inRange)
      }
      /** The other area is on screen from this frame on: the ship starts at its own spot there. */
      const enterArea = (next: Area) => {
        area = next
        // A trip away ends what was still being eaten.
        voidStore().getState().clear()
        words?.clear()
        if (run) endRun()
        departure = null
        keep.id = null
        leaveCourse(way)
        way.since = null
        Object.assign(flight, startIn(area, placed), { speed: 0, bank: 0 })
        // Home again from inside the black hole (S2).
        stretched = 0
        world.ship.object.visible = true
        world.exhaust.clear()
        track = createRangeTracker(journeyStore().getState().inRange)
        runtime.held = null
        runtime.snaps++
      }
      const facing = (x: number, z: number) => Math.atan2(-(x - flight.x), -(z - flight.z))
      const ray = new Vector3()
      const onPlane = { x: 0, z: 0 }
      const aim = { thrust: 0, turn: 0, most: 1 }
      /** Where the canvas sits, measured on each relayout (it fills the viewport in flight). */
      let box = canvas.getBoundingClientRect()
      /**
       * The point on the system's plane under a client point. Above the horizon (the top of the
       * chase view) it is a far point straight along that direction, so a hold there flies ahead.
       */
      const planeAt = (clientX: number, clientY: number) => {
        if (box.width === 0 || box.height === 0) return null
        ray
          .set(
            ((clientX - box.left) / box.width) * 2 - 1,
            -((clientY - box.top) / box.height) * 2 + 1,
            0.5,
          )
          .unproject(camera)
          .sub(camera.position)
        if (ray.y >= -0.02) {
          const flat = Math.hypot(ray.x, ray.z)
          if (flat < 1e-6) return null
          onPlane.x = camera.position.x + (ray.x / flat) * FAR_AIM
          onPlane.z = camera.position.z + (ray.z / flat) * FAR_AIM
          return onPlane
        }
        const t = -camera.position.y / ray.y
        onPlane.x = camera.position.x + ray.x * t
        onPlane.z = camera.position.z + ray.z * t
        return onPlane
      }
      /** The visitor's controls, as the flight's input. */
      const readControls = (view: CameraView) => {
        const { keys, steer, knob, push } = runtime.controls
        const point = steer && !knob ? planeAt(steer.x, steer.y) : null
        if (knob) steerByKnob(knob, view === 'top' ? 0 : rig.yaw, flight.heading, aim)
        else if (point) {
          steerToward(flight, point, aim)
          aim.most = 1
        }
        mergeInput(keys, knob || point ? aim : null, push, flight.input)
      }

      /** One frame at a place: the camera's pose goes to the rig, and the store hears what happened. */
      const stepPlace = (at: Placed, journey: JourneyState, dt: number, reduced: boolean) => {
        const dest = placeOf.get(at.id)!
        if (landing?.dest !== dest) {
          if (run) endRun()
          leaving = null
          // Only a landing has a way in: arriving by address, the camera is already there (R9).
          landing = createLanding(
            dest,
            landScene,
            journey.phase === 'landing' ? rig : null,
            reduced,
          )
          keepAt(at)
          flight.speed = 0
          flight.bank = 0
        }
        view.aspect = width / height
        view.phone = width < layout.breakpoint.card
        view.width = width
        view.height = height
        if (journey.phase === 'takingOff') {
          leaving ??= startTakeOff(rig, at)
          wantedPose(journey.camera, flight, flight.heading, 0, back)
          const done = leaving.step(dt, ease, back, at, reduced, pose3)
          Object.assign(rig, pose3)
          rig.yaw = flight.heading
          rig.fov = motion.cameras.fov
          world.hidden.clear()
          world.clear.on = false
          const clear = Math.hypot(rig.px - flight.x, rig.py, rig.pz - flight.z) > SHIP_CLEAR
          world.ship.object.visible ||= clear
          tellShip(world.ship.object.visible)
          if (done) {
            journey.airborne()
            endLanding()
          }
          return
        }
        const wasGone = landing.shipGone
        stepLanding(landing, dt, ease, landScene, view, reduced, pose3)
        Object.assign(rig, pose3)
        rig.fov += (motion.cameras.fov - rig.fov) * (reduced ? 1 : 1 - Math.exp(-4.5 * dt))
        if (landing.shipGone && !wasGone) flight.heading = facing(at.x, at.z)
        world.ship.object.visible = !landing.shipGone
        tellShip(!landing.shipGone)
        world.hidden.clear()
        world.clear.on = false
        if (dest.framing.side === 'ahead') {
          // Nothing stands in front of the comet or its trail (D-127, D-129).
          clearFor(world.clear, rig, at)
          hideInTheWay(world.clear, world.places.bodies, world.hidden)
        } else if (area === 'system')
          for (const id of MAY_HIDE) {
            const body = world.places.bodies[id]
            blocker.x = body.x
            blocker.y = body.y
            blocker.z = body.z
            blocker.radius = BODIES[id].size
            if (id !== dest.host && blocksView(rig, at, blocker)) world.hidden.add(id)
          }
        if (landing.cardOpen) journey.touchDown()
      }
      const blocker = { x: 0, y: 0, z: 0, radius: 0 }

      // Pointing (FR-012 to FR-016): where everything is on screen, projected once a frame.
      const pool: ScreenSpot[] = beyond.map((d) => ({
        id: d.id,
        x: 0,
        y: 0,
        radius: 0,
        inner: 0,
        depth: 0,
      }))
      const onScreen: ScreenSpot[] = []
      const project = () => {
        const scale = height / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2))
        const pixels = (d: Placed) =>
          (d.radius / point.set(d.x, d.y, d.z).distanceTo(camera.position)) * scale
        onScreen.length = 0
        const spots = beyondNow ? beyond : spotsIn[area]
        for (let i = 0; i < spots.length; i++) {
          const d = spots[i]
          if (!d) continue
          const spot = pool[i]!
          spot.radius = pixels(d)
          spot.depth = point.distanceTo(camera.position)
          spot.inner = d.inside > 0 && earth ? pixels(earth) : 0
          point.set(d.x, d.y, d.z).project(camera)
          if (point.z > 1) continue
          spot.x = ((point.x + 1) / 2) * width
          spot.y = ((1 - point.y) / 2) * height
          onScreen.push(spot)
        }
      }
      /**
       * What a point is on, for the pointer and for a press: the printed label, a name, the body
       * nearest for its size, or the line up to the label.
       */
      const under = (x: number, y: number, reach: number) => {
        const { label } = runtime
        if (label && onLabel(label, x, y)) return label.id
        const id = tags?.hit(x, y) ?? pickSpot(onScreen, x, y, reach)
        return id ?? (label && onLeader(label, x, y) ? label.id : null)
      }
      runtime.pick = (clientX, clientY, finger) => {
        project()
        const reach = finger ? motion.touch.hitPx : motion.pointing.minReach
        return under(clientX - box.left, clientY - box.top, reach)
      }
      const nameOf = new Map(named.map((d) => [d.id, d]))
      /** Its name, printed for the first time once the ship is out there. */
      const name404 = () => {
        if (named404) return
        named404 = true
        const { id, name, kind, label } = placeOf.get(planet.id)!
        const its = { id, name, kind, label, nearEarth: false }
        nameOf.set(id, its)
        tags?.add(its)
      }
      /** The way through on screen: the words go to the HUD, the stars to the stage's canvas. */
      const showWay = (reduced: boolean) => {
        const { words, stretch: far } = leavingView(way, wayOut)
        showLeaving(words ? wayOut : null)
        const fade = way.since === null ? 1 : (way.since * 1000) / motion.duration.reduced
        const night = reduced && fades && fade < 1 ? 1 - Math.abs(fade * 2 - 1) : 0
        // Squared: hardly there at first, then all at once.
        const level = reduced ? 0 : far * far
        if (level === 0 && night === 0 && !stretching) return
        stretching = level > 0 || night > 0
        point.copy(world.lamp404).project(camera)
        warpShared.stretch(level, ((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height, night)
      }
      const pointing: PointingView = {
        id: null,
        name: '',
        kind: '',
        held: false,
        atMouse: true,
        reticle: { x: 0, y: 0, size: 0, stretch: 1, angle: 0 },
        width: 0,
        height: 0,
      }
      const pointer = { x: 0, y: 0 }
      /** What the reticle is on this frame, drawn; the camera and the matrices are this frame's. */
      const stepPointing = (free: boolean, reduced: boolean): string | null => {
        const { keys, steer, knob, push } = runtime.controls
        if (!free || keys.thrust !== 0 || keys.turn !== 0 || knob || push) runtime.held = null
        const mouse = free && !steer && !knob ? runtime.pointer : null
        if (!mouse && !runtime.held) {
          showPointing(null)
          return null
        }
        project()
        if (mouse) {
          pointer.x = mouse.x - box.left
          pointer.y = mouse.y - box.top
        }
        const id =
          runtime.held ?? (mouse ? under(pointer.x, pointer.y, motion.pointing.minReach) : null)
        if (id !== runtime.dismissed) runtime.dismissed = null
        else if (id) {
          showPointing(null)
          return null
        }
        const spot = id ? onScreen.find((s) => s.id === id) : undefined
        // It drifted out of view, so there is nothing left to tap again.
        if (
          runtime.held &&
          (!spot || spot.x < 0 || spot.x > width || spot.y < 0 || spot.y > height)
        ) {
          runtime.held = null
          showPointing(null)
          return null
        }
        const about = id ? nameOf.get(id) : undefined
        let shown = false
        if (spot && about) {
          reticleOn(spot, pointing.reticle)
          pointing.id = about.id
          pointing.name = about.name
          pointing.kind = about.id === newest ? newestKind : about.label
          shown = true
        } else if (mouse && !id) {
          const hole = onScreen.find((s) => s.id === '/dev/null')
          pointing.id = null
          shown = hole !== undefined && reticleToward(pointer, hole, reduced, pointing.reticle)
        }
        pointing.held = runtime.held !== null
        pointing.atMouse =
          !pointing.held ||
          (mouse !== null && under(pointer.x, pointer.y, motion.pointing.minReach) === runtime.held)
        pointing.width = width
        pointing.height = height
        showPointing(shown ? pointing : null)
        return shown ? pointing.id : null
      }

      const relayout = () => {
        const { size: area, viewport } = get()
        width = Math.max(1, area.width)
        height = Math.max(1, area.height)
        box = canvas.getBoundingClientRect()
        view.width = width
        view.height = height
        view.phone = width < layout.breakpoint.card
        words?.resize(width, height, viewport.dpr)
        world.setPixelRatio(viewport.dpr)
        const perUnit = height / 2 / Math.tan(MathUtils.degToRad(motion.cameras.fov / 2))
        world.exhaust.setScale(viewport.dpr, perUnit)
        world.setScreen(viewport.dpr, perUnit, view)
        stage.invalidate()
      }
      controls.current = {
        relayout,
        setTier: (next) => {
          world.setTier(next)
          stage.invalidate()
        },
      }

      // One frame context, filled in place each frame.
      const context = {
        ...{ dt: 0, time: 0, reduced: false, camera, area: area as Area },
        ...{ outside: false, lampFrom },
      }
      const unregister = stage.register({
        continuous: true,
        frame: (now, delta) => {
          const reduced = reducedMotion()
          const journey = journeyStore().getState()
          const moving = journey.phase !== 'parked'
          // At a place, also while its open card is parked; the visitor has no controls there.
          // Loading behind its page, it already shows the place it will print in at.
          const arriving = arrivingAt()
          const shownArea = areaShown(arriving, journey)
          if (shownArea !== area) enterArea(shownArea)
          context.area = area
          // Arriving at a wrong address, the ship is beside Planet 404 already (feature 011, N1).
          const comesLost = arriving !== null && isWrong(arriving)
          const lost = comesLost || (arriving === null && journey.outside === 'lost')
          const at = arriving ?? journey.at
          const here = at ? byId.get(at) : undefined
          const landed =
            here !== undefined &&
            (atPlace(journey.phase) || journey.phase === 'printing' || !moving || arriving !== null)
          const dt = moving ? delta : 0
          time += dt
          context.dt = dt
          context.time = time
          context.reduced = reduced
          context.outside = area === 'system' && (comesLost || journey.outside !== null)
          lampFrom.distance = fromSun(flight)
          lampFrom.toPlanet = toPlanet(flight)
          // Lost beside it, it has no name and can't be picked (FR-021).
          beyondNow = context.outside && !lost && lampFrom.toPlanet < planet404Motion.dawnFrom
          if (beyondNow) name404()
          // Often outside the picture while the ship heads its way (D-154): the usual camera looks down.
          lampFrom.border =
            !landed &&
            lampFrom.distance > planet404Motion.lampFrom &&
            lampFrom.toPlanet > PLANET.reach * 2 &&
            Math.cos(facing(PLANET.x, PLANET.z) - flight.heading) > 0
          world.place(context)
          // From the print-in on: a visitor who stays on the page leaves a paused flight where it was.
          // Lost with no flight behind the page, the ship is there from the first frame.
          const begins = comesLost && journey.phase === 'hero'
          if (journey.phase !== 'printing' && !begins) seated = null
          else if (lost && journey.parkedFrom === null) {
            if (seated !== planet.id) {
              seated = planet.id
              seatLost()
            }
          } else if (here && seated !== here.id) {
            seated = here.id
            seat(here)
          }
          if (landed) {
            flight.input.thrust = 0
            flight.input.turn = 0
            flight.input.boost = false
          } else if (moving) readControls(journey.camera)

          // The autopilot (D-077, D-078): a flight to the target, which keeps moving on its orbit.
          const printing = journey.phase === 'printing'
          // Between the areas the ship waits for the warp's cover, then for its reveal.
          const between = onTrip(journey) || journey.phase === 'trapped'
          const target = moving && !printing && !between ? journey.autopilot.target : null
          const away = target !== null && !landed && areaOf(target) !== area
          if (away) {
            const input = flight.input
            if (run) endRun()
            if (input.thrust !== 0 || input.turn !== 0) {
              endDeparture()
              journey.takeControl()
            } else {
              keep.id = null
              // It is leaving: no "Land" while it turns.
              journey.leaveRange()
              if (reduced) journey.depart({ crossfade: true })
              else {
                departure ??= createDeparture(flight, area, rig)
                if (stepDeparture(departure, flight, dt, ease, world.colliders)) journey.depart()
              }
            }
          } else if (!between) endDeparture()
          const homeward = target === HOME
          if (homeward && run?.target !== HOME) findHome()
          const goal = homeward ? homeNow() : target && !away ? byId.get(target) : undefined
          if (goal && run?.target !== goal.id) {
            // A new target, or another one picked mid-flight: from where the ship is now.
            if (run) endRun()
            keep.id = null
            const near = homeward || crowded.has(goal.id)
            run = planAutopilot(flight, goal, goal.id, near ? world.nearEarth : [])
          } else if (!goal && run) endRun()
          if (run && goal) {
            const input = flight.input
            if (input.thrust !== 0 || input.turn !== 0) {
              // A flight key, a hold, the knob or the Boost button hands control back where the ship
              // is (Shift alone, as in Shift+Tab, doesn't).
              flight.speed = run.speed
              endRun()
              journey.takeControl()
            } else {
              if (reduced && cut === null) {
                cut = 0
                world.path.update(null, 0)
              }
              if (cut !== null) {
                // Reduced motion: a fade-through cut to the arrival point (motion.duration.reduced).
                const total = motion.duration.reduced
                const half = total / 2
                cut += delta * 1000
                if (cut >= half && !jumped) {
                  jumped = true
                  stepAutopilot(run, run.duration, ease, goal, pose)
                  flight.x = pose.x
                  flight.z = pose.z
                  flight.heading = homeward ? home.heading : facing(goal.x, goal.z)
                  flight.speed = 0
                  flight.bank = 0
                  runtime.snaps++
                }
                canvas.style.opacity = String(Math.min(1, Math.abs(cut - half) / half))
                if (cut >= total) {
                  endRun()
                  arrived(goal.id)
                }
              } else {
                const before = flight.heading
                const done = stepAutopilot(run, dt, ease, goal, pose)
                flight.x = pose.x
                flight.z = pose.z
                flight.heading = pose.heading
                flight.speed = run.speed
                const rate = dt > 0 ? wrap(pose.heading - before) / dt : 0
                const lean = Math.max(-BANK.max, Math.min(BANK.max, rate * BANK.perTurn))
                flight.bank += (reduced ? 0 : lean - flight.bank) * (1 - Math.exp(-BANK.ease * dt))
                world.path.update(run, ease(run.t))
                if (done) {
                  flight.heading = facing(goal.x, goal.z)
                  flight.speed = 0
                  endRun()
                  arrived(goal.id)
                }
              }
            }
          }
          // An autopilot flight crosses the edge as if it weren't there.
          if (target && !away && area === 'system') {
            const { outside, passed, inside } = journeyStore().getState()
            const border = crossed(flight, outside !== null, target === planet.id)
            if (border === 'passed') {
              fades = false
              letGo(way)
              passed()
            } else if (border) inside()
          }
          // After an arrival the ship moves along with the destination, so the land prompt stays, until
          // the visitor steers or boosts (D-083).
          if (keep.id && moving && !run && !between) {
            const input = flight.input
            if (input.thrust !== 0 || input.turn !== 0 || input.boost) keep.id = null
            else {
              flight.x += keep.with.x - keep.x
              flight.z += keep.with.z - keep.z
              keep.x = keep.with.x
              keep.z = keep.with.z
            }
          }
          // At rest nothing pushes it: a push would add up, and carry it out of range.
          const adrift = moving && !run && !landed && !departure && !between
          // The gravity trap (D-117): inside the pull with nobody but the visitor at the controls.
          const inside = area === 'void' && Math.hypot(flight.x, flight.z) < LAYOUT.void.ring
          // Not on the way back to the hero: the warp has the ship then.
          const steered = adrift && inFlight(journey.phase)
          if (steered && inside) {
            if (!printing) {
              journey.fall()
              if (stepFall(flight, dt, reduced)) {
                journey.caught()
                world.ship.object.visible = journeyStore().getState().phase !== 'trapped'
              }
            }
          } else if (adrift || (onTrip(journey) && !departure)) {
            // Warping by hand it coasts on, under the rising streaks.
            const solid = keep.id || area === 'void' ? NO_BODIES : world.colliders
            const { outside, passed, inside } = journeyStore().getState()
            if (steered && area === 'system') {
              const border = flyNearEdge(way, flight, dt, solid, reduced, outside !== null)
              if (border === 'passed') {
                fades = true
                passed()
              } else if (border) inside()
            } else {
              const edges = context.outside ? edgesOutside(flight) : EDGES[area]
              stepFlight(flight, dt, solid, reduced, edges)
            }
            if (steered && area === 'void' && enters(flight)) journey.fall()
          }

          // Nobody at the controls: off the course, but what has begun to fade goes on.
          if (moving && !steered) {
            leaveCourse(way)
            stepSince(way, dt)
          }

          // The land range (FR-027): reported to the store only when it changes.
          // Read afresh: an arrival this frame has just changed `last` and `inRange`.
          const latest = journeyStore().getState()
          if (adrift && !inside && !printing && !latest.falling) {
            const { outside } = latest
            const places = outside === 'through' ? reachBeyond : inReach[area]
            // Planet 404 is never `last`: where the ship rests is said apart.
            const change = track(flight, places, keep.id ?? latest.last, keep.id !== null)
            if (change && 'entered' in change) latest.enterRange(change.entered)
            else if (change) latest.leaveRange()
            // The warp by hand, near the edge (V4); a place in range comes first.
            if (inFlight(latest.phase)) {
              const near = journeyStore().getState().inRange !== null
              latest.setOffer(near || outside ? null : offerAt(area, flight, latest.offer))
            }
          } else if (run && latest.inRange) {
            const near = byId.get(latest.inRange)
            if (near && !keepsRange(flight, near)) latest.leaveRange()
          }

          // The ship on the plane, banked into turns, its flame scaled with thrust.
          const ship = world.ship
          ship.object.position.set(flight.x, 0, flight.z)
          ship.object.rotation.y = flight.heading
          // Long and thin near the hole, as the letters; on the way out by autopilot it springs back.
          const pulled = latest.falling && !reduced ? stretch(Math.hypot(flight.x, flight.z)) : 0
          stretched +=
            (pulled - stretched) * (pulled > stretched ? 1 : 1 - Math.exp(-motion.trap.spring * dt))
          const thin = SHIP_SCALE * thinner(stretched)
          ship.object.scale.set(thin, thin, SHIP_SCALE * longer(stretched))
          ship.roll.rotation.z = reduced ? 0 : flight.bank
          // An autopilot flight burns at full flame, as in the flight study.
          const driven = run !== null || departure !== null
          const thrusting = driven || flight.input.thrust > 0
          const flame = !thrusting ? 0.45 : driven || flight.input.boost ? 1.6 : 1.1
          ship.flame.scale.set(1, 1, reduced ? flame : flame * (1 + Math.sin(time * 22) * 0.12))
          tip.set(0, 0, NOZZLE).applyQuaternion(ship.object.quaternion)
          tip.multiplyScalar(ship.object.scale.z).add(ship.object.position)
          world.exhaust.step(dt, thrusting && !reduced, tip)

          // The camera follows the view the visitor picked (D-073).
          // At a place the landing camera has it (D-087).
          if (landed) stepPlace(here, journey, dt, reduced)
          else if (departure) departurePose(departure, flight, ease, rig)
          else if (landing) {
            // Parked on the way in or out: back in free flight, beside the destination.
            endLanding()
            snapCamera(rig, journey.camera, flight)
          } else if (runtime.snaps !== snaps) {
            snaps = runtime.snaps
            snapCamera(rig, journey.camera, flight)
          } else stepCamera(rig, journey.camera, flight, dt, reduced)
          camera.position.set(rig.px, rig.py, rig.pz)
          camera.up.set(0, 1, 0)
          camera.lookAt(rig.lx, rig.ly, rig.lz)
          if (Math.abs(camera.fov - rig.fov) > 0.01 || camera.aspect !== width / height) {
            camera.fov = rig.fov
            camera.aspect = width / height
            camera.updateProjectionMatrix()
          }
          advance(now)
          if (latest.phase === 'trapped') {
            // S2 closes on the black hole, and opens on the ship.
            if (area === 'void') point.set(0, 0, 0)
            else point.copy(ship.object.position)
            point.project(camera)
            // Behind the camera there is no such point: then it closes on the middle.
            const ahead = point.z <= 1
            runtime.iris.x = ahead ? Math.min(1, Math.max(0, (point.x + 1) / 2)) : 0.5
            runtime.iris.y = ahead ? Math.min(1, Math.max(0, (1 - point.y) / 2)) : 0.5
          }
          showWay(reduced)
          // In free flight only: on the way somewhere, or at a place, there is nothing to choose.
          const free = adrift && inFlight(latest.phase)
          const pointed = stepPointing(free && latest.autopilot.target === null, reduced)
          world.point(pointed)
          const beat = ((time * 1000) / motion.ambient.pulse) % 1
          const pulse = journey.hasLanded ? null : reduced ? 0 : beat
          if (landed) {
            // The labels are hidden (globals.css); the card needs to know where its place is.
            point.set(here.x, here.y, here.z).project(camera)
            spot.x = box.left + ((point.x + 1) / 2) * width
            spot.y = box.top + ((1 - point.y) / 2) * height
            runtime.spot = spot
            // The visitor's rocket stretches beside the open card (feature 008, FR-013).
            if (here.id === '/dev/null') {
              hole.x = spot.x
              hole.y = spot.y
              hole.reach = motion.cursor.pull.reach * width
              pullPointer(hole)
            }
          } else
            tags?.place(
              camera,
              departure ? unnamed : beyondNow ? beyond : spotsIn[area],
              flight,
              width,
              height,
              point,
              pulse,
              pointed,
              latest.inRange,
            )
          if (area === 'void' && !words) {
            // No 2D canvas on this device: nothing to see, but the void still eats.
            for (const { id } of voidStore().getState().meals) eat(id)
          } else if (area === 'void' && words) {
            // The card covers the right side, or the bottom: also what starts while the ship is on
            // its way to land stays clear of it.
            const carded = landed || latest.autopilot.target === BESIDE.id
            inSight.dt = dt
            inSight.reduced = reduced
            inSight.right = carded && !view.phone ? width - CARD : width
            inSight.bottom = carded && view.phone ? height * (1 - motion.sheet.height) : height
            words.step(inSight)
          }
          if (!drawn) {
            drawn = true
            drawnRef.current()
          }
        },
      })

      return () => {
        unregister()
        canvas.style.opacity = ''
        runtime.pick = () => null
        showPointing(null)
        showLeaving(null)
        if (stretching) warpShared.stretch(0, 0, 0, 0)
        runtime.spot = null
        controls.current = null
        tags?.dispose()
        voidStore().getState().clear()
        words?.clear()
        scene.remove(world.root)
        world.dispose()
        gl.renderLists.dispose()
        camera.fov = before.fov
        camera.near = before.near
        camera.far = before.far
        camera.up.set(0, 1, 0)
        camera.position.set(0, 0, 0)
        camera.rotation.set(0, 0, 0)
        camera.updateProjectionMatrix()
      }
    }

    let cancelled = false
    let undo = () => abandon(steps)
    const mount = async () => {
      const world = await buildInSlices(steps, () => cancelled)
      if (!world) return
      if (cancelled) return world.dispose()
      undo = () => {
        scene.remove(world.root)
        world.dispose()
      }
      scene.add(world.root)
      // The GPU prepares its programs on its own time, not inside the first frame.
      await Promise.race([gl.compileAsync(scene, camera), wait(COMPILE_WAIT)])
      if (cancelled) return
      undo = start(world)
      // The tier may have dropped, and the canvas may have changed, since the build began.
      world.setTier(startTier.current)
      controls.current?.relayout()
    }
    mount().catch((error: unknown) => {
      if (!cancelled) setFailure({ error })
    })
    return () => {
      cancelled = true
      undo()
    }
  }, [get, stage, labels, ink])

  useEffect(() => controls.current?.relayout(), [size, dpr])

  useEffect(() => {
    if (tier === startTier.current) return
    startTier.current = tier
    controls.current?.setTier(tier)
  }, [tier])

  return null
}
