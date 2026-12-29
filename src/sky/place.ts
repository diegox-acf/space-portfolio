// Where the visitor's sky is worked out for (data-model.md › Place). Never in storage, an address, a log
// or a request (FR-025).
import { cityOf, deviceZone, NO_CITY } from './city.ts'
import { ZONES } from './data/zones.ts'
import { exactStore, YOUR_LOCATION } from './exact.ts'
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

/** The location they gave in this visit, or else the city of their time zone. */
export function placeNow(): Place {
  const { spot } = exactStore.getState()
  return spot ? { ...spot, from: 'exact', name: YOUR_LOCATION } : placeOfZone(deviceZone())
}
