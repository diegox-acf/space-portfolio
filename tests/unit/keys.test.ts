import { describe, expect, test } from 'vitest'
import { createKeys, type KeyInput } from '../../src/universe/input/keys.ts'

// contracts/controls.md › Keyboard.
const key = (code: string, key = '', extra: Partial<KeyboardEvent> = {}) => ({
  code,
  key,
  repeat: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  ...extra,
})

describe('flight keys', () => {
  test('held keys become thrust, turn and boost', () => {
    const keys = createKeys()
    const out: KeyInput = { thrust: 0, turn: 0, boost: false }
    expect(keys.down(key('KeyW', 'w'))).toEqual({ handled: true, held: 'up' })
    keys.down(key('KeyA', 'a'))
    keys.down(key('ShiftLeft', 'Shift'))
    keys.read(out)
    expect(out).toEqual({ thrust: 1, turn: 1, boost: true })
    keys.down(key('KeyD', 'd'))
    keys.read(out)
    expect(out.turn).toBe(0)
  })

  test('releasing one of two keys for the same action keeps it', () => {
    const keys = createKeys()
    const out: KeyInput = { thrust: 0, turn: 0, boost: false }
    keys.down(key('ArrowUp', 'ArrowUp'))
    keys.down(key('KeyW', 'w'))
    keys.up('KeyW')
    keys.read(out)
    expect(out.thrust).toBe(1)
  })

  test('F, E and C are commands, once per press; Space is swallowed', () => {
    const keys = createKeys()
    expect(keys.down(key('KeyF', 'f')).command).toBe('autopilot')
    expect(keys.down(key('KeyE', 'E')).command).toBe('land')
    expect(keys.down(key('KeyC', 'c')).command).toBe('camera')
    expect(keys.down(key('KeyC', 'c', { repeat: true })).command).toBeUndefined()
    expect(keys.down(key('Space', ' '))).toEqual({ handled: true })
  })

  test('the backtick, or the key left of 1, opens the terminal; not with AltGr or Shift (O3)', () => {
    const keys = createKeys()
    const open = { handled: true, command: 'terminal' }
    expect(keys.down(key('Backquote', '`'))).toEqual(open)
    expect(keys.down(key('Backquote', 'Dead'))).toEqual(open)
    expect(keys.down(key('Digit7', '`'))).toEqual(open)
    expect(keys.down(key('Backquote', '`', { repeat: true })).command).toBeUndefined()
    expect(keys.down(key('Backquote', '~', { shiftKey: true }))).toEqual({ handled: false })
    const altGraph = { getModifierState: () => true }
    expect(keys.down(key('Digit7', '`', altGraph))).toEqual({ handled: false })
  })

  test('modified keys are left to the browser, and Meta lets go of everything', () => {
    const keys = createKeys()
    const out: KeyInput = { thrust: 0, turn: 0, boost: false }
    keys.down(key('KeyW', 'w'))
    expect(keys.down(key('ArrowLeft', 'ArrowLeft', { altKey: true }))).toEqual({ handled: false })
    keys.down(key('MetaLeft', 'Meta', { metaKey: true }))
    keys.read(out)
    expect(out.thrust).toBe(0)
    expect(keys.release()).toBe(false)
  })
})
