// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { journeyStore, resetJourneyStore } from '../../src/state/journey-store.ts'
import { resetTerminalStore, terminalStore } from '../../src/state/terminal-store.ts'
import { createSkyFiles, type SkyModule } from '../../src/universe/sky-files.ts'

// data-model.md › Sky files; spec › Edge Cases › Coming and going (FR-033, K14).
const skyModule = { SKY_SCREEN_MARKER: 'test' } as unknown as SkyModule
const flush = () => vi.advanceTimersByTimeAsync(0)
function setup() {
  const answers: { come: () => void; fail: () => void }[] = []
  const load = vi.fn(
    () =>
      new Promise<SkyModule>((resolve, reject) => {
        answers.push({ come: () => resolve(skyModule), fail: () => reject(new Error('gone')) })
      }),
  )
  return { files: createSkyFiles(load), load, answers, go: vi.fn(), fail: vi.fn() }
}
beforeEach(() => {
  vi.useFakeTimers()
  resetJourneyStore()
  resetTerminalStore()
})
afterEach(() => vi.useRealTimers())

describe('the sky’s files', () => {
  test('nothing is asked for until somebody points at the way in, and then once', async () => {
    const { files, load, answers } = setup()
    expect(load).not.toHaveBeenCalled()
    files.want()
    files.want()
    expect(load).toHaveBeenCalledTimes(1)
    expect(files.getState().status).toBe('loading')
    answers[0]!.come()
    await flush()
    expect(files.getState()).toMatchObject({ status: 'ready', module: skyModule })
    files.want()
    expect(load).toHaveBeenCalledTimes(1)
  })

  test('a press waits for them, and a second press starts nothing new', async () => {
    const { files, load, answers, go, fail } = setup()
    files.press({ go, fail })
    files.press({ go, fail })
    expect(files.getState().waiting).toBe(true)
    expect(load).toHaveBeenCalledTimes(1)
    answers[0]!.come()
    await flush()
    expect(go).toHaveBeenCalledTimes(1)
    expect(files.getState().waiting).toBe(false)
    files.press({ go, fail })
    expect(go).toHaveBeenCalledTimes(2)
  })

  test.each<[string, (files: ReturnType<typeof setup>['files']) => void]>([
    ['Launch', () => journeyStore().getState().launch()],
    ['the terminal', () => terminalStore().setState({ phase: 'loading' })],
    ['scrolling', () => window.dispatchEvent(new Event('scroll'))],
    ['Esc', () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))],
    ['another page', (files) => files.forget()],
  ])('%s counts instead of the press', async (_name, instead) => {
    const { files, answers, go, fail } = setup()
    files.press({ go, fail })
    instead(files)
    expect(files.getState().waiting).toBe(false)
    answers[0]!.come()
    await flush()
    expect(files.getState().status).toBe('ready')
    expect(go).not.toHaveBeenCalled()
    expect(fail).not.toHaveBeenCalled()
  })

  test('a failure is told to a press, not to somebody who only pointed, and can be tried again', async () => {
    const { files, load, answers, go, fail } = setup()
    files.want()
    answers[0]!.fail()
    await flush()
    expect(files.getState().status).toBe('failed')
    expect(fail).not.toHaveBeenCalled()
    files.press({ go, fail })
    expect(load).toHaveBeenCalledTimes(2)
    answers[1]!.fail()
    await flush()
    expect(fail).toHaveBeenCalledTimes(1)
    files.press({ go, fail })
    answers[2]!.come()
    await flush()
    expect(go).toHaveBeenCalledTimes(1)
  })

  test('files that never come fail a press after 15 s, and a late answer changes nothing', async () => {
    const { files, answers, go, fail } = setup()
    files.press({ go, fail })
    await vi.advanceTimersByTimeAsync(15_000)
    expect(fail).toHaveBeenCalledTimes(1)
    answers[0]!.come()
    await flush()
    expect(files.getState().status).toBe('failed')
    expect(go).not.toHaveBeenCalled()
  })
})
