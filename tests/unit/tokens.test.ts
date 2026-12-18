import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import {
  CSS_OUT,
  TS_OUT,
  buildCss,
  buildTs,
  contrastRatio,
  readTokens,
} from '../../scripts/tokens.ts'

const tokens = readTokens()

describe('token generator', () => {
  const css = buildCss(tokens)
  const ts = buildTs(tokens)

  test('the Tailwind theme starts by removing every default value (research R4)', () => {
    const theme = css.slice(css.indexOf('@theme'))
    expect(theme).toMatch(/^@theme static \{\s*--\*: initial;/)
  })

  test('every P1 colour becomes a kebab-case theme variable (orangeInk → --color-orange-ink)', () => {
    for (const [name, hex] of Object.entries(tokens.palette.colors)) {
      const kebab = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
      expect(css).toContain(`--color-${kebab}: ${hex};`)
    }
  })

  test('there are exactly 15 P1 colours (D-051)', () => {
    expect(Object.keys(tokens.palette.colors)).toHaveLength(15)
  })

  test('spacing, text sizes, corners, durations and easings become variables', () => {
    expect(css).toContain('--spacing-4: 16px;')
    expect(css).toContain('--text-body: 16px;')
    expect(css).toContain('--radius-card: 14px;')
    expect(css).toContain('--breakpoint-laptop: 760px;')
    expect(css).toContain('--duration-hover: 160ms;')
    expect(css).toContain('--ease-arrive: cubic-bezier(0.2, 1.25, 0.35, 1);')
  })

  test('the calm variant follows the device setting or data-motion (research R6)', () => {
    const variant = css.slice(css.indexOf('@custom-variant calm'))
    expect(variant).toContain('@media (prefers-reduced-motion: reduce)')
    expect(variant).toContain('[data-motion="reduce"]')
    // An ancestor selector, so rules on ::before and ::after stay valid (US2 review).
    expect(variant).toContain(':where([data-motion="reduce"]) & {')
  })

  test('TypeScript constants hold the same values', () => {
    expect(ts).toContain("sky: '#141c38'")
    expect(ts).toContain('hover: 160')
    expect(ts).toContain('export const palette')
    expect(ts).toContain('export const motion')
    expect(ts).toContain('export const layout')
  })
})

describe('generated files', () => {
  test('are up to date with tokens/*.json (run pnpm tokens)', () => {
    expect(readFileSync(CSS_OUT, 'utf8')).toBe(buildCss(tokens))
    expect(readFileSync(TS_OUT, 'utf8')).toBe(buildTs(tokens))
  })
})

describe('contrast (FR-015)', () => {
  test('contrastRatio matches known values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#f3e6c8', '#141c38')).toBeCloseTo(13.54, 2)
  })

  for (const pair of tokens.palette.pairs) {
    test(`${pair.fg} on ${pair.bg} (${pair.use}) reaches ${pair.min}:1`, () => {
      const fg = tokens.palette.colors[pair.fg]
      const bg = tokens.palette.colors[pair.bg]
      expect(fg, `unknown colour ${pair.fg}`).toBeDefined()
      expect(bg, `unknown colour ${pair.bg}`).toBeDefined()
      expect(contrastRatio(fg!, bg!)).toBeGreaterThanOrEqual(pair.min)
    })
  }
})

function cssFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return cssFiles(path)
    return path.endsWith('.css') ? [path] : []
  })
}

describe('our CSS has no raw values (FR-010)', () => {
  for (const file of [...cssFiles('app'), ...cssFiles('src')]) {
    test(file, () => {
      const source = readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/var\([^()]*\)/g, 'var()')
      expect(source.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([])
      expect(source.match(/\b\d+(\.\d+)?(px|ms)\b/g) ?? []).toEqual([])
    })
  }
})
