// The site as folders (data-model.md › File system), built from the content's own lists, so an item
// added there appears by itself.
import { destinationList, type DestinationLists } from '../lib/destinations.ts'
import type { MissionProject } from '../lib/missions.ts'
import { LOST_FOUND } from '../lib/lost-found.ts'
import { PLANET_404, PLANET_NAME } from '../lib/planet-404.ts'
import { whereIs } from '../lib/where.ts'
import { SKY } from '../state/start-decision.ts'

export interface Place {
  /** Its address. */
  path: string
  /** The last part of its address. */
  name: string
  title: string
  /** Where it lives, as its hover label says. */
  where: string
}

export interface Folder {
  path: string
  name: string
  items: Item[]
}

export type Item = Folder | Place
export const isFolder = (item: Item): item is Folder => 'items' in item

export interface Tree {
  folders: ReadonlyMap<string, Folder>
  places: ReadonlyMap<string, Place>
}

export type TreeLists = DestinationLists & {
  projects: readonly (MissionProject & { title: string })[]
  roles: readonly unknown[]
  stack: readonly unknown[]
  nowItems: readonly unknown[]
}

export const TOP = '/'

/** In the top folder, but in no list of it: only `ls -a` and its own name show it (feature 011). */
export const HIDDEN_PLACE: Place = {
  path: PLANET_404,
  name: PLANET_404,
  title: LOST_FOUND.title,
  where: PLANET_NAME,
}

/** The top folder, in the feature doc's order. */
const ORDER = [
  '/about',
  '/stack',
  '/experience',
  '/contact',
  '/projects',
  '/experiments',
  '/extras',
  '/now',
  SKY,
  '/dev',
]

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/')) || TOP

export function buildTree(lists: TreeLists): Tree {
  const empty = new Set([
    ...(lists.stack.length ? [] : ['/stack']),
    ...(lists.roles.length ? [] : ['/experience']),
    ...(lists.nowItems.length ? [] : ['/now']),
  ])
  const top: Folder = { path: TOP, name: '', items: [] }
  const folders = new Map<string, Folder>([[TOP, top]])
  const places = new Map<string, Place>()
  for (const entry of destinationList(lists)) {
    if (empty.has(entry.id)) continue
    const place: Place = {
      path: entry.id,
      name: nameOf(entry.id),
      title: entry.name,
      where: whereIs(entry, lists.projects) ?? '',
    }
    places.set(place.path, place)
    const parent = parentOf(place.path)
    let folder = folders.get(parent)
    if (!folder) {
      folder = { path: parent, name: nameOf(parent), items: [] }
      folders.set(parent, folder)
      top.items.push(folder)
    }
    folder.items.push(place)
  }
  // Nobody lands there, but it is read and opened like a place (feature 009).
  const sky = { path: SKY, name: nameOf(SKY), title: 'Tonight’s sky', where: 'the observatory' }
  places.set(SKY, sky)
  top.items.push(sky)
  top.items.sort((a, b) => ORDER.indexOf(a.path) - ORDER.indexOf(b.path))
  return { folders, places }
}

export type Resolved =
  | { kind: 'folder'; item: Folder }
  | { kind: 'place'; item: Place }
  | { kind: 'ambiguous'; choices: Item[] }
  | { kind: 'unknown' }

const found = (item: Item): Resolved =>
  isFolder(item) ? { kind: 'folder', item } : { kind: 'place', item }

/** What a typed name means in the folder `cwd`. */
export function resolve(tree: Tree, typed: string, cwd: string): Resolved {
  const name = typed.trim().toLowerCase()
  const fromTop = !name || /^[/~]/.test(name)
  const parts = fromTop ? [] : cwd.split('/').filter(Boolean)
  for (const part of name.replace(/^~/, '').split('/')) {
    if (part === '..') parts.pop()
    else if (part && part !== '.') parts.push(part)
  }
  const path = `/${parts.join('/')}`
  const here = tree.folders.get(path) ?? tree.places.get(path)
  if (here) return found(here)
  if (name === PLANET_404 || path === `/${PLANET_404}`) return found(HIDDEN_PLACE)
  if (name.includes('/')) return { kind: 'unknown' }
  const choices = [...tree.folders.values()].flatMap((folder) =>
    folder.items.filter((item) => item.name === name),
  )
  if (choices.length > 1) return { kind: 'ambiguous', choices }
  return choices[0] ? found(choices[0]) : { kind: 'unknown' }
}
