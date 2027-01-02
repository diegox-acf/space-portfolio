import { destinationList, type DestinationGroup } from '../../lib/destinations.ts'
import {
  BODY_NAMES,
  MISSION_BODIES,
  missions as missionsOf,
  type Mission,
} from '../../lib/missions.ts'
import { PLANET_404, PLANET_NAME } from '../../lib/planet-404.ts'
import { whereIs } from '../../lib/where.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { BODIES, type BodyId } from '../system/bodies.ts'
import { LAYOUT } from '../system/layout.ts'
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
  | 'planet-404'

/** How a landing frames the place (data-model.md › Framing). */
export interface Framing {
  /** The radius the camera's distance counts from. */
  radius: number
  /** The closest the camera sits, in world units. */
  min: number
  /** Where from: Earth's sunlit side, beside the Moon, away from Earth, the side the camera came
   * from, or ahead of the comet (feature 007). */
  side: 'sunlit' | 'beside' | 'outward' | 'approach' | 'ahead'
  /** The black hole has a frame of its own (feature 006, void-dom.md). */
  hole?: true
}

/** A place the ship can land at: the destinations, and Planet 404. */
export interface LandingPlace {
  id: string
  kind: DestinationKind
  name: string
  /** What it is, under its name on the label. */
  label: string
  /** The body it circles or sits on. */
  host: BodyId | null
  radius: number
  /** In range when the ship is this close to its surface. */
  reach: number
  framing: Framing
  /** Modules, satellites. */
  parts: number
  /** Its place among its kind, where that isn't its place in the list. */
  slot?: number
}

/** A place on the lists. */
export interface Destination extends LandingPlace {
  group: DestinationGroup
}

export interface Scenery {
  id: BodyId
  name: string
  note: string
}

export type WorldLists = {
  projects: readonly { slug: string; title: string; scope: 'S' | 'M' | 'L' }[]
  experiments: readonly { slug: string; title: string }[]
  extras: readonly { slug: string; title: string; signal?: true | undefined }[]
  roles: readonly unknown[]
  stack: readonly { category: string }[]
}

const A = motion.autopilot
const F = motion.framing

/** The reach on the open plane. */
const openReach = (radius: number) => radius * A.rangeScale + A.rangePad

/** How far out a mission counts, past its body's surface: the craft is part of the place. */
const missionRadius = (host: BodyId) => BODIES[host].size + (host === 'moon' ? 0.15 : 0.2)

/** The probe that heard the signal has a place of its own; the others keep their order around it. */
function probeSlot(extras: WorldLists['extras'], i: number): number {
  const { signal } = LAYOUT.probes
  const heard = extras.findIndex((extra) => extra.signal)
  if (heard < 0) return i
  if (i === heard) return signal
  const others = i < heard ? i : i - 1
  return others < signal ? others : others + 1
}

/** Planet 404: a place of its own, and in no list (D-155). */
export function planet404(): LandingPlace {
  const { radius } = LAYOUT.planet404
  return {
    id: PLANET_404,
    kind: 'planet-404',
    name: PLANET_NAME,
    label: 'Planet Nine · off the map',
    host: null,
    radius,
    reach: openReach(radius),
    framing: { radius: radius + 0.1, min: F.min, side: 'approach' },
    parts: 0,
  }
}

export function buildWorld(lists: WorldLists): Destination[] {
  const missions = missionsOf(lists.projects)
  const categories = new Set(lists.stack.map((item) => item.category)).size
  let project = 0
  let extra = 0
  return destinationList(lists).flatMap((entry): Destination[] => {
    const make = (
      kind: Exclude<DestinationKind, 'mission'>,
      radius: number,
      more: Partial<Destination> = {},
    ): Destination => ({
      ...entry,
      kind,
      label: whereIs(entry, lists.projects) ?? '',
      host: null,
      radius,
      reach: openReach(radius),
      framing: { radius, min: F.min, side: 'approach' },
      parts: 0,
      ...more,
    })
    switch (entry.group) {
      case 'About':
        return [make('sun', LAYOUT.sun.radius)]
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
            framing: { radius: LAYOUT.station.radius, min: F.min, side: 'outward' },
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
            host,
            reach: isMoon ? 1.2 : openReach(radius),
            framing: isMoon
              ? { radius: 0.75, min: F.minMoon, side: 'beside' }
              : { radius: ringed ? BODIES[host].size * 1.7 : radius, min: F.min, side: 'approach' },
          },
        ]
      }
      case 'Experiments':
        return [make('asteroid', LAYOUT.belt.radius)]
      case 'Now':
        return [
          make('comet', LAYOUT.comet.radius, {
            framing: { radius: LAYOUT.comet.radius, min: F.min, side: 'ahead' },
          }),
        ]
      case 'Extras':
        return [make('probe', LAYOUT.probes.radius, { slot: probeSlot(lists.extras, extra++) })]
      case '/dev/null':
        return [
          make('black-hole', LAYOUT.blackHole.radius, {
            framing: { radius: LAYOUT.void.hole, min: F.min, side: 'approach', hole: true },
          }),
        ]
    }
  })
}

/** Bodies no mission goes to, in the missions' order and then Pluto, which says what it is (FR-009, D-162). */
export function buildScenery(lists: Pick<WorldLists, 'projects'>): Scenery[] {
  const taken = new Set<BodyId>(missionsOf(lists.projects).map((m) => m.body))
  const free = [...MISSION_BODIES, 'pluto' as const].filter((id) => !taken.has(id))
  return free.map((id) => ({
    id,
    name: id === 'pluto' ? 'Pluto · dwarf planet' : BODY_NAMES[id],
    note: `${id === 'pluto' ? 'Pluto, a dwarf planet' : BODY_NAMES[id]}: no mission yet.`,
  }))
}
