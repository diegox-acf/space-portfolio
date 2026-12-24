import { experiments, extras, projects } from '../../content/index.ts'

// Every destination on the map, in the autopilot's order (FR-021). Pure and free of three.js, so
// the hero (Continue flight) and the System scene share it (research R7, D-080). A destination's
// id is its plain page's path.

export type DestinationGroup =
  | 'About'
  | 'Now'
  | 'Projects'
  | 'Experiments'
  | 'Experience'
  | 'Stack'
  | 'Extras'
  | '/dev/null'
  | 'Contact'

export type DestinationEntry = { id: string; name: string; group: DestinationGroup }

type Item = { slug: string; title: string }
export type DestinationLists = {
  projects: readonly Item[]
  experiments: readonly Item[]
  extras: readonly Item[]
}

const fixed = (id: string, name: string, group: DestinationGroup): DestinationEntry => ({
  id,
  name,
  group,
})
const items = (list: readonly Item[], base: string, group: DestinationGroup) =>
  list.map((item) => ({ id: `/${base}/${item.slug}`, name: item.title, group }))

export function destinationList(lists: DestinationLists): DestinationEntry[] {
  return [
    fixed('/about', 'About', 'About'),
    fixed('/now', 'Now', 'Now'),
    ...items(lists.projects, 'projects', 'Projects'),
    ...items(lists.experiments, 'experiments', 'Experiments'),
    fixed('/experience', 'Experience', 'Experience'),
    fixed('/stack', 'Stack', 'Stack'),
    ...items(lists.extras, 'extras', 'Extras'),
    fixed('/dev/null', '/dev/null', '/dev/null'),
    fixed('/contact', 'Contact', 'Contact'),
  ]
}

export function destinationPaths(lists: DestinationLists): string[] {
  return destinationList(lists).map((d) => d.id)
}

/**
 * The destinations the ship can land at: all but /dev/null, which is too far to fly to until
 * feature 06 (FR-026, D-090). Continue flight and shared links use this list.
 */
export function landablePaths(lists: DestinationLists): string[] {
  return destinationPaths(lists).filter((path) => path !== '/dev/null')
}

export function isDestination(path: string, paths: readonly string[]): boolean {
  return paths.includes(path)
}

/** The site's destinations, from the content. */
export const destinations = destinationList({ projects, experiments, extras })
