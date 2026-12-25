// Where each place lives in the solar system: the hover label's second line, and the terminal's `ls`
// (feature 005, research R6). Free of three.js, so plain code can use it.
import type { DestinationEntry, DestinationGroup } from './destinations.ts'
import { missionFor, type MissionProject } from './missions.ts'

const WHERE: Record<Exclude<DestinationGroup, 'Projects'>, string> = {
  About: 'the sun',
  Contact: 'Earth · home',
  Experience: 'space station · in Earth orbit',
  Stack: 'satellites around Earth',
  Experiments: 'asteroid · main belt',
  Extras: 'probe · leaving the solar system',
  Now: 'comet · passing through',
  '/dev/null': 'black hole · far beyond the system',
}

/** A project is a mission, named by its body and craft; one past the last mission has no place. */
export function whereIs(
  place: Pick<DestinationEntry, 'id' | 'group'>,
  projects: readonly MissionProject[],
): string | undefined {
  if (place.group !== 'Projects') return WHERE[place.group]
  return missionFor(projects, place.id.slice('/projects/'.length))?.kicker
}
