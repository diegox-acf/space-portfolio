// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createDriver, createStage } from '../../src/universe/stage-driver.ts'

// research R6 (feature 002), R2 (feature 003): one driver for the stage, every frame in a
// try/catch, idle means still; scenes register their frame with the stage.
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

describe('createDriver with nothing to draw', () => {
  test('idle pauses it; an invalidate after it has work starts it again', () => {
    const frame = vi.fn()
    let idle = true
    const driver = createDriver({
      target,
      frame,
      onError: vi.fn(),
      still: () => false,
      idle: () => idle,
    })
    step(3)
    expect(frame).not.toHaveBeenCalled()
    idle = false
    driver.invalidate()
    step(2)
    expect(frame).toHaveBeenCalledTimes(2)
    driver.dispose()
  })
})

describe('createStage', () => {
  const drive = (stage: ReturnType<typeof createStage>, still = () => false) => {
    const driver = createDriver({
      target,
      still,
      idle: stage.idle,
      frame: stage.frame,
      onResume: stage.resume,
      onError: vi.fn(),
    })
    stage.attach(driver)
    return driver
  }

  test("runs the registered scene's frame, and nothing once it unregisters", () => {
    const stage = createStage()
    const frame = vi.fn()
    const unregister = stage.register({ frame })
    const driver = drive(stage)
    step(2)
    expect(frame).toHaveBeenCalledTimes(2)
    unregister()
    step(3)
    expect(frame).toHaveBeenCalledTimes(2)
    driver.dispose()
  })

  test('one scene at a time: a new registration replaces the old one', () => {
    const stage = createStage()
    const first = vi.fn()
    const second = vi.fn()
    const driver = drive(stage)
    const unregisterFirst = stage.register({ frame: first })
    step()
    stage.register({ frame: second })
    step()
    unregisterFirst() // late cleanup of the old scene leaves the new one in place
    step()
    expect(first).toHaveBeenCalledOnce()
    expect(second).toHaveBeenCalledTimes(2)
    driver.dispose()
  })

  test('registering starts a driver that was idle; invalidate reaches the driver', () => {
    const stage = createStage()
    const driver = drive(stage, () => true)
    step(2)
    const frame = vi.fn()
    stage.register({ frame })
    step(3)
    expect(frame).toHaveBeenCalledOnce()
    stage.invalidate()
    step(3)
    expect(frame).toHaveBeenCalledTimes(2)
    driver.dispose()
  })

  test('onResume reaches the registered scene', () => {
    const stage = createStage()
    const onResume = vi.fn()
    stage.register({ frame: vi.fn(), onResume })
    stage.resume()
    expect(onResume).toHaveBeenCalledOnce()
  })

  test('without a driver, invalidate and register do nothing and throw nothing', () => {
    const stage = createStage()
    expect(() => stage.invalidate()).not.toThrow()
    expect(() => stage.register({ frame: vi.fn() })).not.toThrow()
  })
})

describe('createStage warp slot', () => {
  test('the warp paints after the scene, keeps the stage busy, and leaves the scene alone', () => {
    const stage = createStage()
    const calls: string[] = []
    const offScene = stage.register({ frame: () => calls.push('scene') })
    expect(stage.busy()).toBe(false)
    const offWarp = stage.register({ frame: () => calls.push('warp') }, 'warp')
    expect(stage.busy()).toBe(true)
    stage.frame(0, 0)
    expect(calls).toEqual(['scene', 'warp'])
    offScene()
    expect(stage.idle()).toBe(false)
    offWarp()
    expect(stage.idle()).toBe(true)
    expect(stage.busy()).toBe(false)
  })
})
