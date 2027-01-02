// What Tab makes of the line (contracts/shell.md › Keys on the command line).
import { terminal } from '../../tokens/generated/terminal.ts'
import { PLANET_404 } from '../lib/planet-404.ts'
import { COMMANDS, UNLISTED } from './commands.ts'
import { isFolder, resolve, TOP, type Item, type Tree } from './tree.ts'

export interface Completion {
  /** The line afterwards; the same one when there is nothing to add. */
  line: string
  /** What it could be, to list when there are several. */
  matches: string[]
}

const NAMED = new Set(['ls', 'cd', 'cat', 'open'])

/** The start that all of them share. */
function common(names: readonly string[]): string {
  let start = names[0] ?? ''
  for (const name of names) while (!name.startsWith(start)) start = start.slice(0, -1)
  return start
}

const shown = (item: Item, name = item.name) => (isFolder(item) ? `${name}/` : name)

interface Where {
  tree: Tree
  cwd: string
  /** Planet 404 has been found (feature 011): its name completes too. */
  found: boolean
}

export function complete(line: string, where: Where): Completion {
  const found = find(line, where)
  if (found.line.length > terminal.limit.characters) return { line, matches: [] }
  // Nothing to add: the line stays as typed, with its capitals and spaces.
  const same = found.line.toLowerCase().trim() === line.toLowerCase().trim()
  return same && found.matches.length > 1 ? { ...found, line } : found
}

function find(line: string, { tree, cwd, found }: Where): Completion {
  const nothing = { line, matches: [] }
  const [, verb = '', rest] = /^\s*(\S+)(\s[\s\S]*)?$/.exec(line) ?? []
  const command = verb.toLowerCase()
  if (rest === undefined) {
    const matches = Object.keys(COMMANDS).filter(
      (name) => name.startsWith(command) && !UNLISTED.has(name),
    )
    if (matches.length === 0) return nothing
    return matches.length === 1
      ? { line: `${matches[0]} `, matches }
      : { line: common(matches), matches }
  }
  if (!NAMED.has(command)) return nothing

  // One name, after any options.
  const [, before = '', typed = ''] = /^((?:\s+-\S*)*\s+)(\S*)$/.exec(rest) ?? []
  if (!before) return nothing
  const cut = typed.lastIndexOf('/') + 1
  const path = typed.slice(0, cut)
  const stem = typed.slice(cut).toLowerCase()
  const fits = (item: Item) => item.name.startsWith(stem) && (command !== 'cd' || isFolder(item))
  const finish = (name: string) => `${verb}${before}${path}${name}`

  const folder = resolve(tree, path || cwd, cwd)
  const atTop = !path || (folder.kind === 'folder' && folder.item.path === TOP)
  const reads = command === 'cat' || command === 'open'
  if (found && reads && atTop && stem && PLANET_404.startsWith(stem))
    return { line: finish(`${PLANET_404} `), matches: [PLANET_404] }
  const here = folder.kind === 'folder' ? folder.item.items.filter(fits) : []
  if (here.length > 0) {
    const [only] = here
    return {
      line: finish(
        here.length > 1
          ? common(here.map((item) => item.name))
          : `${shown(only!)}${isFolder(only!) ? '' : ' '}`,
      ),
      matches: here.map((item) => shown(item)),
    }
  }
  if (path || !stem) return nothing

  // A name works from any folder, so it completes from any too.
  const others = [...tree.folders.values()].flatMap((other) => other.items.filter(fits))
  const [only] = others
  if (!only) return nothing
  if (others.length > 1)
    return {
      line: finish(common(others.map((item) => item.name))),
      matches: others.map((item) => shown(item, item.path.slice(1))),
    }
  // With a / after it a name is looked for here, so a folder elsewhere needs its whole path.
  return {
    line: finish(isFolder(only) ? `${only.path}/` : `${only.name} `),
    matches: [shown(only)],
  }
}
