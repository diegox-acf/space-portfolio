// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import {
  VIEW_KEY,
  readViewChoice,
  resetViewChoiceMemory,
  visit,
  writeViewChoice,
} from '../../src/state/view-choice.ts'

// data-model.md › View choice (`sp:view`) and › Visit state.
afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
})

describe('View choice sp:view', () => {
  test('is absent until a deliberate pick', () => {
    expect(readViewChoice()).toBeNull()
  })

  test('stores plain or universe under sp:view, and survives a re-read', () => {
    writeViewChoice('plain')
    expect(localStorage.getItem(VIEW_KEY)).toBe('plain')
    expect(readViewChoice()).toBe('plain')
    writeViewChoice('universe')
    expect(readViewChoice()).toBe('universe')
  })

  test('any other stored value reads as no choice', () => {
    localStorage.setItem(VIEW_KEY, 'galaxy')
    expect(readViewChoice()).toBeNull()
  })

  test('blocked storage keeps the choice in memory for the visit, with no error', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => writeViewChoice('plain')).not.toThrow()
    expect(readViewChoice()).toBe('plain')
  })
})

describe('Visit state (memory only, D-058)', () => {
  test('starts clear', () => {
    expect(visit.get()).toEqual({ plainThisVisit: false, failedThisVisit: false })
  })

  test('plainThisVisit and failedThisVisit never touch storage', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    visit.markPlainThisVisit()
    visit.markFailed()
    expect(visit.get()).toEqual({ plainThisVisit: true, failedThisVisit: true })
    expect(setItem).not.toHaveBeenCalled()
  })

  test('"try again" clears failedThisVisit only', () => {
    visit.markPlainThisVisit()
    visit.markFailed()
    visit.clearFailed()
    expect(visit.get()).toEqual({ plainThisVisit: true, failedThisVisit: false })
  })
})
