import { beforeEach, describe, expect, test } from 'vitest'
import { createVoidStore, type VoidStore } from '../../src/state/void-store.ts'

// Feature 006, data-model.md › Fed text; FR-012, FR-013, FR-015.
let store: VoidStore
const state = () => store.getState()
const texts = () => state().meals.map((meal) => meal.text)

beforeEach(() => {
  store = createVoidStore()
})

describe('the void store', () => {
  test('three at a time; a fourth is turned down, and there is room again after one', async () => {
    const first = state().feed('one')
    expect(state().feed('two')).not.toBeNull()
    expect(state().feed('three')).not.toBeNull()
    expect(state().feed('four')).toBeNull()
    expect(texts()).toEqual(['one', 'two', 'three'])
    state().eaten(state().meals[0]!.id)
    await expect(first).resolves.toBe(true)
    expect(state().feed('four')).not.toBeNull()
    expect(texts()).toEqual(['two', 'three', 'four'])
  })

  test('a trip away ends them all, and says that nothing was eaten', async () => {
    const gone = [state().feed('one'), state().feed('two')]
    state().clear()
    expect(texts()).toEqual([])
    await expect(Promise.all(gone)).resolves.toEqual([false, false])
    // Nothing left to tell.
    state().eaten(1)
    expect(texts()).toEqual([])
  })

  test('the same text twice is two meals', () => {
    void state().feed('x')
    void state().feed('x')
    const [a, b] = state().meals
    expect(a!.id).not.toBe(b!.id)
  })

  test('nothing is written to the device', () => {
    void state().feed('secret')
    state().clear()
    expect(typeof localStorage === 'undefined' ? 0 : localStorage.length).toBe(0)
  })
})
