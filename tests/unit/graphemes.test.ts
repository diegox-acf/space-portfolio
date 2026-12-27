import { afterEach, describe, expect, test, vi } from 'vitest'

// Feature 006, data-model.md › Fed text: signs as people read them (FR-011, FR-013's edge cases).
const load = async () => import('../../src/lib/graphemes.ts')
const FAMILY = '👨‍👩‍👧'
const WAVE = '👋🏽'
const FLAG = '🇵🇪'
const ACCENT = 'e\u0301'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

for (const [how, without] of [
  ['with Intl.Segmenter', false],
  ['without it', true],
] as const)
  describe(how, () => {
    const lib = async () => {
      vi.resetModules()
      if (without) vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined })
      if (without) vi.stubGlobal('Intl', {})
      return load()
    }

    test('whole signs: families, skin tones, flags, accents', async () => {
      const { graphemes } = await lib()
      expect(graphemes(`a${FAMILY}${WAVE}${FLAG}${ACCENT}b`)).toEqual([
        'a',
        FAMILY,
        WAVE,
        FLAG,
        ACCENT,
        'b',
      ])
      expect(graphemes('')).toEqual([])
      expect(graphemes('<b>x</b>').join('')).toBe('<b>x</b>')
    })

    test('nothing is lost, whatever the text', async () => {
      const { graphemes } = await lib()
      for (const text of [
        'שלום עולם',
        'مرحبا',
        '  two  spaces ',
        'à la carte 1️⃣ ©',
        '日本語',
        '🇵🇪🇵',
      ])
        expect(graphemes(text).join('')).toBe(text)
    })

    test('the first 60 signs, never half of one', async () => {
      const { firstSigns, graphemes } = await lib()
      expect(firstSigns('x'.repeat(80), 60)).toBe('x'.repeat(60))
      expect(firstSigns('short', 60)).toBe('short')
      expect(firstSigns(FAMILY.repeat(61), 60)).toBe(FAMILY.repeat(60))
      expect(graphemes(firstSigns(`${'x'.repeat(59)}${FAMILY}y`, 60)).at(-1)).toBe(FAMILY)
    })
  })

test('in the order a line shows them: Hebrew and Arabic start on the right', async () => {
  const { inLine } = await load()
  expect(inLine(['a', 'b', 'c'])).toEqual(['a', 'b', 'c'])
  expect(inLine(['1', '!'])).toEqual(['1', '!'])
  expect(inLine(['ש', 'ל', 'ם'])).toEqual(['ם', 'ל', 'ש'])
})

test('numbers and other words keep their order inside them, and the other way round', async () => {
  const { graphemes, inLine } = await load()
  const shown = (text: string) => inLine(graphemes(text)).join('')
  expect(shown('שלום 123')).toBe('123 םולש')
  expect(shown('fix שלום now')).toBe('fix םולש now')
  expect(shown('שלום fix it')).toBe('fix it םולש')
  expect(shown('שלום עולם!')).toBe('!םלוע םולש')
  expect(shown('(שלום)')).toBe('(םולש)')
  expect(shown('hi (there) 12')).toBe('hi (there) 12')
})

test('an Arabic word stays whole, so its letters join', async () => {
  const { graphemes, inLine } = await load()
  expect(inLine(graphemes('مرحبا يا 7'))).toEqual(['7', ' ', 'يا', ' ', 'مرحبا'])
  expect(inLine(graphemes('«مر'))).toEqual(['مر', '»'])
})
