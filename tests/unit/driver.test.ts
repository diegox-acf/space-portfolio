// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createDriver } from '../../src/universe/driver.ts'

// research R6: one driver, every frame in a try/catch, idle means still.
let frames: FrameRequestCallback[] = []
let clock = 0
/** Runs the queued animation frames, `ms` apart. */
function step(count = 1, ms = 16) {
  for (let i = 0; i < count; i++) {
    const queued = frames
    frames = []
    clock += ms
    for (const callback of queued) callback(clock)
  }
}

beforeEach(() => {
  frames = []
  clock = 1000
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback)
    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = []
  })
})
afterEach(() => vi.unstubAllGlobals())

const target = document.createElement('div')

describe('createDriver', () => {
  test('draws every frame with the seconds since the last one, starting from 0', () => {
    const frame = vi.fn()
    const driver = createDriver({ target, frame, onError: vi.fn(), still: () => false })
    step(3)
    expect(frame.mock.calls.map(([, delta]) => delta)).toEqual([0, 0.016, 0.016])
    driver.dispose()
  })

  test('a slow frame counts as at most 50 ms', () => {
    const frame = vi.fn()
    const driver = createDriver({ target, frame, onError: vi.fn(), still: () => false })
    step()
    step(1, 400)
    expect(frame.mock.calls[1]![1]).toBe(0.05)
    driver.dispose()
  })

  test('an error in a frame stops the driver and reaches onError', () => {
    const onError = vi.fn()
    const driver = createDriver({
      target,
      frame: () => {
        throw new Error('boom')
      },
      onError,
      still: () => false,
    })
    step()
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'boom' }))
    expect(frames).toHaveLength(0)
    driver.invalidate()
    expect(frames).toHaveLength(0)
  })

  test('held still, it draws one frame per change, then stops', () => {
    const frame = vi.fn()
    const driver = createDriver({ target, frame, onError: vi.fn(), still: () => true })
    step(5)
    expect(frame).toHaveBeenCalledOnce()
    driver.invalidate()
    step(5)
    expect(frame).toHaveBeenCalledTimes(2)
    driver.dispose()
  })

  test('a hidden tab pauses it; showing the tab resumes from a zero step', () => {
    const frame = vi.fn()
    const driver = createDriver({ target, frame, onError: vi.fn(), still: () => false })
    step(2)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    step(3)
    expect(frame).toHaveBeenCalledTimes(3)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    step(2)
    expect(frame.mock.calls.at(-2)![1]).toBe(0)
    driver.dispose()
  })

  test('after a pause, frames resume with onResume (not on the first frame, not held still)', () => {
    const onResume = vi.fn()
    let still = false
    const driver = createDriver({
      target,
      frame: vi.fn(),
      onError: vi.fn(),
      still: () => still,
      onResume,
    })
    step(2)
    expect(onResume).not.toHaveBeenCalled()
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    step()
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    step(2)
    expect(onResume).toHaveBeenCalledOnce()
    still = true
    step(3)
    driver.invalidate()
    step()
    expect(onResume).toHaveBeenCalledOnce()
    driver.dispose()
  })
})
