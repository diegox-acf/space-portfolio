import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { EnterUniverse } from '../../src/plain/enter-universe.tsx'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'

// contracts/view-switching.md › Controls; data-model.md › View choice (FR-020).
const push = vi.fn()
vi.mock('next/navigation', () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ push }),
}))

const store = () => modeStore().getState()
const control = () => screen.queryByRole('button', { name: 'Enter the universe' })

beforeEach(() => {
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  resetModeStore()
  push.mockReset()
  document.documentElement.setAttribute('data-view', 'plain')
})
afterEach(() => {
  cleanup()
  document.documentElement.removeAttribute('data-view')
})

describe('Enter the universe', () => {
  test('is absent until the start decision has run (checking)', () => {
    render(<EnterUniverse />)
    expect(control()).toBeNull()
  })

  test('is absent when the device cannot run the universe', () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(false))
    expect(control()).toBeNull()
  })

  test('shows when the universe is offered', () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(true))
    expect(control()).not.toBeNull()
  })

  test('is absent while the universe is the view', () => {
    render(<EnterUniverse />)
    act(() => {
      store().start()
      store().checked('high')
    })
    expect(control()).toBeNull()
  })

  test('remembers the universe and starts it', async () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(true))
    await userEvent.click(control()!)
    expect(localStorage.getItem(VIEW_KEY)).toBe('universe')
    expect(store().view).toBe('universe')
    expect(store().universe).toBe('checking')
  })

  test('hides itself once the device check finds it cannot run the universe', async () => {
    render(<EnterUniverse />)
    act(() => store().stayPlain(true))
    await userEvent.click(control()!)
    act(() => store().checked('none'))
    expect(control()).toBeNull()
  })
})
