// The planets (projects): banded or cratered spheres from the flight study's six looks, by orbit
// slot, in the project's colour. Moons merge into their planet's mesh (research R8), so a planet
// is one mesh and one hull (plus a ring for the ringed look).
import {
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import { flat, toon, track } from '../materials/toon.ts'
import type { Destination } from '../logic/world.ts'
import { banded, cratered, solid, toonColours, withHull, type Band, type Colour } from './build.ts'
import type { Body } from './body.ts'
import { visit } from './runtime.ts'

type Look =
  { bands: readonly Band[]; ring?: boolean } | { craters: readonly [dark: Colour, count: number] }

/** The study's six looks, by slot (newest first). The base colour is the project's. */
const LOOKS: readonly Look[] = [
  {
    bands: [
      [6, 8, 'cream'],
      [11, 14, 'tealInk'],
      [19, 20, 'cream'],
      [22, 24, 'tealInk'],
    ],
  },
  { craters: ['orangeInk', 7] },
  {
    bands: [
      [5, 7, 'orange'],
      [12, 15, 'orangeInk'],
      [20, 22, 'orange'],
    ],
  },
  {
    bands: [
      [9, 11, 'sun'],
      [16, 18, 'sun'],
    ],
    ring: true,
  },
  {
    bands: [
      [4, 6, 'teal'],
      [10, 12, 'teal'],
      [17, 18, 'cream'],
      [21, 24, 'teal'],
    ],
  },
  { craters: ['red', 6] },
]
const MOONS: readonly Colour[] = ['cream', 'sun']

export interface PlanetBody extends Body {
  /** The spinning body, kept for the ship's collision radius. */
  radius: number
}

export function createPlanet(destination: Destination, slot: number): PlanetBody {
  const r = destination.size
  const look = LOOKS[slot % LOOKS.length]!
  const base = destination.colour as Colour
  const sphere =
    'craters' in look
      ? cratered(r, base, look.craters[0], look.craters[1], 11 + slot * 7)
      : banded(r, base, look.bands)
  // Moons, merged into the body: they turn with it (research R8).
  const parts = [sphere]
  for (let k = 0; k < destination.moons; k++) {
    const moon = new IcosahedronGeometry(0.24 + k * 0.06, 2)
    const a = 0.6 + k * 2.2
    moon.translate(Math.cos(a) * (r + 1 + k * 0.7), 0.3 - k * 0.4, Math.sin(a) * (r + 1 + k * 0.7))
    parts.push(solid(moon, MOONS[k % MOONS.length]!))
  }
  const geometry = parts.length > 1 ? track(mergeGeometries(parts)) : sphere
  if (parts.length > 1) for (const p of parts) p.dispose()
  const body = withHull(new Mesh(geometry, toonColours()), 0.06)
  const group = new Group()
  group.add(body)
  if ('bands' in look && look.ring) {
    const tilt = new Group()
    tilt.rotation.set(-Math.PI / 2 + 0.42, 0, 0.25)
    tilt.add(
      new Mesh(track(new RingGeometry(r * 1.4, r * 1.75, 96)), toon(palette.orange, DoubleSide)),
    )
    const a = new RingGeometry(r * 1.37, r * 1.42, 96)
    const b = new RingGeometry(r * 1.73, r * 1.78, 96)
    tilt.add(new Mesh(track(mergeGeometries([a, b])), flat(palette.ink, DoubleSide)))
    a.dispose()
    b.dispose()
    group.add(tilt)
  }
  // The newest project pulses until the visitor's first Land in this visit (feature 03 doc).
  let pulse: Mesh<RingGeometry, MeshBasicMaterial> | null = null
  if (slot === 0) {
    pulse = new Mesh(
      track(new RingGeometry(r * 1.2, r * 1.32, 64)),
      track(new MeshBasicMaterial({ color: palette.sun, transparent: true, side: DoubleSide })),
    )
    pulse.rotation.x = -Math.PI / 2
    group.add(pulse)
  }
  group.name = destination.id
  return {
    object: group,
    radius: r,
    tick: ({ dt, time, reduced }) => {
      if (!reduced) body.rotation.y += dt * motion.ambient.planetSpin
      if (!pulse) return
      pulse.visible = !reduced && !visit.landed
      if (!pulse.visible) return
      const phase = ((time * 1000) / motion.ambient.pulse) % 1
      pulse.scale.setScalar(1 + phase * 0.7)
      pulse.material.opacity = 0.9 * (1 - phase)
    },
  }
}
