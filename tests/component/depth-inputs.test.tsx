import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createDrag } from '../../src/universe/input/drag.ts'
import { createTilt } from '../../src/universe/input/tilt.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// US5: the drag and tilt inputs (data-model.md › Parallax; FR-014, FR-015). jsdom has no layout,
// so the hero's box is stubbed.

const { dragYaw } = motion.parallax

/** A hero filling the window, with a canvas layer and a button inside, like the real page. */
function mountHero() {
  document.body.innerHTML = `
    <div class="hero">
      <div class="universe-layer"><canvas></canvas></div>
      <h1 class="hero-name">Diegox</h1>
      <button type="button">Launch</button>
    </div>`
  const hero = document.querySelector('.hero')!
  hero.getBoundingClientRect = () => ({ top: 0, bottom: 800, left: 0, right: 1000 }) as DOMRect
  return {
    hero,
    canvas: document.querySelector('canvas')!,
    heading: document.querySelector('h1')!,
    button: document.querySelector('button')!,
  }
}

function pointer(type: string, target: EventTarget, x: number, y = 100) {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
  Object.assign(event, { pointerId: 1, isPrimary: true, pointerType: 'touch' })
  target.dispatchEvent(event)
}

/** A drag from `from` to `to` px across, starting on `target`. */
function dragAcross(target: EventTarget, from: number, to: number, y = 100) {
  pointer('pointerdown', target, from, y)
  for (let i = 1; i <= 10; i++) pointer('pointermove', window, from + ((to - from) * i) / 10, y)
  pointer('pointerup', window, to, y)
}

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1000 })
})
afterEach(() => {
  document.body.innerHTML = ''
  delete document.documentElement.dataset.zoomed
  vi.unstubAllGlobals()
})

describe('drag', () => {
  test('a sideways drag on the sky turns the view, limited to dragYaw', () => {
    const { canvas } = mountHero()
    const drag = createDrag()
    dragAcross(canvas, 100, 400)
    expect(drag.state.yaw).toBeCloseTo(0.3 * dragYaw * 2)
    dragAcross(canvas, 0, 1000)
    expect(drag.state.yaw).toBe(dragYaw)
    dragAcross(canvas, 1000, 0)
    dragAcross(canvas, 1000, 0)
    expect(drag.state.yaw).toBe(-dragYaw)
    drag.dispose()
  })

  test('a vertical swipe, a drag from text or a control, and a tiny move do nothing', () => {
    const { canvas, heading, button } = mountHero()
    const drag = createDrag()
    pointer('pointerdown', canvas, 100, 400)
    for (let y = 370; y >= 100; y -= 30) pointer('pointermove', window, 110, y)
    pointer('pointerup', window, 110, 100)
    dragAcross(heading, 100, 600)
    dragAcross(button, 100, 600)
    dragAcross(canvas, 100, 105)
    expect(drag.state.yaw).toBe(0)
    drag.dispose()
  })

  test('no drag below the hero, and none while the page is zoomed', () => {
    const { canvas } = mountHero()
    const drag = createDrag()
    dragAcross(canvas, 100, 600, 900)
    document.documentElement.dataset.zoomed = ''
    dragAcross(canvas, 100, 600)
    expect(drag.state.yaw).toBe(0)
    drag.dispose()
  })

  test('dispose removes its listeners and the zoom flag', () => {
    const { canvas } = mountHero()
    const drag = createDrag()
    document.documentElement.dataset.zoomed = ''
    drag.dispose()
    expect('zoomed' in document.documentElement.dataset).toBe(false)
    dragAcross(canvas, 100, 600)
    expect(drag.state.yaw).toBe(0)
  })
})

describe('tilt', () => {
  const touch = (coarse: boolean) =>
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: coarse && /coarse/.test(query) }))
  const orient = (gamma: number, beta: number) => {
    const event = new Event('deviceorientation')
    Object.assign(event, { gamma, beta })
    window.dispatchEvent(event)
  }

  test('on a phone, readings map to the tilt input', () => {
    touch(true)
    vi.stubGlobal('DeviceOrientationEvent', class {})
    const tilt = createTilt(() => false)
    expect(tilt.read()).toBeNull()
    orient(25, 65)
    expect(tilt.read()).toEqual({ x: 1, y: 1 })
    tilt.dispose()
    orient(-25, 40)
    expect(tilt.read()).toEqual({ x: 1, y: 1 })
  })

  test('in landscape there is no tilt (the drift runs)', () => {
    touch(true)
    vi.stubGlobal('DeviceOrientationEvent', class {})
    vi.stubGlobal('screen', { orientation: { angle: 90 } })
    const tilt = createTilt(() => false)
    orient(10, 50)
    expect(tilt.read()).toBeNull()
    tilt.dispose()
  })

  test('without a touch screen the sensor is never used', () => {
    touch(false)
    vi.stubGlobal('DeviceOrientationEvent', class {})
    const tilt = createTilt(() => false)
    orient(10, 50)
    expect(tilt.read()).toBeNull()
    tilt.dispose()
  })

  test('iOS: asked on a click on the sky, not on text or under reduced motion; asked again after a failure', async () => {
    touch(true)
    let reduced = true
    const requestPermission = vi
      .fn<() => Promise<'granted' | 'denied'>>()
      .mockRejectedValueOnce(new Error('no user activation'))
      .mockResolvedValueOnce('granted')
    vi.stubGlobal('DeviceOrientationEvent', Object.assign(class {}, { requestPermission }))
    const { canvas, heading } = mountHero()
    const tilt = createTilt(() => reduced)
    const click = (target: EventTarget) =>
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, clientY: 100 }))

    click(canvas)
    expect(requestPermission).not.toHaveBeenCalled()
    reduced = false
    click(heading)
    expect(requestPermission).not.toHaveBeenCalled()
    click(canvas)
    await vi.waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(1))
    await Promise.resolve()
    click(canvas)
    await vi.waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(2))
    // Answered: no more asking.
    await Promise.resolve()
    click(canvas)
    await Promise.resolve()
    expect(requestPermission).toHaveBeenCalledTimes(2)
    tilt.dispose()
  })
})
