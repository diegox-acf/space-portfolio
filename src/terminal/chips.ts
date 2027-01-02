// The commands to tap on a phone (contracts/shell.md › Chips).
import { LOST_FOUND } from '../lib/lost-found.ts'
import { isFolder, resolve, TOP, type Item, type Tree } from './tree.ts'

export interface Chip {
  label: string
  /** The command it runs, as if typed in the same folder. */
  run: string
}

/** In view without sliding, as in the picked study; the rest is in the order of `ls`. */
const FIRST = '/projects'

const same = (command: string): Chip => ({ label: command, run: command })

const itemChip = (item: Item): Chip =>
  isFolder(item)
    ? { label: `${item.name}/`, run: `cd ${item.name}` }
    : { label: item.name, run: `cat ${item.name}` }

/**
 * `lastRead`: the place the last command read, which `open` then offers first.
 * `found`: Planet 404 has been found, so the secret command is no secret any more (feature 011).
 */
export function chips(tree: Tree, cwd: string, lastRead: string | null, found = false): Chip[] {
  const items = [...(tree.folders.get(cwd)?.items ?? [])]
    .sort((a, b) => Number(b.path === FIRST) - Number(a.path === FIRST))
    .map(itemChip)
  const here =
    cwd === TOP
      ? [
          ...['help', 'ls', 'whoami', ...(found ? [LOST_FOUND.command] : [])].map(same),
          ...items,
          same('plot'),
        ]
      : [...items, ...['cd ..', 'help', 'ls'].map(same)]
  const all = [...here, same('exit')]
  const read = lastRead === null ? undefined : tree.places.get(lastRead)
  if (!read) return all
  // By its name alone only where that means this place.
  const named = resolve(tree, read.name, cwd)
  const clear = named.kind === 'place' && named.item === read
  return [{ label: `open ${read.name}`, run: `open ${clear ? read.name : read.path}` }, ...all]
}
