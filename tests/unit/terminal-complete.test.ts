import { describe, expect, test } from 'vitest'
import { experiments, extras, nowItems, projects, roles, stack } from '../../content/index.ts'
import { COMMANDS } from '../../src/terminal/commands.ts'
import { complete } from '../../src/terminal/complete.ts'
import { buildTree, isFolder, resolve } from '../../src/terminal/tree.ts'

// contracts/shell.md › Keys on the command line.
const lists = { projects, experiments, extras, roles, stack, nowItems }
const named = <T extends { slug: string }>(list: readonly T[], ...names: string[]): T[] =>
  names.map((slug, i) => ({ ...list[i]!, slug }))
/** Names that don't change with the content. */
const tree = buildTree({
  ...lists,
  projects: named(projects, 'apollo', 'apogee', 'mercury'),
  experiments: named(experiments, 'orbit', 'same'),
  extras: named(extras, 'zine', 'same'),
})
const tab = (line: string, cwd = '/') => complete(line, { tree, cwd, found: false })

describe('commands', () => {
  test('one match: the whole word, then a space', () => {
    expect(tab('who')).toEqual({ line: 'whoami ', matches: ['whoami'] })
    expect(tab('  WHO').line).toBe('whoami ')
  })
  test('several: the part they share', () => {
    expect(tab('p')).toEqual({ line: 'p', matches: ['plot', 'patch'] })
    expect(tab('hi').line).toBe('history ')
    expect(tab('c').matches).toEqual(['cd', 'cat', 'colophon', 'clear'])
  })
  test('with nothing to add the line stays as typed', () => {
    expect(tab('  P')).toEqual({ line: '  P', matches: ['plot', 'patch'] })
    expect(tab('cat SAME').line).toBe('cat SAME')
  })
  test('never longer than the line may be', () => {
    const line = `ls ${'-a '.repeat(65)}ab`
    expect(line.length).toBe(200)
    expect(tab(line)).toEqual({ line, matches: [] })
  })
  test('sudo and rm are left to be found', () => {
    expect(COMMANDS).toHaveProperty('sudo')
    expect(tab('su')).toEqual({ line: 'su', matches: [] })
    expect(tab('r').matches).toEqual(['reboot'])
  })
})

describe('names', () => {
  test('a place gets a space after it, a folder a /', () => {
    expect(tab('cat ab').line).toBe('cat about ')
    expect(tab('cat pro').line).toBe('cat projects/')
    expect(tab('open PRO').line).toBe('open projects/')
    expect(tab('cat   ab').line).toBe('cat   about ')
  })
  test('several: the part they share, and all of them to list', () => {
    expect(tab('open e')).toEqual({
      line: 'open ex',
      matches: ['experience', 'experiments/', 'extras/'],
    })
    expect(tab('open expe').line).toBe('open experi')
    expect(tab('cat ap', '/projects')).toEqual({ line: 'cat apo', matches: ['apollo', 'apogee'] })
  })
  test('nothing typed yet: everything here', () => {
    expect(tab('cat ', '/projects')).toEqual({
      line: 'cat ',
      matches: ['apollo', 'apogee', 'mercury'],
    })
  })
  test('along a path, from here or from the top', () => {
    expect(tab('cat projects/m').line).toBe('cat projects/mercury ')
    expect(tab('cat /projects/m', '/extras').line).toBe('cat /projects/mercury ')
    expect(tab('cat ../ab', '/extras').line).toBe('cat ../about ')
    expect(tab('cat ~/dev/n', '/extras').line).toBe('cat ~/dev/null ')
    expect(tab('cat nowhere/m').matches).toEqual([])
  })
  test('after cd only folders', () => {
    expect(tab('cd e').matches).toEqual(['experiments/', 'extras/'])
    expect(tab('cd ab').matches).toEqual([])
    expect(tab('cd projects/a').matches).toEqual([])
  })
  test('from other folders only when nothing here matches', () => {
    expect(tab('cat mer').line).toBe('cat mercury ')
    expect(tab('cat z', '/projects').line).toBe('cat zine ')
    // Its name with a / would be looked for here.
    expect(tab('cd ext', '/projects').line).toBe('cd /extras/')
  })
  test('the same name in two folders: both paths to list', () => {
    expect(tab('cat sa')).toEqual({
      line: 'cat same',
      matches: ['experiments/same', 'extras/same'],
    })
  })
  test('options of ls are passed over', () => {
    expect(tab('ls -a pro').line).toBe('ls -a projects/')
  })
  test('no match, a second name, and commands without names: nothing', () => {
    for (const line of [
      'cat zzz',
      'cat about ',
      'cat about pro',
      'whoami pro',
      'date ',
      'nope pro',
    ])
      expect(tab(line), line).toEqual({ line, matches: [] })
  })
})

test('a completed name always means the item it stands for', () => {
  for (const folder of tree.folders.values())
    for (const cwd of tree.folders.keys())
      for (const item of folder.items) {
        const { line, matches } = tab(`ls ${item.name}`, cwd)
        if (matches.length !== 1) continue
        const target = resolve(tree, line.slice(3), cwd)
        expect(target, `${line} in ${cwd}`).toMatchObject({
          kind: isFolder(item) ? 'folder' : 'place',
        })
      }
})

// contracts/terminal.md (feature 011).
describe('the hidden entry', () => {
  const found = (line: string, cwd = '/') => complete(line, { tree, cwd, found: true })

  test('nothing before it is found', () => {
    for (const line of ['cat .', 'open .p', 'cat .planet-40', 'cat /.p', 'whoami -'])
      expect(tab(line)).toEqual({ line, matches: [] })
  })
  test('afterwards its name, after cat and open', () => {
    for (const cwd of ['/', '/projects']) {
      expect(found('cat .', cwd)).toEqual({ line: 'cat .planet-404 ', matches: ['.planet-404'] })
      expect(found('open .P', cwd).line).toBe('open .planet-404 ')
    }
    expect(found('cat /.p').line).toBe('cat /.planet-404 ')
    expect(found('cat ~/.p').line).toBe('cat ~/.planet-404 ')
  })
  test('nowhere else', () => {
    for (const line of ['cd .', 'ls .p', 'cat ..', 'cat .x', 'cat projects/.p'])
      expect(found(line)).toEqual({ line, matches: [] })
    expect(found('cat ').matches).toEqual(tab('cat ').matches)
  })
})
