import { destinationList, type DestinationGroup } from '../../lib/destinations.ts'
import {
  BODY_NAMES,
  MISSION_BODIES,
  missions as missionsOf,
  type Mission,
} from '../../lib/missions.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { BODIES, type BodyId } from '../system/bodies.ts'
import { LAYOUT, type PaletteName } from '../system/layout.ts'
import { arrivalDistance } from './autopilot.ts'

// The System's destinations and scenery as plain data, built from the sorted content (data-model.md ›
// Destination, › Scenery; contracts/world.md). The scene makes its objects from this; places.ts says
// where everything is, and the other logic modules test against that.

export type DestinationKind =
  | 'sun'
  | 'earth'
  | 'station'
  | 'satellites'
  | 'mission'
  | 'asteroid'
  | 'probe'
  | 'comet'
  | 'black-hole'

/** How a landing frames the place (data-model.md › Framing; used from US2). */
export interface Framing {
  /** The radius the camera's distance counts from. */
  radius: number
  /** The closest the camera sits, in world units. */
  min: number
  side: 'sunlit' | 'beside' | 'approach'
}

export interface Destination {
  id: string
  kind: DestinationKind
  name: string
  group: DestinationGroup
  /** What it is, under its name on the label. */
  label: string
  /** The body it circles or sits on. */
  host: BodyId | null
  radius: number
  /** In range when the ship is this close to its surface. */
  reach: number
  /** Only /dev/null isn't, until feature 06 (FR-026). */
  landable: boolean
  framing: Framing
  colour: PaletteName
  /** Modules, satellites. */
  parts: number
}

export interface Scenery {
  id: BodyId | 'black-hole'
  name: string
  note: string
}

export type WorldLists = {
  projects: readonly { slug: string; title: string; scope: 'S' | 'M' | 'L' }[]
  experiments: readonly { slug: string; title: string }[]
  extras: readonly { slug: string; title: string }[]
  roles: readonly unknown[]
  stack: readonly { category: string }[]
}

const LABEL: Record<Exclude<DestinationKind, 'mission'>, string> = {
  sun: 'the sun',
  earth: 'Earth · home',
  station: 'space station · in Earth orbit',
  satellites: 'satellites around Earth',
  asteroid: 'asteroid · main belt',
  probe: 'probe · leaving the solar system',
  comet: 'comet · passing through',
  'black-hole': 'black hole · far beyond the system',
}

const A = motion.autopilot
const F = motion.framing

/** The reach on the open plane. */
const openReach = (radius: number) => radius * A.rangeScale + A.rangePad

/** How far out a mission counts, past its body's surface: the craft is part of the place. */
const missionRadius = (host: BodyId) => BODIES[host].size + (host === 'moon' ? 0.15 : 0.2)

export function buildWorld(lists: WorldLists): Destination[] {
  const missions = missionsOf(lists.projects)
  const categories = new Set(lists.stack.map((item) => item.category)).size
  let project = 0
  let rock = 0
  return destinationList(lists).flatMap((entry): Destination[] => {
    const make = (
      kind: Exclude<DestinationKind, 'mission'>,
      radius: number,
      more: Partial<Destination> = {},
    ): Destination => ({
      ...entry,
      kind,
      label: LABEL[kind],
      host: null,
      radius,
      reach: openReach(radius),
      landable: true,
      framing: { radius, min: F.min, side: 'approach' },
      colour: 'cream',
      parts: 0,
      ...more,
    })
    switch (entry.group) {
      case 'About':
        return [make('sun', LAYOUT.sun.radius, { colour: 'sun' })]
      case 'Contact':
        return [
          make('earth', BODIES.earth.size, {
            host: 'earth',
            reach: 1.7,
            framing: { radius: BODIES.earth.size, min: F.min, side: 'sunlit' },
          }),
        ]
      case 'Experience':
        return [
          make('station', LAYOUT.station.radius, {
            host: 'earth',
            reach: 0.9,
            parts: lists.roles.length,
          }),
        ]
      case 'Stack': {
        const { radius } = LAYOUT.satellites
        return [
          make('satellites', radius, {
            host: 'earth',
            // As far out as the autopilot stops, and a little more.
            reach: arrivalDistance(radius) - radius + 0.4,
            framing: { radius: 1.4, min: F.min, side: 'approach' },
            parts: categories,
          }),
        ]
      }
      case 'Projects': {
        const mission: Mission | undefined = missions[project++]
        // Rule V13 stops a ninth project at build time; here it only must not break the scene.
        if (!mission) return []
        const host = mission.body
        const radius = missionRadius(host)
        const isMoon = host === 'moon'
        const ringed = BODIES[host].rings.length > 0
        return [
          {
            ...make('sun', radius),
            kind: 'mission',
            label: mission.kicker,
            host,
            reach: isMoon ? 1.2 : openReach(radius),
            framing: isMoon
              ? { radius: 0.75, min: F.minMoon, side: 'beside' }
              : { radius: ringed ? BODIES[host].size * 1.7 : radius, min: F.min, side: 'approach' },
            colour: 'cream',
          },
        ]
      }
      case 'Experiments': {
        const { colours, radius } = LAYOUT.belt
        return [make('asteroid', radius, { colour: colours[rock++ % colours.length]! })]
      }
      case 'Now':
        return [
          make('comet', LAYOUT.comet.radius, {
            framing: { radius: 2.6, min: F.min, side: 'beside' },
            colour: 'teal',
          }),
        ]
      case 'Extras':
        return [make('probe', LAYOUT.probes.radius)]
      case '/dev/null':
        return [make('black-hole', LAYOUT.blackHole.radius, { landable: false, colour: 'void' })]
    }
  })
}

/** Bodies no mission goes to, in the missions' order and then Pluto, and the black hole (FR-009). */
export function buildScenery(lists: Pick<WorldLists, 'projects'>): Scenery[] {
  const taken = new Set<BodyId>(missionsOf(lists.projects).map((m) => m.body))
  const free = [...MISSION_BODIES, 'pluto' as const].filter((id) => !taken.has(id))
  return [
    ...free.map((id) => ({
      id,
      name: BODY_NAMES[id],
      note: `${BODY_NAMES[id]}: no mission yet.`,
    })),
    {
      id: 'black-hole',
      name: 'The black hole',
      note: 'The black hole is far beyond the solar system.',
    },
  ]
}
