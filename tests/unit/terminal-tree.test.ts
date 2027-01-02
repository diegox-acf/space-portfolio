import { describe, expect, test } from 'vitest'
import { experiments, extras, nowItems, projects, roles, stack } from '../../content/index.ts'
import { destinations } from '../../src/lib/destinations.ts'
import { buildTree, resolve, HIDDEN_PLACE } from '../../src/terminal/tree.ts'

// data-model.md › File system.
const lists = { projects, experiments, extras, roles, stack, nowItems }
const tree = buildTree(lists)
const item = (slug: string) => ({ slug, title: `[${slug}]` })
const names = (path: string, from = tree) => from.folders.get(path)?.items.map((i) => i.name)

describe('the folders', () => {
  test('the top folder reads as the feature doc lists it', () => {
    expect(names('/')).toEqual([
      'about',
      'stack',
      'experience',
      'contact',
      'projects',
      'experiments',
      'extras',
      'now',
      'sky',
      'dev',
    ])
    expect(names('/dev')).toEqual(['null'])
  })

  test("inside a folder, the site's own order", () => {
    expect(names('/projects')).toEqual(projects.map((p) => p.slug))
    expect(names('/extras')).toEqual(extras.map((e) => e.slug))
  })

  test('every destination of the site is a place, with its title and where it lives', () => {
    // And tonight's sky, which is a page but no place to land (feature 009).
    const paths = [...destinations.map((d) => d.id), '/sky']
    expect([...tree.places.keys()].sort()).toEqual(paths.sort())
    expect(tree.places.get('/sky')).toMatchObject({ name: 'sky', where: 'the observatory' })
    expect(tree.places.get('/about')).toMatchObject({ title: 'About', where: 'the sun' })
    const first = projects[0]!
    expect(tree.places.get(`/projects/${first.slug}`)).toMatchObject({
      name: first.slug,
      title: first.title,
      where: expect.stringContaining('The Moon'),
    })
  })

  test('an added item appears by itself', () => {
    const more = buildTree({ ...lists, extras: [...extras, { ...extras[0]!, ...item('new-one') }] })
    expect(names('/extras', more)).toContain('new-one')
    expect(more.places.has('/extras/new-one')).toBe(true)
  })

  test('places without content and empty folders are left out', () => {
    const bare = buildTree({
      projects: [],
      experiments: [],
      extras: [],
      roles: [],
      stack: [],
      nowItems: [],
    })
    expect(names('/', bare)).toEqual(['about', 'contact', 'sky', 'dev'])
    expect([...bare.folders.keys()]).toEqual(['/', '/dev'])
  })
})

describe('naming a place', () => {
  const slug = projects[0]!.slug
  const at = (name: string, cwd = '/') => {
    const found = resolve(tree, name, cwd)
    return found.kind === 'folder' || found.kind === 'place' ? found.item.path : found.kind
  }

  test('from the top folder', () => {
    expect(at('about')).toBe('/about')
    expect(at('ABOUT ')).toBe('/about')
    expect(at('projects')).toBe('/projects')
    expect(at('projects/')).toBe('/projects')
    expect(at(`projects/${slug}`)).toBe(`/projects/${slug}`)
    expect(at('/dev/null')).toBe('/dev/null')
    expect(at('~/dev')).toBe('/dev')
  })

  test('empty, / and ~ are the top folder', () => {
    for (const name of ['', '/', '~', '~/', '  ']) expect(at(name, '/projects')).toBe('/')
  })

  test('. and .. work, and .. at the top stays there', () => {
    expect(at('.', '/projects')).toBe('/projects')
    expect(at('..', '/projects')).toBe('/')
    expect(at('../..', '/projects')).toBe('/')
    expect(at('..')).toBe('/')
    expect(at('../dev/null', '/projects')).toBe('/dev/null')
    expect(at(`./${slug}`, '/projects')).toBe(`/projects/${slug}`)
  })

  test('a bare name is looked for everywhere', () => {
    expect(at(slug)).toBe(`/projects/${slug}`)
    expect(at('about', '/projects')).toBe('/about')
    expect(at('extras', '/projects')).toBe('/extras')
    expect(at('null')).toBe('/dev/null')
  })

  test('what does not exist is unknown, also under a place', () => {
    for (const name of ['nope', 'projects/nope', 'about/me', '/nope', '../nope'])
      expect(at(name), name).toBe('unknown')
  })

  test('a name in two folders is ambiguous, unless one is right here', () => {
    const twice = buildTree({
      ...lists,
      projects: [{ ...projects[0]!, ...item('orbit') }],
      extras: [{ ...extras[0]!, ...item('orbit') }],
    })
    const found = resolve(twice, 'orbit', '/')
    expect(found.kind).toBe('ambiguous')
    expect(found.kind === 'ambiguous' && found.choices.map((c) => c.path)).toEqual([
      '/projects/orbit',
      '/extras/orbit',
    ])
    expect(resolve(twice, 'orbit', '/extras')).toMatchObject({ item: { path: '/extras/orbit' } })
  })
})

// contracts/terminal.md (feature 011).
describe('the hidden entry', () => {
  const whole = buildTree({ projects, experiments, extras, roles, stack, nowItems })
  const hidden = { kind: 'place', item: HIDDEN_PLACE }

  test('by its name only: no folder and no list has it', () => {
    expect([...whole.places.keys()].join()).not.toContain('404')
    for (const { items } of whole.folders.values())
      expect(items.map((item) => item.name).join()).not.toContain('404')
  })
  test('like every other name: from any folder, and by a path to the top one', () => {
    for (const name of ['.planet-404', '/.planet-404', '~/.planet-404', '../.planet-404'])
      expect(resolve(whole, name, '/projects'), name).toEqual(hidden)
    expect(resolve(whole, 'projects/../.planet-404', '/')).toEqual(hidden)
    expect(resolve(whole, '.planet-404/', '/')).toEqual(resolve(whole, './.planet-404', '/'))
  })
  test('not in another folder', () => {
    for (const name of ['projects/.planet-404', './.planet-404', '.planet-40', 'planet-404'])
      expect(resolve(whole, name, '/projects'), name).toEqual({ kind: 'unknown' })
  })
})
