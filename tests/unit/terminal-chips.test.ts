import { describe, expect, test } from 'vitest'
import { experiments, extras, nowItems, projects, roles, stack } from '../../content/index.ts'
import { chips } from '../../src/terminal/chips.ts'
import { run } from '../../src/terminal/commands.ts'
import { lineText } from '../../src/terminal/lines.ts'
import { buildTree, isFolder } from '../../src/terminal/tree.ts'

// contracts/shell.md › Chips.
const tree = buildTree({ projects, experiments, extras, roles, stack, nowItems })
const labels = (cwd: string, lastRead: string | null = null) =>
  chips(tree, cwd, lastRead).map((chip) => chip.label)
const top = tree.folders.get('/')!.items
const first = `/projects/${projects[0]!.slug}`

test('at the top: the first commands, what is there with the projects first, and exit last', () => {
  const items = top.map((item) => (isFolder(item) ? `${item.name}/` : item.name))
  const others = items.filter((item) => item !== 'projects/')
  expect(others).toHaveLength(items.length - 1)
  expect(others).toContain('about')
  expect(labels('/')).toEqual(['help', 'ls', 'whoami', 'projects/', ...others, 'plot', 'exit'])
})

test('in a folder: what is there, the way up, help, ls, and exit last', () => {
  expect(labels('/projects')).toEqual([
    ...projects.map((project) => project.slug),
    'cd ..',
    'help',
    'ls',
    'exit',
  ])
})

test('a folder’s chip goes there, a place’s chip reads it', () => {
  const at = (cwd: string, label: string) =>
    chips(tree, cwd, null).find((chip) => chip.label === label)!.run
  expect(at('/', 'projects/')).toBe('cd projects')
  expect(at('/', 'about')).toBe('cat about')
  expect(at('/projects', projects[0]!.slug)).toBe(`cat ${projects[0]!.slug}`)
  expect(at('/projects', 'cd ..')).toBe('cd ..')
})

describe('after a cat', () => {
  test('open comes first, with the name just read', () => {
    expect(chips(tree, '/projects', first)[0]).toEqual({
      label: `open ${projects[0]!.slug}`,
      run: `open ${projects[0]!.slug}`,
    })
    expect(labels('/projects', first).slice(1)).toEqual(labels('/projects'))
  })

  test('from anywhere it leads to the place that was read, also when its name is in two folders', () => {
    const twice = buildTree({
      projects: [{ ...projects[0]!, slug: 'same' }],
      experiments: [{ ...experiments[0]!, slug: 'same' }],
      extras,
      roles,
      stack,
      nowItems,
    })
    for (const [folder, cwd] of [
      ['/projects', '/'],
      ['/experiments', '/'],
      ['/experiments', '/projects'],
      ['/projects', '/projects'],
    ]) {
      const [open] = chips(twice, cwd!, `${folder}/same`)
      expect(open!.label, cwd).toBe('open same')
      const { effect } = run(open!.run, {
        tree: twice,
        cwd: cwd!,
        touch: true,
        sound: 'on',
        today: new Date(),
        history: [],
        here: { space: false, at: null },
        found: false,
      })
      expect(effect, `${folder} from ${cwd}`).toEqual({ do: 'open', to: `${folder}/same` })
    }
  })
})

test('every chip works where it shows, and no two are the same', () => {
  const read = [null, ...tree.places.keys()]
  for (const cwd of tree.folders.keys())
    for (const lastRead of read) {
      const row = chips(tree, cwd, lastRead)
      expect(new Set(row.map((chip) => chip.run)).size).toBe(row.length)
      for (const chip of row) {
        const { lines } = run(chip.run, {
          tree,
          cwd,
          touch: true,
          sound: 'on',
          today: new Date(),
          history: [],
          here: { space: true, at: null },
          found: true,
        })
        const said = lines.map(lineText).join('\n')
        expect(said, `${chip.run} in ${cwd}`).not.toMatch(/SYNTAX ERROR|not found|places:|Try /)
      }
    }
})

test('the secret command: only once Planet 404 is found, and only at the top', () => {
  const secret = 'whoami --really'
  const of = (cwd: string, found: boolean) => chips(tree, cwd, null, found).map(({ run }) => run)
  for (const cwd of tree.folders.keys()) {
    expect(of(cwd, false).join()).not.toMatch(/really|404/)
    expect(of(cwd, true).includes(secret)).toBe(cwd === '/')
    expect(of(cwd, true).join()).not.toContain('404')
  }
  expect(of('/', true).filter((run) => run !== secret)).toEqual(of('/', false))
  // What was just read has no chip of its own: nothing to open on a plain page.
  expect(chips(tree, '/', '.planet-404', true)).toEqual(chips(tree, '/', null, true))
})
