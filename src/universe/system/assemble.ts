// Builds the real solar system (research R1, R3) and places it each frame from the two clocks:
// logic/places.ts says where everything is, so the scene, the labels, the range check and the
// autopilot agree. At most 80 objects and under 140k triangles in all (system-budget.test.ts).
import {
  AmbientLight,
  Color,
  Group,
  InstancedMesh,
  Line,
  Mesh,
  Object3D,
  PointLight,
  Points,
  type Vector3,
} from 'three'
import { motion } from '../../../tokens/generated/tokens.ts'
import { missions } from '../../lib/missions.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { createClearView, type ClearView } from '../logic/aside.ts'
import { HOLE } from '../logic/area.ts'
import { createClocks, type Clocks } from '../logic/clocks.ts'
import type { Body as Collider } from '../logic/flight.ts'
import { createPlaces, type Places } from '../logic/places.ts'
import { buildScenery, buildWorld, type Destination, type WorldLists } from '../logic/world.ts'
import { disposeMaterials } from '../materials/toon.ts'
import type { BlackHole } from '../observatory/black-hole.ts'
import { createBelts } from './belts.ts'
import { createBlackHole } from './black-hole.ts'
import { BODIES, type BodyId } from './bodies.ts'
import type { Body, FrameContext, LampFrom } from './body.ts'
import { createComet } from './comet.ts'
import { createCraft } from './craft.ts'
import { createEarth } from './earth.ts'
import { createExhaust, type Exhaust } from './exhaust.ts'
import { LAYOUT } from './layout.ts'
import { createMoon } from './moon.ts'
import { createOrbitLines } from './orbit-lines.ts'
import { createPathLine, type PathLine } from './path-line.ts'
import { createPlanet404, type Screen404 } from './planet-404.ts'
import { createPlanets } from './planets.ts'
import { createSatellites } from './satellites.ts'
import type { SystemSteps } from './slices.ts'
import { createShip, type Ship } from './ship.ts'
import { createStars, type StarsBody } from './stars.ts'
import { createStation } from './station.ts'
import { createSun } from './sun.ts'

/** Light colour, not a palette colour: the toon ramp and the materials give the colour. */
const WHITE = new Color(1, 1, 1)
/** How fast a place grows when pointed at (per second, exponential): about 0.2 s, as in the study. */
const GROW_EASE = 17

/** The lamp of Planet 404 isn't seen from here. */
const NOT_SEEN: LampFrom = { distance: 0, toPlanet: Infinity, border: false }

export interface SystemWorld {
  root: Group
  ship: Ship
  exhaust: Exhaust
  stars: StarsBody
  /** The black hole's model: the void's texts fall into its disk. */
  hole: BlackHole
  /** The autopilot's dotted path. */
  path: PathLine
  destinations: readonly Destination[]
  places: Places
  clocks: Clocks
  /** The sun, the planets and the Moon, which the ship can't fly through. */
  colliders: Collider[]
  /** Earth and the Moon, for the autopilot to stay clear of when it arrives near them. */
  nearEarth: readonly Collider[]
  /** Bodies that step out of view (FR-019): filled by the scene, shown from the next frame. */
  hidden: Set<BodyId>
  /** Landed on the comet: small things in front of it step aside (D-129). Filled by the scene. */
  clear: ClearView
  /** The place or body the visitor points at: it grows a little and its orbit lights (FR-012). */
  point: (id: string | null) => void
  /** Runs the clocks for one frame and moves everything to where it is then. */
  place: (
    frame: Pick<FrameContext, 'dt' | 'time' | 'reduced' | 'camera'> &
      Partial<Pick<FrameContext, 'area' | 'outside' | 'lampFrom'>>,
  ) => void
  setPixelRatio: (dpr: number) => void
  /** Where Planet 404's lamp is. */
  lamp404: Vector3
  /** CSS pixels per world unit at one unit away, and the screen: how big the lamp is. */
  setScreen: (dpr: number, pixelsPerUnit: number, screen: Screen404) => void
  setTier: (tier: RunningTier) => void
  dispose: () => void
}

/** The whole build at once. */
export function buildSystemWorld(lists: WorldLists, tier: RunningTier, date: number): SystemWorld {
  const steps = systemSteps(lists, tier, date)
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}

/** The build, a step at a time (slices.ts); abandoned halfway, it frees what it made. */
export function* systemSteps(
  lists: WorldLists,
  tier: RunningTier,
  /** The visit's date (ms), read once when the System mounts (D-085). */
  date: number,
): SystemSteps {
  const root = new Group()
  let built = false
  try {
    const world = yield* assemble(root, lists, tier, date)
    built = true
    return world
  } finally {
    if (!built) disposeSystem(root)
  }
}

function disposeSystem(root: Group) {
  root.traverse((object) => {
    if (object instanceof Mesh || object instanceof Points || object instanceof Line)
      (object as Mesh).geometry.dispose()
    // Instance buffers are freed only by the mesh's own dispose event.
    if (object instanceof InstancedMesh) object.dispose()
  })
  root.clear()
  disposeMaterials()
}

function* assemble(root: Group, lists: WorldLists, tier: RunningTier, date: number): SystemSteps {
  const destinations = buildWorld(lists)
  const clocks = createClocks(date)
  const places = createPlaces(destinations, buildScenery(lists), date)
  const bodies: Body[] = []
  // The sky moves as one: beside the black hole its place is the origin, and the ship stays near it
  // (D-119). The ship, its flame, its path and the stars aren't part of it.
  const sky = new Group()
  sky.name = 'sky'
  root.add(sky)
  const add = <T extends Body>(body: T): T => {
    sky.add(body.object)
    bodies.push(body)
    return body
  }
  /** Too small to see from beside the black hole: there they neither show nor move. */
  const small = new Set<Body>()
  /** Nor do these beside Planet 404, whose own parts take their room (feature 011, research R3). */
  const aroundEarth = new Set<Body>()
  const gone = (body: Body, away: boolean, outside: boolean) =>
    (away && small.has(body)) || (outside && aroundEarth.has(body))
  const addSmall = <T extends Body>(name: string, body: T): T => {
    body.object.name = name
    small.add(body)
    return add(body)
  }
  const partsOf = (kind: Destination['kind']) =>
    destinations.find((d) => d.kind === kind)?.parts ?? 0
  const idsOf = (kind: Destination['kind']) =>
    destinations.filter((d) => d.kind === kind).map((d) => d.id)

  // Lit by the sun (a point light at its centre) over a soft fill, as in the flight study.
  root.add(new AmbientLight(WHITE, 0.5))
  sky.add(new PointLight(WHITE, 2.6, 0, 0))
  const stars = createStars()
  root.add(stars.object)
  bodies.push(stars)
  add(createSun())
  yield
  add(createPlanets())
  yield
  const earth = add(createEarth(tier))
  yield
  add(createMoon())
  yield
  aroundEarth.add(addSmall('station', createStation(partsOf('station'))))
  yield
  const satellites = partsOf('satellites')
  if (satellites > 0) aroundEarth.add(addSmall('satellites', createSatellites(satellites)))
  addSmall('craft', createCraft(missions(lists.projects), idsOf('probe')))
  yield
  const belts = addSmall('belts', createBelts(idsOf('asteroid'), tier))
  addSmall('comet', createComet())
  yield
  const planet404 = addSmall('planet-404', createPlanet404())
  yield
  const hole = add(createBlackHole()).model
  const orbits = add(createOrbitLines())
  yield
  const ship = createShip()
  const exhaust = createExhaust()
  const path = createPathLine()
  root.add(ship.object, exhaust.object, path.object)

  // An empty anchor per destination, named for the browser tests (contracts/world.md).
  const anchors = destinations.map((d) => {
    const anchor = new Object3D()
    anchor.name = `at:${d.id}`
    sky.add(anchor)
    return anchor
  })

  const solid = (Object.keys(BODIES) as BodyId[]).map((id) => ({
    id,
    collider: { x: 0, z: 0, radius: BODIES[id].size },
  }))
  const colliders: Collider[] = [
    { x: 0, z: 0, radius: LAYOUT.sun.radius },
    ...solid.map((s) => s.collider),
    // Beyond the edge: nothing meets it from inside.
    { x: places.planet.x, z: places.planet.z, radius: places.planet.radius },
  ]
  const nearEarth = solid.filter((s) => s.id === 'earth' || s.id === 'moon').map((s) => s.collider)
  const hidden = new Set<BodyId>()
  const clear = createClearView()
  const swell = new Map<string, number>()
  const byId = new Map(destinations.map((d) => [d.id, d]))
  let pointed: string | null = null
  let wasAway = false
  let wasOutside = false
  /** What grows for it: the body a mission is on, or the place itself. */
  let growing: string | null = null
  const grow = (dt: number, reduced: boolean) => {
    if (growing && !swell.has(growing)) swell.set(growing, 1)
    for (const [key, size] of swell) {
      const want = key === growing && !reduced ? motion.pointing.grow : 1
      const next = reduced ? want : want + (size - want) * Math.exp(-GROW_EASE * dt)
      if (key !== growing && Math.abs(next - 1) < 0.001) swell.delete(key)
      else swell.set(key, next)
    }
  }
  // One frame context, filled in place each frame.
  let context: FrameContext | null = null

  return {
    root,
    ship,
    exhaust,
    stars,
    hole,
    path,
    destinations,
    places,
    clocks,
    colliders,
    nearEarth,
    hidden,
    clear,
    point: (id) => {
      if (id === pointed) return
      pointed = id
      const place = id ? byId.get(id) : undefined
      // Another planet, or the Moon: a body with no mission of its own.
      const body = id && !place && id in BODIES ? (id as BodyId) : null
      const onBody = place && (place.kind === 'mission' || place.kind === 'earth')
      growing = onBody ? place.host : id
      orbits.light(place ?? (body && { kind: 'mission', host: body }))
    },
    place: ({
      dt,
      time,
      reduced,
      camera,
      area = 'system',
      outside = false,
      lampFrom = NOT_SEEN,
    }) => {
      grow(dt, reduced)
      const away = area === 'void'
      if (away) sky.position.set(-HOLE.x, -HOLE.y, -HOLE.z)
      else sky.position.set(0, 0, 0)
      clocks.step(dt, reduced)
      const { planetDate, localDate } = clocks
      places.update(planetDate, localDate)
      for (const { id, collider } of solid) {
        collider.x = places.bodies[id].x
        collider.z = places.bodies[id].z
      }
      for (let i = 0; i < anchors.length; i++) {
        const at = places.placed[i]!
        anchors[i]!.position.set(at.x, at.y, at.z)
      }
      context ??= {
        dt,
        time,
        reduced,
        camera,
        area,
        outside,
        lampFrom,
        places,
        planetDate,
        localDate,
        hidden,
        clear,
        swell,
      }
      context.dt = dt
      context.time = time
      context.reduced = reduced
      context.camera = camera
      context.area = area
      context.outside = outside
      context.lampFrom = lampFrom
      context.planetDate = planetDate
      context.localDate = localDate
      for (const body of bodies) if (!gone(body, away, outside)) body.tick?.(context)
      if (away !== wasAway || outside !== wasOutside)
        for (const body of small) body.object.visible = !gone(body, away, outside)
      wasAway = away
      wasOutside = outside
    },
    setPixelRatio: (dpr) => {
      stars.setPixelRatio(dpr)
      earth.setPixelRatio(dpr)
    },
    lamp404: planet404.lamp,
    setScreen: planet404.setScale,
    setTier: (next) => {
      belts.setTier(next)
      earth.setTier(next)
    },
    dispose: () => disposeSystem(root),
  }
}
