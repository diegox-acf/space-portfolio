import { beforeEach, describe, expect, test, vi } from 'vitest'
import { createPointerStore, type PointerStore } from '../../src/state/pointer-store.ts'

// Feature 008, data-model.md › Pointer store.
let store: PointerStore
const state = () => store.getState()
beforeEach(() => {
  store = createPointerStore()
})

describe('the pointer store', () => {
  test('starts as a plain page: nothing of the flight', () =>
    expect(state()).toMatchObject({
      ship: false,
      reticle: false,
      warp: false,
      hole: null,
      lead: null,
    }))

  test('no rocket hands itself over until the pointer says how', () => {
    expect(state().leave()).toBeNull()
    state().tell({ leave: () => ({ x: 3, y: 4, angle: -125 }) })
    expect(state().leave()).toEqual({ x: 3, y: 4, angle: -125 })
  })

  test('told the same again, nobody hears of it: the scene writes in every frame', () => {
    const hole = { x: 1, y: 2, reach: 3 }
    state().tell({ ship: true, hole })
    const heard = vi.fn()
    store.subscribe(heard)
    hole.x = 9
    state().tell({ ship: true, hole })
    expect(heard).not.toHaveBeenCalled()
    expect(state().hole!.x).toBe(9)
    state().tell({ ship: false, hole })
    expect(heard).toHaveBeenCalledOnce()
  })

  test('`look` is heard although nothing changed', () => {
    const heard = vi.fn()
    store.subscribe(heard)
    state().look()
    expect(heard).toHaveBeenCalledOnce()
  })

  test('the 3D stops: nothing of the flight stays, and the pointer keeps its own part', () => {
    const leave = () => null
    state().tell({
      ...{ ship: true, reticle: true, warp: true, leave },
      hole: { x: 1, y: 2, reach: 3 },
      lead: { x: 1, y: 2, angle: 0 },
    })
    state().stop()
    expect(state()).toMatchObject({
      ...{ ship: false, reticle: false, warp: false },
      hole: null,
      lead: null,
      leave,
    })
  })
})
