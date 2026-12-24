import { motion } from '../../../tokens/generated/tokens.ts'
import { destinationList, type DestinationGroup } from '../../lib/destinations.ts'
import { LAYOUT, type PaletteName } from '../system/layout.ts'

// The System's destinations as plain data, built from the sorted content (data-model.md ›
// Destination). The scene makes its objects from this; the logic modules place and test against it.

export type DestinationKind =
  'sun' | 'ring' | 'station' | 'beacon' | 'planet' | 'asteroid' | 'nebula' | 'probe' | 'blackHole'

export interface Destination {
  id: string
  kind: DestinationKind
  name: string
  group: DestinationGroup
  label: string
  orbit: number
  size: number
  angle0: number
  colour: PaletteName
  moons: number
  parts: number
  /** Whether it moves along its orbit (D-078). */
  orbits: boolean
  /** Seconds per orbit, when not the default for its radius. */
  period?: number
}

type Lists = {
  projects: readonly {
    slug: string
    title: string
    scope: 'S' | 'M' | 'L'
    instruments: readonly unknown[]
    palette?: string
  }[]
  experiments: readonly { slug: string; title: string }[]
  extras: readonly { slug: string; title: string }[]
  roles: readonly unknown[]
}

const LABEL: Record<DestinationKind, string> = {
  sun: 'sun',
  ring: 'ring',
  station: 'station',
  beacon: 'relay beacon',
  planet: 'planet',
  asteroid: 'asteroid',
  nebula: 'nebula',
  probe: 'probe',
  blackHole: 'black hole',
}

/** The station's period at its own radius, from the study's 140 s at radius 12. */
const stationPeriod =
  LAYOUT.station.period12 * Math.pow(LAYOUT.station.orbit / motion.orbits.innerRadius, 1.5)

export function buildWorld(lists: Lists): Destination[] {
  const base = (
    kind: DestinationKind,
    entry: { id: string; name: string; group: DestinationGroup },
    place: Pick<Destination, 'orbit' | 'size' | 'angle0' | 'colour' | 'orbits'> &
      Partial<Destination>,
  ): Destination => ({
    ...entry,
    kind,
    label: LABEL[kind],
    moons: 0,
    parts: 0,
    ...place,
  })

  let planet = 0
  let rock = 0
  let probe = 0
  return destinationList(lists).map((entry) => {
    switch (entry.group) {
      case 'About':
        return base('sun', entry, {
          orbit: 0,
          size: LAYOUT.sun.radius,
          angle0: 0,
          colour: 'sun',
          orbits: false,
        })
      case 'Stack':
        return base('ring', entry, {
          orbit: LAYOUT.ring.orbit,
          size: LAYOUT.ring.size,
          angle0: 0,
          colour: 'cream',
          orbits: false,
          parts: LAYOUT.ring.satellites,
        })
      case 'Experience':
        return base('station', entry, {
          orbit: LAYOUT.station.orbit,
          size: LAYOUT.station.size,
          angle0: LAYOUT.station.angle0,
          colour: 'cream',
          orbits: true,
          period: stationPeriod,
          parts: lists.roles.length,
        })
      case 'Contact': {
        // On the station's holder, to its side: same period, a slightly wider orbit, a little ahead.
        const { orbit, angle0 } = LAYOUT.station
        return base('beacon', entry, {
          orbit: Math.hypot(orbit, LAYOUT.beacon.offset),
          size: LAYOUT.beacon.size,
          angle0: angle0 + Math.atan2(LAYOUT.beacon.offset, orbit),
          colour: 'red',
          orbits: true,
          period: stationPeriod,
        })
      }
      case 'Projects': {
        const slot = planet++
        const project = lists.projects[slot]!
        return base('planet', entry, {
          orbit: LAYOUT.planets.orbits[slot] ?? LAYOUT.planets.orbits.at(-1)!,
          size: LAYOUT.planets.size[project.scope],
          angle0: LAYOUT.planets.angle0(slot),
          colour: (project.palette as PaletteName | undefined) ?? LAYOUT.planets.colours[slot]!,
          orbits: true,
          moons: project.instruments.length,
          label: slot === 0 ? 'planet · newest' : 'planet',
        })
      }
      case 'Experiments': {
        const k = rock++
        return base('asteroid', entry, {
          orbit: LAYOUT.belt.orbit,
          size: LAYOUT.belt.size,
          angle0: LAYOUT.belt.angles[k % LAYOUT.belt.angles.length]!,
          colour: LAYOUT.belt.colours[k % LAYOUT.belt.colours.length]!,
          orbits: true,
          period: LAYOUT.belt.period,
        })
      }
      case 'Now':
        return base('nebula', entry, {
          orbit: LAYOUT.nebula.orbit,
          size: LAYOUT.nebula.size,
          angle0: LAYOUT.nebula.angle0,
          colour: 'teal',
          orbits: false,
        })
      case 'Extras': {
        const k = probe++
        return base('probe', entry, {
          orbit: LAYOUT.probes.orbit + (k % 2) * LAYOUT.probes.step,
          size: LAYOUT.probes.size,
          angle0: LAYOUT.probes.angles[k % LAYOUT.probes.angles.length]!,
          colour: 'cream',
          orbits: false,
          parts: lists.extras.length,
        })
      }
      case '/dev/null':
        return base('blackHole', entry, {
          orbit: LAYOUT.blackHole.orbit,
          size: LAYOUT.blackHole.size,
          angle0: LAYOUT.blackHole.angle0,
          colour: 'void',
          orbits: false,
        })
    }
  })
}
