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

describe('feature 02 motion tokens (data-model.md › New tokens, D-062)', () => {
  const motion = tokens.motion

  test('heroLoop holds the 12 s timetable from the feature doc and the study', () => {
    expect(motion.heroLoop).toEqual({
      total: 12000,
      readable: 5000,
      pullStep: 350,
      pullDuration: 1750,
      pullEnd: 8500,
      goneEnd: 9500,
      rockStart: 9950,
      rockRun: 600,
      landDelay: 40,
      landStep: 80,
      impactRing: 800,
      trailFade: 180,
      wholeBy: 10800,
    })
  })

  test('the name is whole for at least a third of the loop (FR-010)', () => {
    const { total, readable, wholeBy } = motion.heroLoop
    expect(readable + (total - wholeBy)).toBeGreaterThanOrEqual(total / 3)
  })

  test('the pull ends before the gone phase, and the rock lands before wholeBy', () => {
    const l = motion.heroLoop
    expect(l.readable + 5 * l.pullStep + l.pullDuration).toBeLessThanOrEqual(l.pullEnd)
    expect(l.rockStart).toBeGreaterThanOrEqual(l.goneEnd)
    expect(l.rockStart + l.rockRun + l.landDelay + 2 * l.landStep).toBeLessThanOrEqual(l.wholeBy)
  })

  test('parallax holds the X1 factors, limits and tilt mapping (motion.md)', () => {
    expect(motion.parallax).toEqual({
      factor: { sky: 0, farStars: 0.08, nearStars: 0.22, blackHole: 0.4, name: 0.6, hill: 1 },
      maxX: 28,
      maxY: 16,
      tiltDivisor: 25,
      betaOffset: 40,
    })
  })

  test('plainOffer is 8 s and pull caps at 1.6× with a zone per layout', () => {
    expect(motion.plainOffer).toBe(8000)
    expect(motion.pull).toEqual({ maxScale: 1.6, zone: { laptop: 0.3, phone: 0.5 } })
  })

  test('taglineFlap holds the split-flap timings and names existing easings (D-065)', () => {
    expect(motion.taglineFlap).toEqual({
      hold: 3000,
      half: 55,
      stagger: 24,
      flips: 2,
      fold: 'leave',
      unfold: 'slide',
    })
    expect(Object.keys(motion.easing)).toContain(motion.taglineFlap.fold)
    expect(Object.keys(motion.easing)).toContain(motion.taglineFlap.unfold)
  })

  test('they reach CSS and TypeScript', () => {
    const css = buildCss(tokens)
    const ts = buildTs(tokens)
    expect(css).toContain('--duration-plain-offer: 8000ms;')
    expect(css).toContain('--parallax-max-x: 28px;')
    expect(css).toContain('--parallax-max-y: 16px;')
    expect(ts).toContain('heroLoop: {')
    expect(ts).toContain('plainOffer: 8000')
    expect(ts).toContain('maxScale: 1.6')
    expect(ts).toContain('farStars: 0.08')
    expect(ts).toContain('taglineFlap: {')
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
