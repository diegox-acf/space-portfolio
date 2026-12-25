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
} from 'three'
import { motion } from '../../../tokens/generated/tokens.ts'
import { missions } from '../../lib/missions.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { createClocks, type Clocks } from '../logic/clocks.ts'
import type { Body as Collider } from '../logic/flight.ts'
import { createPlaces, type Places } from '../logic/places.ts'
import { buildScenery, buildWorld, type Destination, type WorldLists } from '../logic/world.ts'
import { disposeMaterials } from '../materials/toon.ts'
import { createBelts } from './belts.ts'
import { createBlackHole } from './black-hole.ts'
import { BODIES, type BodyId } from './bodies.ts'
import type { Body, FrameContext } from './body.ts'
import { createComet } from './comet.ts'
import { createCraft } from './craft.ts'
import { createEarth } from './earth.ts'
import { createExhaust, type Exhaust } from './exhaust.ts'
import { LAYOUT } from './layout.ts'
import { createMoon } from './moon.ts'
import { createOrbitLines } from './orbit-lines.ts'
import { createPathLine, type PathLine } from './path-line.ts'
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

export interface SystemWorld {
  root: Group
  ship: Ship
  exhaust: Exhaust
  stars: StarsBody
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
  /** The place or body the visitor points at: it grows a little and its orbit lights (FR-012). */
  point: (id: string | null) => void
  /** Runs the clocks for one frame and moves everything to where it is then. */
  place: (frame: Pick<FrameContext, 'dt' | 'time' | 'reduced' | 'camera'>) => void
  setPixelRatio: (dpr: number) => void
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
  const add = <T extends Body>(body: T): T => {
    root.add(body.object)
    bodies.push(body)
    return body
  }
  const partsOf = (kind: Destination['kind']) =>
    destinations.find((d) => d.kind === kind)?.parts ?? 0
  const idsOf = (kind: Destination['kind']) =>
    destinations.filter((d) => d.kind === kind).map((d) => d.id)

  // Lit by the sun (a point light at its centre) over a soft fill, as in the flight study.
  root.add(new AmbientLight(WHITE, 0.5), new PointLight(WHITE, 2.6, 0, 0))
  const stars = add(createStars())
  add(createSun())
  yield
  add(createPlanets())
  yield
  const earth = add(createEarth(tier))
  yield
  add(createMoon())
  yield
  add(createStation(partsOf('station')))
  yield
  const satellites = partsOf('satellites')
  if (satellites > 0) add(createSatellites(satellites))
  add(createCraft(missions(lists.projects), idsOf('probe')))
  yield
  const belts = add(createBelts(idsOf('asteroid'), tier))
  add(createComet(date))
  add(createBlackHole())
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
    root.add(anchor)
    return anchor
  })

  const solid = (Object.keys(BODIES) as BodyId[]).map((id) => ({
    id,
    collider: { x: 0, z: 0, radius: BODIES[id].size },
  }))
  const colliders: Collider[] = [
    { x: 0, z: 0, radius: LAYOUT.sun.radius },
    ...solid.map((s) => s.collider),
  ]
  const nearEarth = solid.filter((s) => s.id === 'earth' || s.id === 'moon').map((s) => s.collider)
  const hidden = new Set<BodyId>()
  const swell = new Map<string, number>()
  const byId = new Map(destinations.map((d) => [d.id, d]))
  let pointed: string | null = null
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
    path,
    destinations,
    places,
    clocks,
    colliders,
    nearEarth,
    hidden,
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
    place: ({ dt, time, reduced, camera }) => {
      grow(dt, reduced)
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
      context ??= { dt, time, reduced, camera, places, planetDate, localDate, hidden, swell }
      context.dt = dt
      context.time = time
      context.reduced = reduced
      context.camera = camera
      context.planetDate = planetDate
      context.localDate = localDate
      for (const body of bodies) body.tick?.(context)
    },
    setPixelRatio: (dpr) => {
      stars.setPixelRatio(dpr)
      earth.setPixelRatio(dpr)
    },
    setTier: (next) => {
      belts.setTier(next)
      earth.setTier(next)
    },
    dispose: () => disposeSystem(root),
  }
}
