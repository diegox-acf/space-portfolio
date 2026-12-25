import { describe, expect, test } from 'vitest'
import {
  colophon,
  experiments,
  extras,
  nowItems,
  profile,
  projects,
  roles,
  stack,
  taglineLine,
} from '../../content/index.ts'
import { COMMANDS, bootLog, prompt, run, type Context } from '../../src/terminal/commands.ts'
import { lineText, type Line } from '../../src/terminal/lines.ts'
import { colophonText, placeText } from '../../src/terminal/place-text.ts'
import { buildTree, type Place } from '../../src/terminal/tree.ts'

// contracts/shell.md.
const lists = { projects, experiments, extras, roles, stack, nowItems }
const tree = buildTree(lists)
const laptop: Context = {
  tree,
  cwd: '/',
  phone: false,
  today: new Date(2026, 11, 25, 23, 59),
  history: [],
  here: { space: false, at: null },
}
const space = { here: { space: true, at: null } }
const said = (line: string, context: Partial<Context> = {}) =>
  run(line, { ...laptop, ...context }).lines.map(lineText)
const effect = (line: string, context: Partial<Context> = {}) =>
  run(line, { ...laptop, ...context }).effect
const place = (path: string): Place => tree.places.get(path)!
const rows = (lines: Line[]) => lines.flatMap((l) => (l.kind === 'row' ? [l] : []))
const first = projects[0]!

test('the prompt: the nickname from the content, short on a phone', () => {
  const nick = profile.nickname.toLowerCase()
  expect(prompt('/', false)).toBe(`${nick}@space:~$`)
  expect(prompt('/projects', false)).toBe(`${nick}@space:~/projects$`)
  expect(prompt('/', true)).toBe('~$')
  expect(prompt('/dev', true)).toBe('~/dev$')
})

describe('help', () => {
  const words = (context = laptop) =>
    rows(run('help', context).lines).flatMap(({ name }) =>
      (typeof name === 'string' ? name : name.text).split(' · ').map((n) => n.split(' ')[0]!),
    )

  test('lists only commands that exist, never sudo or rm', () => {
    expect(words().filter((word) => !(word in COMMANDS))).toEqual([])
    expect(words()).not.toContain('sudo')
    expect(words()).not.toContain('rm')
    expect(words().slice(0, 4)).toEqual(['ls', 'cd', 'cat', 'open'])
    expect(words().at(-1)).toBe('exit')
  })

  test('open says what it does here', () => {
    const note = (context: Partial<Context>) =>
      said('help', context).find((line) => line.startsWith('open <name>'))
    expect(note(space)).toBe('open <name>  fly there and land')
    expect(note({})).toBe('open <name>  go to its page')
  })

  test('the keys on a laptop only', () => {
    expect(said('help').at(-1)).toContain('Ctrl + backtick opens and closes.')
    expect(said('help', { phone: true }).join()).not.toContain('Ctrl')
  })
})

describe('ls', () => {
  test('the folder it is in: a name to press, then the title and where it lives', () => {
    const listed = rows(run('ls', { ...laptop, cwd: '/projects' }).lines)
    expect(listed.map((row) => row.name)).toEqual(
      projects.map(({ slug }) => ({ run: `cat /projects/${slug}`, text: slug })),
    )
    const { title, where } = place(`/projects/${first.slug}`)
    expect(listed[0]!.note).toBe(`${title} · ${where}`)
  })

  test('a folder ends in / and opens; it says how much is inside', () => {
    expect(rows(run('ls', laptop).lines)).toContainEqual({
      kind: 'row',
      name: { run: 'cd /projects', text: 'projects/' },
      note: `${projects.length} inside`,
    })
  })

  test('a name works from any folder, also after cd', () => {
    for (const cwd of ['/', '/extras'])
      expect(rows(run('ls /projects', { ...laptop, cwd }).lines)[0]!.name).toEqual({
        run: `cat /projects/${first.slug}`,
        text: first.slug,
      })
  })

  test('options are ignored; a place is its own row', () => {
    expect(said('ls -a')).toEqual(said('ls'))
    expect(said('ls -la projects')).toEqual(said('ls projects'))
    expect(rows(run('ls about', laptop).lines).map((row) => row.name)).toEqual([
      { run: 'cat /about', text: 'about' },
    ])
  })
})

describe('cd', () => {
  test('says nothing and changes the folder; without a name, the top one', () => {
    expect(run('cd projects', laptop)).toEqual({ lines: [], effect: { do: 'cd', to: '/projects' } })
    expect(effect('cd', { cwd: '/projects' })).toEqual({ do: 'cd', to: '/' })
    expect(effect('cd ..', { cwd: '/dev' })).toEqual({ do: 'cd', to: '/' })
  })
  test('a place is not a folder', () => {
    expect(said('cd about')).toEqual(['cd: about is not a folder. Try cat about'])
    expect(effect('cd about')).toBeUndefined()
  })
})

describe('cat', () => {
  test.each([...tree.places.keys()])('%s: its text, remembered as the last one read', (path) => {
    const result = run(`cat ${path}`, laptop)
    expect(result.lines.slice(0, -2)).toEqual(placeText(place(path)))
    expect(result.effect).toEqual({ do: 'read', place: path })
  })
  test('the last line offers open, by the same name and from any folder', () => {
    const offer = (line: string, context: Partial<Context> = {}) =>
      run(line, { ...laptop, ...context }).lines.slice(-2)
    const { slug } = first
    expect(offer(`cat ${slug}`)).toEqual([
      { kind: 'gap' },
      expect.objectContaining({
        parts: [{ run: `open /projects/${slug}`, text: `open ${slug}` }, '  goes to its page'],
      }),
    ])
    expect(lineText(offer('cat about', space)[1]!)).toBe('open about  flies there and lands')
    // Too far to fly to until feature 06 (D-090).
    expect(lineText(offer('cat null', space)[1]!)).toBe('open null  goes to its page')
  })
  test('without a name, and a folder', () => {
    expect(said('cat')).toEqual(['cat: what? Try ls'])
    expect(said('cat projects')).toEqual(['cat: projects is a folder. Try ls projects'])
  })
})

describe('open (contracts/overlay.md › Travelling)', () => {
  const path = `/projects/${first.slug}`
  const opened = (line: string, context: Partial<Context>) => ({
    said: said(line, context),
    effect: effect(line, context),
  })
  test.each([
    ['hero, flight, or a card elsewhere (O13 to O15)', first.slug, true, null, 'AUTOPILOT ENGAGED'],
    ['a card elsewhere (O15)', first.slug, true, '/about', 'AUTOPILOT ENGAGED'],
    ['the card that is open (O16)', first.slug, true, path, 'YOU ARE HERE'],
    ['/dev/null from space (O17)', 'null', true, null, 'OPENING /dev/null'],
    ['a plain page (O18)', first.slug, false, '/about', `OPENING ${path}`],
    ['the plain page it is on (O19)', first.slug, false, path, 'YOU ARE HERE'],
  ])('%s', (_, name, inSpace, at, line) => {
    expect(opened(`open ${name}`, { here: { space: inSpace, at } })).toEqual({
      said: [`› ${line}`],
      effect: { do: 'open', to: name === 'null' ? '/dev/null' : path },
    })
  })
  test('a folder, no name or an unknown one moves nothing', () => {
    expect(opened('open projects', space)).toEqual({
      said: ['open: projects is a folder. Try ls projects'],
      effect: undefined,
    })
    expect(opened('open', space)).toEqual({ said: ['open: what? Try ls'], effect: undefined })
    expect(opened('open Nope', space)).toEqual({
      said: ['open: Nope: not found. Try ls'],
      effect: undefined,
    })
  })
})

describe('names that lead nowhere', () => {
  test('one that does not exist', () => {
    for (const verb of ['cat', 'cd', 'ls'])
      expect(said(`${verb} Nope`)).toEqual([`${verb}: Nope: not found. Try ls`])
  })
  test('one in several folders', () => {
    const twice = buildTree({
      ...lists,
      projects: [{ ...first, slug: 'same' }],
      extras: [{ ...extras[0]!, slug: 'same' }],
    })
    expect(said('cat same', { tree: twice })).toEqual([
      'cat: same is in two places: projects/same, extras/same',
    ])
  })
  test('what was typed is only ever text', () => {
    const typed = '<img src=x onerror=alert(1)>'
    const { lines } = run(`cat "${typed}"`, laptop)
    expect(lines).toMatchObject([{ kind: 'text', parts: [`cat: ${typed}: not found. Try ls`] }])
  })
})

test('whoami: the name, the nickname and the still tagline', () => {
  expect(said('whoami')).toEqual([profile.fullName, profile.nickname, taglineLine()])
  expect(run('whoami', laptop).lines[0]).toMatchObject({ tone: 'bright' })
})

test('date: today on this device, not in UTC', () => {
  expect(said('date')).toEqual(['2026-12-25'])
  expect(said('date', { today: new Date(2027, 0, 3, 0, 1) })).toEqual(['2027-01-03'])
})

test('colophon: the page as text', () => {
  expect(run('colophon', laptop).lines).toEqual(colophonText())
  expect(said('colophon').join(' ')).toContain(colophon.sections[0]!.items[0]!.label)
})

test('history: numbered from 1, this one included', () => {
  expect(said('history', { history: ['ls', 'cat about'] })).toEqual([
    '  1  ls',
    '  2  cat about',
    '  3  history',
  ])
})

test('clear and exit', () => {
  expect(run('clear', laptop)).toEqual({ lines: [], effect: { do: 'clear' } })
  expect(run('EXIT', laptop)).toEqual({ lines: [], effect: { do: 'exit' } })
})

test('an empty line prints nothing', () => {
  expect(run('   ', laptop)).toEqual({ lines: [] })
})

test.each([
  'make me a sandwich',
  'cat about > file',
  'ls > /dev/null',
  '>',
  'constructor',
  '__proto__',
])('%s: ?SYNTAX ERROR', (line) =>
  expect(run(line, laptop).lines.map(lineText)).toEqual(['?SYNTAX ERROR']),
)

describe('the boot log', () => {
  test('starts with the nickname, draws the patch, ends with what to do', () => {
    const lines = bootLog(false)
    expect(lineText(lines[0]!)).toBe(`${profile.nickname.toUpperCase()}·1 MONITOR · REV 1.0`)
    expect(lines.slice(1, 4).map(lineText)).toEqual([
      'MEMORY 64K................ OK',
      'LOADING UNIVERSE.......... OK',
      'PATCH..................... OK',
    ])
    expect(lines.some((line) => line.kind === 'drawing' && line.name === 'patch')).toBe(true)
    expect(lines.map(lineText).join()).toContain(profile.tagline.lead.toUpperCase())
    expect(lineText(lines.at(-1)!)).toBe('TYPE help FOR COMMANDS')
    expect(lineText(bootLog(true).at(-1)!)).toBe('TAP A KEY, OR TYPE help')
  })
})
