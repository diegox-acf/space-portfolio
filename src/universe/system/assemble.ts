// Builds the whole System from the destinations (research R7, R8) and places it each frame: orbits
// from logic/orbits.ts, so the scene, the labels, the range check and the autopilot agree on
// where everything is. At most 70 objects in all (system-budget.test.ts).
import {
  AmbientLight,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  PointLight,
  Points,
  type Object3D,
} from 'three'
import type { RunningTier } from '../../state/universe-types.ts'
import { disposeMaterials } from '../materials/toon.ts'
import type { Body as Collider } from '../logic/flight.ts'
import { angleAt, angularSpeed, placeAt } from '../logic/orbits.ts'
import type { Destination } from '../logic/world.ts'
import { createBelt } from './belt.ts'
import { createBlackHole } from './black-hole.ts'
import type { Body, FrameContext } from './body.ts'
import { createPathLine, type PathLine } from './path-line.ts'
import { createExhaust, type Exhaust } from './exhaust.ts'
import { LAYOUT } from './layout.ts'
import { createNebula } from './nebula.ts'
import { createOrbitLines } from './orbit-lines.ts'
import { createPlanet } from './planets.ts'
import { createProbe } from './probes.ts'
import { createRing } from './ring.ts'
import { createShip, type Ship } from './ship.ts'
import { createStars, type StarsBody } from './stars.ts'
import { createStation } from './station.ts'
import { createSun } from './sun.ts'

/** Light colour, not a palette colour: the toon ramp and the materials give the colour. */
const WHITE = new Color(1, 1, 1)

/** A destination and where it is now, on the plane. */
export interface Placed {
  id: string
  x: number
  z: number
  size: number
}

export interface SystemWorld {
  root: Group
  ship: Ship
  exhaust: Exhaust
  stars: StarsBody
  /** The autopilot's dotted path. */
  path: PathLine
  /** In the destination list's order, updated by `place()`. */
  placed: Placed[]
  /** The sun and the planets, which the ship can't fly through. */
  colliders: Collider[]
  /** Moves everything to orbit time `t` (seconds, already slowed under reduced motion) and runs
   *  the ambient motion. */
  place: (t: number, frame: FrameContext, ship: { x: number; z: number }) => void
  setTier: (tier: RunningTier) => void
  dispose: () => void
}

export function buildSystemWorld(
  destinations: readonly Destination[],
  tier: RunningTier,
): SystemWorld {
  const root = new Group()
  const bodies: Body[] = []
  const add = <T extends Body>(body: T): T => {
    root.add(body.object)
    bodies.push(body)
    return body
  }

  // Lit by the sun (a point light at its centre) over a soft fill, as in the flight study.
  root.add(new AmbientLight(WHITE, 0.5), new PointLight(WHITE, 2.6, 0, 0))
  const stars = add(createStars())
  add(createSun())
  add(createRing())
  const station = add(createStation(destinations.find((d) => d.kind === 'station')?.parts ?? 1))
  const planets = new Map<string, Object3D>()
  destinations
    .filter((d) => d.kind === 'planet')
    .forEach((d, slot) => planets.set(d.id, add(createPlanet(d, slot)).object))
  const belt = add(
    createBelt(
      destinations.filter((d) => d.kind === 'asteroid'),
      tier,
    ),
  )
  const fixed = new Map<string, Object3D>()
  for (const d of destinations) {
    let body: Body | null = null
    if (d.kind === 'nebula') body = createNebula()
    else if (d.kind === 'blackHole') body = createBlackHole()
    else if (d.kind === 'probe') body = createProbe(fixed.size)
    if (!body) continue
    add(body)
    const p = placeAt(d, 0, false, { x: 0, z: 0 })
    body.object.position.set(p.x, d.kind === 'nebula' ? -1 : 0, p.z)
    fixed.set(d.id, body.object)
  }
  add(
    createOrbitLines([
      LAYOUT.ring.orbit,
      LAYOUT.station.orbit,
      ...destinations.filter((d) => d.kind === 'planet').map((d) => d.orbit),
    ]),
  )
  const ship = createShip()
  const exhaust = createExhaust()
  const path = createPathLine()
  root.add(ship.object, exhaust.object, path.object)

  const placed: Placed[] = destinations.map((d) => ({ id: d.id, x: 0, z: 0, size: d.size }))
  const colliders: Collider[] = destinations
    .filter((d) => d.kind === 'sun' || d.kind === 'planet')
    .map((d) => ({ x: 0, z: 0, radius: d.size }))
  const colliderOf = new Map(
    destinations
      .filter((d) => d.kind === 'sun' || d.kind === 'planet')
      .map((d, i) => [d.id, colliders[i]!]),
  )
  const stationDestination = destinations.find((d) => d.kind === 'station')
  const beltSpeed = angularSpeed(LAYOUT.belt.orbit, LAYOUT.belt.period)

  return {
    root,
    ship,
    exhaust,
    stars,
    path,
    placed,
    colliders,
    place: (t, frame, from) => {
      for (let i = 0; i < destinations.length; i++) {
        const d = destinations[i]!
        const at = placed[i]!
        if (d.kind === 'ring') {
          // The point of the ring nearest the ship.
          const a = Math.atan2(from.z, from.x)
          at.x = Math.cos(a) * d.orbit
          at.z = Math.sin(a) * d.orbit
        } else {
          placeAt(d, t, false, at)
        }
        planets.get(d.id)?.position.set(at.x, 0, at.z)
        const collider = colliderOf.get(d.id)
        if (collider) {
          collider.x = at.x
          collider.z = at.z
        }
      }
      if (stationDestination) station.place(angleAt(stationDestination, t, false))
      belt.turn(beltSpeed * t)
      for (const body of bodies) body.tick?.(frame)
    },
    setTier: (next) => belt.setTier(next),
    dispose: () => {
      root.traverse((object) => {
        if (object instanceof Mesh || object instanceof Points) object.geometry.dispose()
        // Instance buffers are freed only by the mesh's own dispose event.
        if (object instanceof InstancedMesh) object.dispose()
      })
      root.clear()
      disposeMaterials()
    },
  }
}
