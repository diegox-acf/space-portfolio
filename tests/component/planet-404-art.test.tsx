import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { palette } from '../../tokens/generated/tokens.ts'
import { FlatPlanet } from '../../src/ui/planet-404.tsx'
import { Patch404 } from '../../src/ui/patch-404.tsx'

// One drawing, three uses (feature 011, research R10).
afterEach(() => cleanup())
const COLOURS = new Set(Object.values(palette).map((colour) => colour.toLowerCase()))

describe('the flat drawings', () => {
  test.each([
    ['the planet', <FlatPlanet key="p" />],
    ['the patch', <Patch404 key="q" />],
  ])('%s: decorative, only colours from the palette, and every reference found', (_name, art) => {
    const { container } = render(art)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    for (const [, colour] of svg.innerHTML.matchAll(/(?:fill|stroke)="(#[^"]+)"/g))
      expect(COLOURS).toContain(colour!.toLowerCase())
    const ids = [...svg.querySelectorAll('[id]')].map((el) => el.id)
    for (const [, id] of svg.innerHTML.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g))
      if (id) expect(ids).toContain(id)
  })

  test('two of them on one page share no id', () => {
    const { container } = render(
      <>
        <Patch404 />
        <Patch404 />
        <FlatPlanet />
      </>,
    )
    const ids = [...container.querySelectorAll('[id]')].map((el) => el.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('the numerals are paths; only the ring is text, of a fixed length', () => {
    const { container } = render(<Patch404 />)
    const texts = [...container.querySelectorAll('text')].map((el) => el.textContent)
    expect(texts).toEqual(['PLANET 404 · LOST & FOUND · PLANET NINE ·'])
    expect(container.querySelector('textPath')).toHaveAttribute('textLength', '560')
    expect(render(<FlatPlanet />).container.querySelector('text')).toBeNull()
  })
})
