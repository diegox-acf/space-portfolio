import { beforeEach, describe, expect, test } from 'vitest'
import { cameByHistory } from '../../src/plain/history-moves.ts'

const pop = (path: string) => {
  window.history.replaceState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

describe('cameByHistory', () => {
  beforeEach(() => {
    cameByHistory('nowhere')
  })

  test('a link is not a move through history', () => {
    expect(cameByHistory('/about')).toBe(false)
  })
  test('Back is, once', () => {
    pop('/about')
    expect(cameByHistory('/about')).toBe(true)
    expect(cameByHistory('/about')).toBe(false)
  })
  test('two quick presses, each answered by a page change', () => {
    pop('/b')
    pop('/a')
    expect(cameByHistory('/b')).toBe(true)
    expect(cameByHistory('/a')).toBe(true)
  })
  test('two quick presses, only the last answered', () => {
    pop('/b')
    pop('/a')
    expect(cameByHistory('/a')).toBe(true)
    expect(cameByHistory('/b')).toBe(false)
  })
  test('moves from before anyone asked are forgotten', () => {
    pop('/about')
    pop('/')
    pop('/contact')
    pop('/')
    expect(cameByHistory('/')).toBe(true)
    expect(cameByHistory('/contact')).toBe(false)
  })
  test('a hash change on this page says nothing about the next link', () => {
    pop('/about')
    expect(cameByHistory('/contact')).toBe(false)
    expect(cameByHistory('/about')).toBe(false)
  })
})
