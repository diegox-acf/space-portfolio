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
import { offCv } from '../../content/off-cv.ts'
import { COMMANDS, bootLog, prompt, run, type Context } from '../../src/terminal/commands.ts'
import { lineText, type Line } from '../../src/terminal/lines.ts'
import { colophonText, factLines, placeText } from '../../src/terminal/place-text.ts'
import { buildTree, HIDDEN_PLACE, type Place } from '../../src/terminal/tree.ts'
import { placeOfZone } from '../../src/sky/place.ts'
import type { Tonight } from '../../src/sky/tonight.ts'
import { terminal } from '../../tokens/generated/terminal.ts'

// contracts/shell.md.
const lists = { projects, experiments, extras, roles, stack, nowItems }
const tree = buildTree(lists)
const laptop: Context = {
  tree,
  cwd: '/',
  touch: false,
  today: new Date(2026, 11, 25, 23, 59),
  history: [],
  here: { space: false, at: null },
  sound: 'on',
  found: false,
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
    expect(words()).toEqual(
      'ls cd cat open whoami plot patch date colophon history clear echo mute reboot exit'.split(
        ' ',
      ),
    )
    // Everything else is there.
    expect(Object.keys(COMMANDS).filter((name) => !words().includes(name))).toEqual([
      'help',
      'sudo',
      'rm',
    ])
  })

  test('open says what it does here', () => {
    const note = (context: Partial<Context>) =>
      said('help', context).find((line) => line.startsWith('open <name>'))
    expect(note(space)).toBe('open <name>  fly there and land')
    expect(note({})).toBe('open <name>  go to its page')
  })

  test('the keys, but not on a touch screen', () => {
    expect(said('help').at(-1)).toBe(
      'Tab completes names; on an empty line it moves on. Ctrl + backtick opens and closes.',
    )
    expect(said('help', { touch: true }).join()).not.toContain('Ctrl')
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
    expect(said('ls -l')).toEqual(said('ls'))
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
  // Tonight's sky is worked out later: below.
  const paths = [...tree.places.keys()].filter((path) => path !== '/sky')
  test.each(paths)('%s: its text, remembered as the last one read', (path) => {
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
    expect(lineText(offer('cat null', space)[1]!)).toBe('open null  flies there and lands')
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
    ['/dev/null from space (feature 006)', 'null', true, null, 'AUTOPILOT ENGAGED'],
    ['a plain page (O18)', first.slug, false, '/about', `OPENING ${path}`],
    ['the plain page it is on (O19)', first.slug, false, path, 'YOU ARE HERE'],
    ['a place from the hero (O13)', first.slug, true, '/', 'AUTOPILOT ENGAGED'],
    ['a place from the sky', first.slug, true, '/sky', 'AUTOPILOT ENGAGED'],
    ['the sky from the hero (K16)', 'sky', true, '/', 'OPENING /sky'],
    ['the sky from the flight (K17)', 'sky', true, null, 'AUTOPILOT ENGAGED'],
    ['the sky from a card (K17)', 'sky', true, path, 'AUTOPILOT ENGAGED'],
    ['the sky, there already (K18)', 'sky', true, '/sky', 'YOU ARE HERE'],
    ['the sky from a plain page (K19)', 'sky', false, '/', 'OPENING /sky'],
  ])('%s', (_, name, inSpace, at, line) => {
    expect(opened(`open ${name}`, { here: { space: inSpace, at } })).toEqual({
      said: [`› ${line}`],
      effect: { do: 'open', to: { null: '/dev/null', sky: '/sky' }[name] ?? path },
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

describe('mute (feature 010, contracts/controls.md)', () => {
  test('off, and on again: it says which', () => {
    expect(said('mute', space)).toEqual(['Sound off.'])
    expect(effect('mute', space)).toEqual({ do: 'mute', muted: true })
    expect(said('mute', { ...space, sound: 'off' })).toEqual(['Sound on.'])
    expect(effect('mute', { ...space, sound: 'off' })).toEqual({ do: 'mute', muted: false })
  })

  test('over a plain page the choice changes, and it says that those are silent', () => {
    expect(said('mute')).toEqual(['Sound off.', 'Pages like this one are always silent.'])
    expect(effect('mute', { sound: 'off' })).toEqual({ do: 'mute', muted: false })
  })

  test('without sound in the browser it changes nothing', () => {
    expect(said('mute', { ...space, sound: 'none' })).toEqual(['mute: there is no sound here'])
    expect(effect('mute', { ...space, sound: 'none' })).toBeUndefined()
  })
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

describe('the fun ones', () => {
  test('plot: the black hole, and its disk turns', () => {
    expect(run('plot', laptop)).toEqual({
      lines: [
        {
          kind: 'drawing',
          name: 'plot',
          alt: 'The black hole with its bright disk, drawn in characters',
        },
      ],
      effect: { do: 'animate', what: 'plot' },
    })
  })

  test('patch: the letters, then the year and the job from the content', () => {
    expect(said('patch')).toEqual([
      'DIEGO and a spark in big letters',
      `EST. ${profile.careerStartYear} - ${profile.tagline.lead.toUpperCase()}`,
    ])
    expect(effect('patch')).toBeUndefined()
  })

  test('echo: the text as typed', () => {
    expect(said('echo "hello   there"')).toEqual(['hello   there'])
    expect(said('echo "<b>hi</b>"')).toEqual(['<b>hi</b>'])
    expect(run('echo', laptop).lines).toEqual([{ kind: 'gap' }])
  })

  test('echo into the void keeps nothing', () => {
    const kept = ['› the void accepts your offering.', '[ok] 0 bytes kept']
    for (const line of [
      'echo "my bug" > /dev/null',
      'echo my bug>/DEV/NULL',
      'echo > /dev/null',
      'echo “a > b” > /dev/null',
    ])
      expect(run(line, laptop).lines.map(lineText), line).toEqual(kept)
    expect(said('echo x > null', { cwd: '/dev' })).toEqual(kept)
  })

  test('the void eats what was echoed, and nothing when there is nothing', () => {
    expect(effect('echo "my bug" > /dev/null')).toEqual({ do: 'animate', what: { feed: 'my bug' } })
    expect(effect('echo > /dev/null')).toBeUndefined()
    expect(effect('echo "  " > /dev/null')).toBeUndefined()
    expect(effect('echo x')).toBeUndefined()
  })

  test('echo anywhere else is an error', () => {
    for (const line of ['echo x > file', 'echo x >', 'echo x > /about', 'echo x > /dev'])
      expect(said(line), line).toEqual(['?SYNTAX ERROR'])
  })

  test('reboot', () => {
    expect(run('reboot', laptop)).toEqual({ lines: [], effect: { do: 'reboot' } })
  })

  test('sudo, with anything', () => {
    for (const line of [
      'sudo',
      'sudo rm -rf /',
      'sudo ls > /etc/passwd',
      'SUDO make me a sandwich',
    ])
      expect(said(line), line).toEqual([
        'diego is not in the sudoers file. This incident will be reported.',
      ])
  })

  test('rm -rf /: a panic, and only that', () => {
    const panic = [
      'PANIC: UNLINKING /universe',
      '/planets ....... gone',
      '/satellites .... gone',
      '/you ...........',
      'nice try.',
    ]
    for (const line of ['rm -rf /', 'rm -fr /', 'rm -rf /*', 'RM -RF /']) {
      expect(said(line), line).toEqual(panic)
      expect(effect(line), line).toEqual({ do: 'animate', what: 'panic' })
    }
    const { panicStep, panicEnd } = terminal.time
    expect(panicStep * (panic.length - 2) + panicEnd).toBeLessThanOrEqual(3000)
  })

  test('other uses of rm', () => {
    for (const line of [
      'rm',
      'rm about',
      'rm -rf about',
      'rm /',
      'rm -rf',
      'rm -rf / > x',
      'rm -rf / x',
    ])
      expect(run(line, laptop), line).toEqual({
        lines: [expect.objectContaining({ parts: ['?SYNTAX ERROR'] })],
      })
  })
})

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

describe('tonight’s sky (feature 009, contracts/tonight.md › The terminal)', () => {
  const tonight = (more: Partial<Tonight> = {}): Tonight => ({
    place: placeOfZone('Europe/Madrid'),
    moment: { time: 0, why: 'now' } as Tonight['moment'],
    moon: { phase: 'waxing gibbous', lit: 58, up: false, az: 0, alt: -3 } as Tonight['moon'],
    planets: [
      { name: 'Jupiter', az: 100, alt: 40 },
      { name: 'Saturn', az: 200, alt: 10 },
    ],
    figures: [],
    ...more,
  })
  /** What the block says once the sky is worked out, or can't be. */
  const later = (line: string, sky: Tonight | null, context: Partial<Context> = {}) =>
    run(line, { ...laptop, ...context }).tonight?.(sky)

  test('date: the date at once, and the sky under it', () => {
    expect(said('date')).toEqual(['2026-12-25'])
    expect(later('date', tonight())!.map(lineText)).toEqual([
      '2026-12-25',
      'MOON  waxing gibbous, 58 % lit',
      'PLANETS  Jupiter, Saturn',
      'FOR  Madrid, now',
    ])
  })

  test('no planet up; by day; the exact location', () => {
    const lines = later(
      'date',
      tonight({
        planets: [],
        place: { ...tonight().place, name: 'your location' },
        moment: { ...tonight().moment, why: 'tonight' },
      }),
    )!.map(lineText)
    expect(lines).toContain('PLANETS  none above the horizon')
    expect(lines).toContain('FOR  your location, tonight at 22:00')
  })

  test('cat sky: the same without the date, and where to open it', () => {
    expect(said('cat sky')).toEqual([])
    expect(effect('cat sky')).toEqual({ do: 'read', place: '/sky' })
    const lines = later('cat sky', tonight())!
    expect(lines.map(lineText)).toEqual([
      ...later('date', tonight())!.slice(1).map(lineText),
      '',
      'open sky  goes to its page',
    ])
    expect(lines.at(-1)).toMatchObject({
      parts: [{ run: 'open /sky', text: 'open sky' }, '  goes to its page'],
    })
    expect(lineText(later('cat sky', tonight(), space)!.at(-1)!)).toBe('open sky  goes there')
  })

  test('without the file: the date alone, and cat says so', () => {
    expect(later('date', null)!.map(lineText)).toEqual(['2026-12-25'])
    expect(later('cat sky', null)!.map(lineText)).toEqual([
      'The sky can’t be worked out right now.',
    ])
  })

  test('nothing else waits for it, and help says what date tells', () => {
    for (const line of ['cat about', 'ls', 'open sky', 'whoami'])
      expect(run(line, laptop).tonight).toBeUndefined()
    expect(said('help')).toContain('date  today, and what is up tonight')
  })
})

// contracts/terminal.md (feature 011).
describe('the hidden entry', () => {
  const HIDDEN = '.planet-404'
  const both = [false, true]
  const names = ['.planet-404', '/.planet-404', '~/.planet-404', '.PLANET-404']

  test('ls never shows it, and help never names it or the secret command', () => {
    for (const found of both) {
      for (const cwd of tree.folders.keys())
        expect(said('ls', { cwd, found }).join()).not.toContain('404')
      const help = run('help', { ...laptop, found })
        .lines.map(lineText)
        .join()
      expect(help).not.toMatch(/404|really/)
    }
  })

  test('ls -a adds it to the top folder, last, from anywhere', () => {
    for (const found of both)
      for (const line of ['ls -a', 'ls -la', 'ls -al', 'ls --all', 'ls -a /', 'ls -a ~']) {
        const lines = run(line, { ...laptop, found }).lines
        expect(lines.slice(0, -1), line).toEqual(run('ls', laptop).lines)
        expect(rows(lines).at(-1)!.name, line).toEqual({ run: `cat ${HIDDEN}`, text: HIDDEN })
      }
    expect(said('ls -a /', { cwd: '/projects' }).at(-1)).toContain(HIDDEN)
  })

  test('ls -a elsewhere, and other options, are ls', () => {
    for (const cwd of ['/projects', '/dev'])
      expect(run('ls -a', { ...laptop, cwd })).toEqual(run('ls', { ...laptop, cwd }))
    expect(run('ls -l', laptop)).toEqual(run('ls', laptop))
    expect(run('ls -a projects', laptop)).toEqual(run('ls projects', laptop))
  })

  test('cat reads the card on every page, from any folder', () => {
    const text = placeText(HIDDEN_PLACE).map(lineText)
    for (const cwd of ['/', '/projects'])
      for (const name of names) {
        expect(said(`cat ${name}`, { cwd }).slice(0, text.length)).toEqual(text)
        expect(effect(`cat ${name}`, { cwd })).toEqual({ do: 'read', place: HIDDEN })
      }
    const words = text.join(' ')
    for (const { label, text: fact } of offCv) {
      expect(words).toContain(label)
      expect(words).toContain(fact)
    }
    expect(words).toContain('whoami --really')
    expect(words).toContain('/planet-404-patch.svg')
    expect(words).toContain('/planet-404-patch.png')
  })

  test('cat offers the flight only where there is one', () => {
    expect(said(`cat ${HIDDEN}`, space).at(-1)).toBe(`open ${HIDDEN}  flies there and lands`)
    expect(said(`cat ${HIDDEN}`).join()).not.toContain(`open ${HIDDEN}`)
  })

  test('open flies there; on a plain page there is no way', () => {
    for (const found of both) {
      expect(run(`open ${HIDDEN}`, { ...laptop, ...space, found })).toMatchObject({
        effect: { do: 'open', to: HIDDEN },
      })
      expect(said(`open ${HIDDEN}`, { ...space, found })).toEqual(['› AUTOPILOT ENGAGED'])
      expect(run(`open ${HIDDEN}`, { ...laptop, found }).effect).toBeUndefined()
      expect(said(`open ${HIDDEN}`, { found })).toEqual([
        `open: there is no way there from a plain page. Try cat ${HIDDEN}`,
      ])
    }
    expect(said(`open ${HIDDEN}`, { here: { space: true, at: HIDDEN } })).toEqual([
      '› YOU ARE HERE',
    ])
  })

  test('cd: it is not a folder; inside another folder there is no such thing', () => {
    expect(said(`cd ${HIDDEN}`)).toEqual([`cd: ${HIDDEN} is not a folder. Try cat ${HIDDEN}`])
    expect(said(`cat projects/${HIDDEN}`)).toEqual([`cat: projects/${HIDDEN}: not found. Try ls`])
  })

  test('the void takes no offering there', () => {
    expect(said(`echo hi > ${HIDDEN}`)).toEqual(said('echo hi > about'))
  })

  test('no facts yet: a line says so', () => {
    expect(factLines([]).map(lineText)).toEqual(['Nobody has handed anything in yet.'])
  })

  test('whoami --really: every fact once it is found, and not before', () => {
    expect(said('whoami --really')).toEqual(['not yet… keep exploring'])
    const all = said('whoami --really', { found: true }).join(' ')
    for (const { label, text } of offCv) expect(all).toContain(`${label}: ${text}`)
    for (const found of both)
      for (const line of ['whoami --no', 'whoami really', 'whoami --really now'])
        expect(said(line, { found }), line).toEqual(said('whoami'))
  })
})
