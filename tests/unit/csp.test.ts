import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { addPolicies, inlineScripts, withPolicy } from '../../scripts/finalize-export.ts'

// contracts/headers.md › Written into each page by the build (research R1, D-045).
const fixture = (name: string) => readFileSync(join('tests/fixtures/csp', name), 'utf8')
const page = fixture('page.html')
const sha = (text: string) =>
  `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`
const policyOf = (html: string) =>
  /<meta http-equiv="Content-Security-Policy" content="([^"]*)"\/>/.exec(html)?.[1]

describe('inlineScripts', () => {
  test('finds every inline script, JSON-LD included, and skips scripts with src', () => {
    expect(inlineScripts(page)).toEqual([
      "document.documentElement.dataset.js = ''",
      '{"@context":"https://schema.org","@type":"Person","name":"[Name]"}',
      '(self.__next_f=self.__next_f||[]).push([0])',
      'self.__next_r="x"',
      '(self.__next_f=self.__next_f||[]).push([0])',
    ])
  })
})

describe('inlineScripts on unusual markup', () => {
  const tricky = fixture('tricky.html')

  test('reads tags in any case, quoted values holding ">", and skips comments', () => {
    expect(inlineScripts(tricky)).toEqual([
      'upper()',
      'quoted()',
      `const s = "<script src='/x.js'><\\/script><link rel=preload as=script href=/y.js>"`,
    ])
  })

  test('a script that is never closed stops the build', () => {
    expect(() => inlineScripts('<meta charSet="utf-8"/><script>open(')).toThrow(/never closed/)
  })
})

describe('withPolicy', () => {
  const html = withPolicy(page, 'page.html')
  const policy = policyOf(html) ?? ''

  test('hashes every inline script once, JSON-LD included', () => {
    const scriptSrc = policy.split('; ').find((part) => part.startsWith('script-src ')) ?? ''
    const hashes = scriptSrc.split(' ').slice(2)
    expect(scriptSrc.startsWith("script-src 'self' ")).toBe(true)
    expect(new Set(hashes)).toEqual(new Set(inlineScripts(page).map(sha)))
    expect(hashes).toHaveLength(4)
  })

  test('the rest of the policy is exactly the contract', () => {
    expect(policy.split('; ').filter((part) => !part.startsWith('script-src '))).toEqual([
      "default-src 'self'",
      "style-src 'self'",
      "img-src 'self'",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
    ])
  })

  test('the tag comes right after the charset tag, before every script', () => {
    const tag = html.indexOf('<meta http-equiv="Content-Security-Policy"')
    expect(html.slice(0, tag).endsWith('<meta charSet="utf-8"/>')).toBe(true)
    expect(tag).toBeLessThan(html.indexOf('<script'))
  })

  test("'unsafe-inline' and 'unsafe-eval' never appear", () => {
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval/)
  })

  test('only the tag is added; the page is otherwise unchanged', () => {
    expect(html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*"\/>/, '')).toBe(
      page,
    )
  })

  test('a page without a charset tag stops the build', () => {
    expect(() => withPolicy(fixture('no-charset.html'), 'no-charset.html')).toThrow(
      /no-charset\.html.*charset/,
    )
  })

  test('a script before the charset tag stops the build, whatever its case', () => {
    expect(() => withPolicy(fixture('script-first.html'), 'script-first.html')).toThrow(
      /script-first\.html/,
    )
  })

  test('a page that already has a policy stops the build', () => {
    expect(() => withPolicy(html, 'page.html')).toThrow(/already/)
  })
})

describe('addPolicies', () => {
  test('writes the tag into every HTML file of the export and counts them', () => {
    const out = mkdtempSync(join(tmpdir(), 'csp-'))
    try {
      cpSync('tests/fixtures/csp/page.html', join(out, 'index.html'))
      cpSync('tests/fixtures/csp/page.html', join(out, 'nested/about.html'), { recursive: true })
      expect(addPolicies(out)).toBe(2)
      expect(policyOf(readFileSync(join(out, 'nested/about.html'), 'utf8'))).toBeDefined()
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })
})
