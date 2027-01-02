// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { attachPress } from '../../src/universe/input/press.ts'

// data-model.md › Press: taps, holds and more than one finger.
const pointer = (type: string, id: number, x: number, y: number) =>
  new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, button: 0 })

function setup(pick: string | null = null, flies = true, steers = true) {
  const area = document.createElement('div')
  document.body.append(area)
  const handlers = {
    steers: () => steers,
    pick: vi.fn(() => pick),
    tap: vi.fn((id: string | null) => id !== null && flies),
    settle: vi.fn(),
    hold: vi.fn(),
    steer: vi.fn(),
  }
  const detach = attachPress(area, handlers)
  return { area, handlers, detach }
}

afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
})

describe('attachPress', () => {
  test('a finger steers at once and coasts when it lifts', () => {
    const { area, handlers } = setup()
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    expect(handlers.hold).toHaveBeenCalledOnce()
    expect(handlers.steer).toHaveBeenLastCalledWith({ x: 10, y: 10 })
    area.dispatchEvent(pointer('pointermove', 1, 40, 10))
    expect(handlers.steer).toHaveBeenLastCalledWith({ x: 40, y: 10 })
    area.dispatchEvent(pointer('pointerup', 1, 40, 10))
    expect(handlers.steer).toHaveBeenLastCalledWith(null)
  })

  test('on a phone only taps count: a longer touch, or one that moves, does nothing (FL12)', () => {
    vi.useFakeTimers()
    const { area, handlers } = setup('/about', true, false)
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    area.dispatchEvent(pointer('pointermove', 1, 90, 10))
    area.dispatchEvent(pointer('pointerup', 1, 90, 10))
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    vi.advanceTimersByTime(500)
    area.dispatchEvent(pointer('pointerup', 1, 10, 10))
    for (const nothing of ['tap', 'settle', 'hold', 'steer'] as const)
      expect(handlers[nothing]).not.toHaveBeenCalled()
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    area.dispatchEvent(pointer('pointerup', 1, 10, 10))
    expect(handlers.tap).toHaveBeenCalledExactlyOnceWith('/about', true)
  })

  test('when a second finger lifts, the first steers again', () => {
    const { area, handlers } = setup()
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    area.dispatchEvent(pointer('pointerdown', 2, 90, 90))
    area.dispatchEvent(pointer('pointermove', 2, 95, 90))
    area.dispatchEvent(pointer('pointermove', 1, 20, 10))
    area.dispatchEvent(pointer('pointerup', 2, 95, 90))
    expect(handlers.steer).toHaveBeenLastCalledWith({ x: 20, y: 10 })
    area.dispatchEvent(pointer('pointermove', 1, 30, 10))
    expect(handlers.steer).toHaveBeenLastCalledWith({ x: 30, y: 10 })
  })

  test('a quick tap on a destination flies there and stops the other hold steering', () => {
    const { area, handlers } = setup('/about')
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    area.dispatchEvent(pointer('pointerdown', 2, 50, 50))
    area.dispatchEvent(pointer('pointerup', 2, 50, 50))
    expect(handlers.tap).toHaveBeenCalledWith('/about', true)
    expect(handlers.steer).toHaveBeenLastCalledWith(null)
    area.dispatchEvent(pointer('pointermove', 1, 30, 10))
    expect(handlers.steer).toHaveBeenLastCalledWith(null)
  })

  test('a hold that had only just begun stays let go after the tap flies', () => {
    vi.useFakeTimers()
    const { area, handlers } = setup('/about')
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    area.dispatchEvent(pointer('pointerdown', 2, 50, 50))
    area.dispatchEvent(pointer('pointerup', 2, 50, 50))
    handlers.hold.mockClear()
    vi.advanceTimersByTime(500)
    expect(handlers.hold).not.toHaveBeenCalled()
    expect(handlers.steer).toHaveBeenLastCalledWith(null)
  })

  test('a mouse steers only after it is held for touch.tapMs', () => {
    vi.useFakeTimers()
    const { area, handlers } = setup()
    area.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 5, pointerType: 'mouse', button: 0 }),
    )
    expect(handlers.hold).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    expect(handlers.hold).toHaveBeenCalledOnce()
  })

  test('a tap on a place with only a note leaves the steering finger alone', () => {
    const { area, handlers } = setup('uranus', false)
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    area.dispatchEvent(pointer('pointerdown', 2, 90, 90))
    area.dispatchEvent(pointer('pointerup', 2, 90, 90))
    expect(handlers.tap).toHaveBeenCalledWith('uranus', true)
    expect(handlers.steer).toHaveBeenLastCalledWith({ x: 10, y: 10 })
  })

  test('a tap on the empty sky says so, and settles nothing', () => {
    const { area, handlers } = setup(null, false)
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    area.dispatchEvent(pointer('pointerup', 1, 10, 10))
    expect(handlers.tap).toHaveBeenCalledWith(null, true)
    expect(handlers.settle).not.toHaveBeenCalled()
  })

  test('a finger settles into steering once it has moved or stayed too long for a tap', () => {
    vi.useFakeTimers()
    const { area, handlers } = setup('/about')
    area.dispatchEvent(pointer('pointerdown', 1, 10, 10))
    expect(handlers.settle).not.toHaveBeenCalled()
    area.dispatchEvent(pointer('pointermove', 1, 40, 10))
    expect(handlers.settle).toHaveBeenCalledOnce()
    area.dispatchEvent(pointer('pointerup', 1, 40, 10))
    area.dispatchEvent(pointer('pointerdown', 2, 10, 10))
    vi.advanceTimersByTime(200)
    expect(handlers.settle).toHaveBeenCalledTimes(2)
    expect(handlers.tap).not.toHaveBeenCalled()
  })
})
