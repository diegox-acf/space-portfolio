// What each command prints and does (contracts/shell.md). Pure: the date, the folder and what was
// typed before are handed in, and the console carries out the effect.
import { profile, taglineLine } from '../../content/index.ts'
import { PATCH_ALT, PLOT_ALT } from './drawings.ts'
import { GAP, text, type Line } from './lines.ts'
import type { Tonight } from '../sky/tonight.ts'
import { LOST_FOUND } from '../lib/lost-found.ts'
import { forWhom, moonLight } from '../sky/words.ts'
import { SKY } from '../state/start-decision.ts'
import type { Here } from '../state/terminal-store.ts'
import { parse, type Command } from './parse.ts'
import { colophonText, factLines, placeText } from './place-text.ts'
import { HIDDEN_PLACE, isFolder, resolve, TOP, type Item, type Tree } from './tree.ts'

export interface Context {
  tree: Tree
  cwd: string
  /** A finger is the main pointer: no help about keys. */
  touch: boolean
  today: Date
  /** The commands before this one. */
  history: readonly string[]
  /** Where `open` starts from. */
  here: Here
  /** `none`: this browser has no sound (feature 010). */
  sound: 'on' | 'off' | 'none'
  /** Planet 404 has been found on this device (feature 011). */
  found: boolean
}

/** What moves once it is printed. */
export type Show = 'plot' | 'panic' | { feed: string }

export type Effect =
  | { do: 'cd'; to: string }
  | { do: 'read'; place: string }
  | { do: 'open'; to: string }
  | { do: 'clear' }
  | { do: 'reboot' }
  | { do: 'animate'; what: Show }
  | { do: 'mute'; muted: boolean }
  | { do: 'exit' }

export interface Result {
  lines: Line[]
  effect?: Effect
  /** All the lines, once tonight's sky is worked out; null when it can't be (feature 009). */
  tonight?: (sky: Tonight | null) => Line[]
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

/** A name that means nothing here, or too much. */
function notOne(verb: string, typed: string, choices: Item[] = []): Result {
  if (choices.length === 0) return say(`${verb}: ${typed}: not found. Try ls`)
  const count = choices.length === 2 ? 'two' : choices.length
  const paths = choices.map((item) => item.path.slice(1)).join(', ')
  return say(`${verb}: ${typed} is in ${count} places: ${paths}`)
}

/** Its command holds the whole path: a name can still be pressed after `cd`. */
function row(item: Item): Line {
  const { path } = item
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
  if (target.kind === 'folder') {
    const { items, path } = target.item
    // `-a`, alone or among others: the top folder's hidden entry too.
    const all = path === TOP && args.some((arg) => /^(-[a-z]*a[a-z]*|--all)$/i.test(arg))
    return { lines: (all ? [...items, HIDDEN_PLACE] : items).map(row) }
  }
  if (target.kind === 'place') return { lines: [row(target.item)] }
  return notOne('ls', typed, target.kind === 'ambiguous' ? target.choices : [])
}

const cd: Runner = ({ text: typed }, { tree, cwd }) => {
  const target = resolve(tree, typed, cwd)
  if (target.kind === 'folder') return { lines: [], effect: { do: 'cd', to: target.item.path } }
  if (target.kind === 'place') return say(`cd: ${typed} is not a folder. Try cat ${typed}`)
  return notOne('cd', typed, target.kind === 'ambiguous' ? target.choices : [])
}

const VOID = '/dev/null'

export const opening = (path: string) => text(`› OPENING ${path}`)

/** What `open` says before it leaves (contracts/overlay.md › Travelling). */
function departure(path: string, here: Here): Line {
  if (here.at === path) return text('› YOU ARE HERE')
  // From the hill it is a turn, not a flight.
  const flies = here.space && !(path === SKY && here.at === '/')
  return flies ? text('› AUTOPILOT ENGAGED') : opening(path)
}

const open: Runner = ({ text: typed }, { tree, cwd, here }) => {
  if (!typed) return say('open: what? Try ls')
  const target = resolve(tree, typed, cwd)
  if (target.kind === 'folder') return say(`open: ${typed} is a folder. Try ls ${typed}`)
  if (target.kind === 'place') {
    const { path } = target.item
    // It has no page to go to instead.
    if (target.item === HIDDEN_PLACE && !here.space)
      return say(`open: there is no way there from a plain page. Try cat ${typed}`)
    return { lines: [departure(path, here)], effect: { do: 'open', to: path } }
  }
  return notOne('open', typed, target.kind === 'ambiguous' ? target.choices : [])
}

/** The Moon, the planets, and what they are for (contracts/tonight.md › The terminal). */
const skyLines = (sky: Tonight): Line[] => [
  { kind: 'row', name: 'MOON', note: moonLight(sky.moon) },
  {
    kind: 'row',
    name: 'PLANETS',
    note: sky.planets.map(({ name }) => name).join(', ') || 'none above the horizon',
  },
  { kind: 'row', name: 'FOR', note: forWhom(sky) },
]

const cat: Runner = ({ text: typed }, { tree, cwd, here }) => {
  if (!typed) return say('cat: what? Try ls')
  const target = resolve(tree, typed, cwd)
  if (target.kind === 'folder') return say(`cat: ${typed} is a folder. Try ls ${typed}`)
  if (target.kind === 'place') {
    const { path } = target.item
    const lands = path === SKY ? 'goes there' : 'flies there and lands'
    const then = here.space ? lands : 'goes to its page'
    const offer = text([{ run: `open ${path}`, text: `open ${typed}` }, `  ${then}`], 'dim')
    const effect: Effect = { do: 'read', place: path }
    if (path !== SKY) {
      const leads = here.space || target.item !== HIDDEN_PLACE
      return { lines: [...placeText(target.item), ...(leads ? [GAP, offer] : [])], effect }
    }
    return {
      lines: [],
      effect,
      tonight: (sky) =>
        sky ? [...skyLines(sky), GAP, offer] : [text('The sky can’t be worked out right now.')],
    }
  }
  return notOne('cat', typed, target.kind === 'ambiguous' ? target.choices : [])
}

const KEYS = 'Tab completes names; on an empty line it moves on. Ctrl + backtick opens and closes.'

/** `2026-12-25`, on the visitor's own clock. */
function isoDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

const help: Runner = (_, { touch, here }) => {
  const list: [name: string, note: string][] = [
    ['ls [folder]', 'what is here'],
    ['cd <folder>', 'change folder'],
    ['cat <name>', 'read it here'],
    ['open <name>', here.space ? 'fly there and land' : 'go to its page'],
    ['whoami', 'who built this'],
    ['plot · patch', 'drawings'],
    ['date', 'today, and what is up tonight'],
    ['colophon', 'how it is built'],
    ['history · clear', 'your commands'],
    ['echo "…" > /dev/null', 'feed the void'],
    ['mute', 'sound off, or on again'],
    ['reboot · exit', 'start again · power off'],
  ]
  return say(
    ...list.map(([name, note]): Line => ({ kind: 'row', name, note })),
    ...(touch ? [] : [GAP, text(KEYS, 'dim')]),
  )
}

const echo: Runner = ({ text: typed, redirect }, { tree, cwd }) => {
  if (redirect === null) return say(typed || GAP)
  const target = resolve(tree, redirect, cwd)
  if (target.kind !== 'place' || target.item.path !== VOID) return say(SYNTAX_ERROR)
  return {
    ...say('› the void accepts your offering.', text('[ok] 0 bytes kept', 'dim')),
    // It is eaten between the two lines (D-118).
    ...(typed.trim() && { effect: { do: 'animate', what: { feed: typed.trim() } } }),
  }
}

/** The terminal covers the mute button, so it has a command for it (D-149). */
const mute: Runner = (_, { sound, here }) => {
  if (sound === 'none') return say('mute: there is no sound here')
  const muted = sound === 'on'
  return {
    ...say(
      `Sound ${muted ? 'off' : 'on'}.`,
      ...(here.space ? [] : [text('Pages like this one are always silent.', 'dim')]),
    ),
    effect: { do: 'mute', muted },
  }
}

export const PANIC: readonly Line[] = [
  text('PANIC: UNLINKING /universe', 'dim'),
  text('/planets ....... gone'),
  text('/satellites .... gone'),
  text('/you ...........'),
  text('nice try.', 'bright'),
]
const rm: Runner = ({ args }) =>
  /^-(rf|fr) \/\*?$/i.test(args.join(' '))
    ? { lines: [...PANIC], effect: { do: 'animate', what: 'panic' } }
    : say(SYNTAX_ERROR)

const year = String(profile.careerStartYear)

/** DIEGO✦ in big letters, then a line to read (D-102). */
const patchLines = (): Line[] => [
  { kind: 'drawing', name: 'patch', alt: PATCH_ALT },
  text(`EST. ${year} - ${profile.tagline.lead.toUpperCase()}`, 'dim'),
]

/** With `--really` it waits for Planet 404 to be found (FR-017). */
const whoami: Runner = ({ args }, { found }) => {
  if (`whoami ${args.join(' ')}`.toLowerCase() !== LOST_FOUND.command)
    return say(text(profile.fullName, 'bright'), text(profile.nickname, 'dim'), taglineLine())
  return found ? { lines: factLines() } : say('not yet… keep exploring')
}

/** Left to be found: neither `help` nor Tab gives them away. */
export const UNLISTED: ReadonlySet<string> = new Set(['sudo', 'rm'])
/** They read what follows `>` themselves. */
const REDIRECTED = new Set(['echo', 'sudo'])

export const COMMANDS: Record<string, Runner> = {
  help,
  ls,
  cd,
  cat,
  open,
  whoami,
  plot: () => ({
    lines: [{ kind: 'drawing', name: 'plot', alt: PLOT_ALT }],
    effect: { do: 'animate', what: 'plot' },
  }),
  patch: () => ({ lines: patchLines() }),
  date: (_, { today }) => {
    const { lines } = say(isoDay(today))
    return { lines, tonight: (sky) => (sky ? [...lines, ...skyLines(sky)] : lines) }
  },
  colophon: () => ({ lines: colophonText() }),
  history: (_, { history }) =>
    say(...[...history, 'history'].map((typed, i) => `${String(i + 1).padStart(3)}  ${typed}`)),
  clear: () => ({ lines: [], effect: { do: 'clear' } }),
  echo,
  mute,
  reboot: () => ({ lines: [], effect: { do: 'reboot' } }),
  exit: () => ({ lines: [], effect: { do: 'exit' } }),
  sudo: () => say('diego is not in the sudoers file. This incident will be reported.'),
  rm,
}

export function run(line: string, context: Context): Result {
  const command = parse(line)
  if (!command.verb) return { lines: [] }
  const runner = Object.hasOwn(COMMANDS, command.verb) ? COMMANDS[command.verb] : undefined
  if (!runner) return say(SYNTAX_ERROR)
  if (command.redirect !== null && !REDIRECTED.has(command.verb)) return say(SYNTAX_ERROR)
  return runner(command, context)
}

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
