// What each command prints and does (contracts/shell.md). Pure: the date, the folder and what was
// typed before are handed in, and the console carries out the effect.
import { profile, taglineLine } from '../../content/index.ts'
import { PATCH_ALT } from './drawings.ts'
import { GAP, text, type Line } from './lines.ts'
import { parse, type Command } from './parse.ts'
import { colophonText, placeText } from './place-text.ts'
import { isFolder, resolve, TOP, type Item, type Tree } from './tree.ts'

export interface Context {
  tree: Tree
  cwd: string
  /** The phone layout: shorter words. */
  phone: boolean
  today: Date
  /** The commands before this one. */
  history: readonly string[]
}

export type Effect =
  { do: 'cd'; to: string } | { do: 'read'; place: string } | { do: 'clear' } | { do: 'exit' }

export interface Result {
  lines: Line[]
  effect?: Effect
}

type Runner = (command: Command, context: Context) => Result

const say = (...lines: (string | Line)[]): Result => ({
  lines: lines.map((line) => (typeof line === 'string' ? text(line) : line)),
})
const SYNTAX_ERROR = '?SYNTAX ERROR'

export function prompt(cwd: string, phone: boolean): string {
  const folder = `~${cwd === TOP ? '' : cwd}$`
  return phone ? folder : `${profile.nickname.toLowerCase()}@space:${folder}`
}

/** How to type an item's name in the folder `cwd`. */
function pathFrom(cwd: string, item: Item): string {
  const inside = cwd === TOP ? TOP : `${cwd}/`
  return item.path.startsWith(inside) ? item.path.slice(inside.length) : item.path
}

/** A name that means nothing here, or too much. */
function notOne(verb: string, typed: string, choices: Item[] = []): Result {
  if (choices.length === 0) return say(`${verb}: ${typed}: not found. Try ls`)
  const count = choices.length === 2 ? 'two' : choices.length
  const paths = choices.map((item) => pathFrom(TOP, item)).join(', ')
  return say(`${verb}: ${typed} is in ${count} places: ${paths}`)
}

function row(item: Item, cwd: string): Line {
  const path = pathFrom(cwd, item)
  return isFolder(item)
    ? {
        kind: 'row',
        name: { run: `cd ${path}`, text: `${item.name}/` },
        note: `${item.items.length} inside`,
      }
    : {
        kind: 'row',
        name: { run: `cat ${path}`, text: item.name },
        note: [item.title, item.where].filter(Boolean).join(' · '),
      }
}

const ls: Runner = ({ args }, { tree, cwd }) => {
  const typed = args.filter((arg) => !arg.startsWith('-')).join(' ')
  const target = resolve(tree, typed || cwd, cwd)
  if (target.kind === 'folder') return { lines: target.item.items.map((item) => row(item, cwd)) }
  if (target.kind === 'place') return { lines: [row(target.item, cwd)] }
  return notOne('ls', typed, target.kind === 'ambiguous' ? target.choices : [])
}

const cd: Runner = ({ text: typed }, { tree, cwd }) => {
  const target = resolve(tree, typed, cwd)
  if (target.kind === 'folder') return { lines: [], effect: { do: 'cd', to: target.item.path } }
  if (target.kind === 'place') return say(`cd: ${typed} is not a folder. Try cat ${typed}`)
  return notOne('cd', typed, target.kind === 'ambiguous' ? target.choices : [])
}

const cat: Runner = ({ text: typed }, { tree, cwd }) => {
  if (!typed) return say('cat: what? Try ls')
  const target = resolve(tree, typed, cwd)
  if (target.kind === 'folder') return say(`cat: ${typed} is a folder. Try ls ${typed}`)
  if (target.kind === 'place')
    return { lines: placeText(target.item), effect: { do: 'read', place: target.item.path } }
  return notOne('cat', typed, target.kind === 'ambiguous' ? target.choices : [])
}

/** `2026-12-25`, on the visitor's own clock. */
function isoDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

const HELP: [name: string, note: string][] = [
  ['ls [folder]', 'what is here'],
  ['cd <folder>', 'change folder'],
  ['cat <name>', 'read it here'],
  ['whoami', 'who built this'],
  ['date', 'today'],
  ['colophon', 'how it is built'],
  ['history · clear', 'your commands'],
  ['exit', 'power off'],
]

const help: Runner = (_, { phone }) =>
  say(
    ...HELP.map(([name, note]): Line => ({ kind: 'row', name, note })),
    ...(phone ? [] : [GAP, text('Ctrl + backtick opens and closes.', 'dim')]),
  )

export const COMMANDS: Record<string, Runner> = {
  help,
  ls,
  cd,
  cat,
  whoami: () => say(text(profile.fullName, 'bright'), text(profile.nickname, 'dim'), taglineLine()),
  date: (_, { today }) => say(isoDay(today)),
  colophon: () => ({ lines: colophonText() }),
  history: (_, { history }) =>
    say(...[...history, 'history'].map((typed, i) => `${String(i + 1).padStart(3)}  ${typed}`)),
  clear: () => ({ lines: [], effect: { do: 'clear' } }),
  exit: () => ({ lines: [], effect: { do: 'exit' } }),
}

export function run(line: string, context: Context): Result {
  const command = parse(line)
  if (!command.verb) return { lines: [] }
  const runner = Object.hasOwn(COMMANDS, command.verb) ? COMMANDS[command.verb] : undefined
  if (!runner || command.redirect !== null) return say(SYNTAX_ERROR)
  return runner(command, context)
}

const year = String(profile.careerStartYear)

/** DIEGO✦ in big letters, then a line to read (D-102). */
export const patchLines = (): Line[] => [
  { kind: 'drawing', name: 'patch', alt: PATCH_ALT },
  text(`EST. ${year} - ${profile.tagline.lead.toUpperCase()}`, 'dim'),
]

const check = (name: string) => text(`${name.padEnd(26, '.')} OK`)

export const bootLog = (phone: boolean): Line[] => [
  text(`${profile.nickname.toUpperCase()}·1 MONITOR · REV 1.0`, 'bright'),
  check('MEMORY 64K'),
  check('LOADING UNIVERSE'),
  check('PATCH'),
  GAP,
  ...patchLines(),
  GAP,
  text(phone ? 'TAP A KEY, OR TYPE help' : 'TYPE help FOR COMMANDS', 'bright'),
]
