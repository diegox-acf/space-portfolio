// Which mission each project is (data-model.md › Mission, D-086): the plain project page and the
// System's card share the wording, so this has no 3D code.

/** Bodies in the order missions take them: nearest home first. */
export const MISSION_BODIES = [
  'moon',
  'venus',
  'mars',
  'mercury',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
] as const

export type MissionBody = (typeof MISSION_BODIES)[number]
export type Craft = 'flyby' | 'orbiter' | 'lander' | 'orbiter-probe'

export interface Mission {
  /** The project's slug. */
  project: string
  body: MissionBody
  craft: Craft
  newest: boolean
  /** "Venus · orbiter mission", with "· newest" on the first. */
  kicker: string
}

export type MissionProject = { slug: string; scope: 'S' | 'M' | 'L' }

const GIANTS: ReadonlySet<MissionBody> = new Set(['jupiter', 'saturn', 'uranus', 'neptune'])

export const BODY_NAMES: Record<MissionBody | 'earth' | 'pluto', string> = {
  moon: 'The Moon',
  mercury: 'Mercury',
  venus: 'Venus',
  earth: 'Earth',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  pluto: 'Pluto',
}

const CRAFT_NAMES: Record<Craft, string> = {
  flyby: 'flyby',
  orbiter: 'orbiter',
  lander: 'lander',
  'orbiter-probe': 'orbiter + entry probe',
}

function craftFor(scope: MissionProject['scope'], body: MissionBody): Craft {
  if (scope === 'S') return 'flyby'
  if (scope === 'M') return 'orbiter'
  // There is no ground to land on past the belt.
  return GIANTS.has(body) ? 'orbiter-probe' : 'lander'
}

/** The missions of a list already in the site's order (newest first). Rule V13 keeps it to eight. */
export function missions(projects: readonly MissionProject[]): Mission[] {
  return projects.slice(0, MISSION_BODIES.length).map((project, i) => {
    const body = MISSION_BODIES[i]!
    const craft = craftFor(project.scope, body)
    const newest = i === 0
    return {
      project: project.slug,
      body,
      craft,
      newest,
      kicker: `${BODY_NAMES[body]} · ${CRAFT_NAMES[craft]} mission${newest ? ' · newest' : ''}`,
    }
  })
}

export function missionFor(projects: readonly MissionProject[], slug: string): Mission | undefined {
  return missions(projects).find((m) => m.project === slug)
}
