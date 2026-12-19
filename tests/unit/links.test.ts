import { describe, expect, test } from 'vitest'
import { safeHref } from '../../src/lib/links.ts'

// data-model.md › Rules V7: only https:, mailto: and site paths are links.
describe('safeHref', () => {
  test.each([
    'https://example.com/a',
    'mailto:hi@example.com',
    '/projects/project-1',
    '/#projects',
    '/',
  ])('%s stays a link', (href) => expect(safeHref(href)).toBe(href))

  test.each([
    '/\\evil.com',
    '/\t/evil.com',
    '//evil.com',
    'javascript:alert(1)',
    'http://example.com',
    'HTTPS://example.com',
    '[GitHub URL]',
    'https://a.com/[x]',
    '',
    undefined,
  ])('%s is not a link', (href) => expect(safeHref(href)).toBeUndefined())
})
