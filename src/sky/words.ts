// The sky in words (contracts/tonight.md; data-model.md › In words).
import type { NoLocation } from './exact.ts'
import type { Place } from './place.ts'
import type { Moment } from './moment.ts'
import type { Tonight } from './tonight.ts'

const SIDES = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
] as const

export const sideOf = (az: number): string =>
  SIDES[Math.round((((az % 360) + 360) % 360) / 45) % 8]!

export const heightOf = (alt: number): string =>
  alt < 20 ? 'low' : alt < 50 ? 'halfway up' : alt < 75 ? 'high' : 'almost overhead'

/** "high in the south-east" */
export const whereIs = ({ az, alt }: { az: number; alt: number }): string =>
  `${heightOf(alt)} in the ${sideOf(az)}`

/** "Tonight's sky from Madrid" */
export const titleOf = ({ name }: Pick<Place, 'name'>): string => `Tonight’s sky from ${name}`

/** Why "use my location" changed nothing. */
export const noLocation = (no: NoLocation, { name }: Place): string =>
  no === 'refused'
    ? `No location, so this stays the sky over ${name}`
    : no === 'blocked'
      ? 'Your browser blocks the location for this site'
      : 'Your location couldn’t be found'

/** What to add by day; nothing at night. */
export const byDay = ({ why }: Moment): string | null =>
  why === 'tonight' ? 'The sun is up; showing tonight at 22:00' : null

/** "waxing gibbous, 58 % lit" */
export const moonLight = ({ phase, lit }: Tonight['moon']): string => `${phase}, ${lit} % lit`
export const moonPlace = (moon: Tonight['moon']): string =>
  moon.up ? whereIs(moon) : 'below the horizon'

export const NO_PLANET = 'No planet is up'

/** The terminal's "Madrid, now". */
export const forWhom = ({ place, moment }: Tonight): string =>
  `${place.name}, ${moment.why === 'now' ? 'now' : 'tonight at 22:00'}`
