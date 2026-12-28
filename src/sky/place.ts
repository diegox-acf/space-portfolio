// Where the visitor's sky is worked out for (data-model.md › Place). It stays in this file's variables
// for the visit: never in storage, an address, a log or a request (FR-025).
import { cityOf, NO_CITY } from './city.ts'
import { ZONES } from './data/zones.ts'
import type { Spot } from './horizon.ts'

export interface Place extends Spot {
  /** Decides the words. */
  from: 'zone' | 'exact' | 'unknown'
  name: string
}

export const GREENWICH: Place = { lat: 51.5, lon: 0, from: 'unknown', name: NO_CITY }

/** The city of a time zone, by the generated table. */
export function placeOfZone(zone: string | undefined): Place {
  const line = zone && `\n${ZONES}\n`.split(`\n${zone} `)[1]?.split('\n')[0]
  if (!line) return GREENWICH
  const [lat, lon] = line.split(' ').map(Number) as [number, number]
  return { lat, lon, from: 'zone', name: cityOf(zone) }
}
