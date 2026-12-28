import { beforeEach, describe, expect, test } from 'vitest'
import { text } from '../../src/terminal/lines.ts'
import { createSession, type SessionStore } from '../../src/terminal/session.ts'
import { terminal } from '../../tokens/generated/terminal.ts'

// data-model.md › Session.
let store: SessionStore
const now = () => store.getState()
const run = (...commands: string[]) => commands.forEach((c) => now().ran(c, [text(`did ${c}`)]))
beforeEach(() => {
  store = createSession()
})

test('starts at the top folder, not booted, with nothing on screen', () => {
  expect(now()).toMatchObject({
    booted: false,
    cwd: '/',
    blocks: [],
    history: [],
    position: 0,
    draft: '',
    lastRead: null,
  })
})

describe('what is on screen', () => {
  test('a command is kept as typed, with the folder it ran in', () => {
    now().ran('ls  Projects ', [text('x')])
    now().goTo('/projects')
    now().ran('ls', [])
    expect(now().blocks).toMatchObject([
      { cwd: '/', command: 'ls  Projects ' },
      { cwd: '/projects', command: 'ls' },
    ])
    expect(now().history).toEqual(['ls  Projects', 'ls'])
    expect(new Set(now().blocks.map((b) => b.id)).size).toBe(2)
  })

  test('an empty line prints a prompt and is not kept in the history', () => {
    run('', '   ')
    expect(now().blocks).toHaveLength(2)
    expect(now().history).toEqual([])
  })

  test('the boot log has no prompt, and plays once', () => {
    now().boot([text('hello')])
    expect(now()).toMatchObject({ booted: true, blocks: [{ cwd: null, command: '' }] })
  })

  test('clear empties the screen and keeps the rest', () => {
    run('ls')
    now().goTo('/projects')
    now().clear()
    expect(now()).toMatchObject({ blocks: [], history: ['ls'], cwd: '/projects' })
  })

  test('old blocks and commands drop off', () => {
    const { blocks, commands } = terminal.limit
    for (let i = 0; i < Math.max(blocks, commands) + 5; i++) run(`c${i}`)
    expect(now().blocks).toHaveLength(blocks)
    expect(now().history).toHaveLength(commands)
    expect(now().history[0]).toBe('c5')
    expect(now().position).toBe(commands)
  })
})

describe('earlier commands', () => {
  test('↑ goes back and stays at the first; ↓ comes forward to what was being typed', () => {
    run('one', 'two')
    expect(now().earlier('dra')).toBe('two')
    expect(now().earlier('two')).toBe('one')
    expect(now().earlier('one')).toBe('one')
    expect(now().later('one')).toBe('two')
    expect(now().later('two')).toBe('dra')
    expect(now().later('dra')).toBe('dra')
    expect(now().position).toBe(2)
  })

  test('with no history the line stays', () => {
    expect(now().earlier('abc')).toBe('abc')
    expect(now().later('abc')).toBe('abc')
  })

  test('running a command returns to the new line and forgets the draft', () => {
    run('one')
    now().earlier('half')
    run('one')
    expect(now()).toMatchObject({ position: 2, draft: '' })
  })

  test('what is typed is kept over closing', () => {
    run('one')
    now().leave('cat pro')
    expect(now()).toMatchObject({ draft: 'cat pro', position: 1 })
  })

  test('also when an earlier command is on the line', () => {
    run('one')
    now().earlier('cat pro')
    now().leave('one')
    expect(now()).toMatchObject({ draft: 'cat pro', position: 1 })
  })
})

test('remembers the place just read, until the next command', () => {
  now().ran('cat about', [])
  now().read('/about')
  expect(now().lastRead).toBe('/about')
  now().leave('')
  expect(now().lastRead).toBe('/about')
  now().ran('ls', [])
  expect(now().lastRead).toBeNull()
})

test('names listed by Tab: printed with the line, and nothing else changes', () => {
  run('one', 'cat about')
  now().read('/about')
  now().earlier('half')
  const { blocks: _, ...before } = now()
  now().list('cat ap', [text('apollo  apogee')])
  const { blocks, ...after } = now()
  expect(after).toEqual(before)
  expect(blocks.at(-1)).toMatchObject({ cwd: '/', command: 'cat ap' })
  expect(blocks).toHaveLength(3)
})

test('what is worked out later goes into its own block (feature 009)', () => {
  now().ran('date', [text('2026-12-25')])
  const { id } = now().blocks.at(-1)!
  now().ran('ls', [])
  const [, ls] = now().blocks
  now().fill(id, [text('2026-12-25'), text('Madrid')])
  expect(now().blocks[0]).toMatchObject({ id, command: 'date', lines: [{}, {}] })
  expect(now().blocks[1]).toBe(ls)
  expect(now().filled).toEqual({ id })
  // Cleared meanwhile: nothing comes back.
  now().clear()
  const { filled } = now()
  now().fill(id, [text('late')])
  expect(now().blocks).toEqual([])
  expect(now().filled).toBe(filled)
})
