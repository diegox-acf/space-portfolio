import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { profile } from '../../content/profile.ts'
import { arcLetters } from '../../src/lib/ring-letters.ts'
import { MissionPatch } from '../../src/ui/mission-patch.tsx'

// The mission patch: P2 of space-polish-study.html, with the nickname on its banner (D-166).
describe('the mission patch', () => {
  const words = () => {
    const { container } = render(<MissionPatch />)
    return {
      ring: [...container.querySelectorAll('textPath')],
      banner: [...container.querySelectorAll('text')].filter((t) => !t.querySelector('textPath')),
    }
  }

  test('the name reads over the top, the year under it', () => {
    const [name, year] = words().ring
    expect(name).toHaveTextContent(profile.fullName.toUpperCase())
    expect(year).toHaveTextContent(`EST. ${profile.careerStartYear}`)
    expect(name!.getAttribute('href')).not.toBe(year!.getAttribute('href'))
  })

  test('its words take the same room in every font, and leave the sides free', () => {
    const [name, year] = words().ring.map((path) => Number(path.getAttribute('textLength')))
    // Of a ring of 572 and 628: the stars stand at 127 degrees to each side of the top.
    expect((name! / 91) * (180 / Math.PI)).toBeLessThan(2 * 115)
    expect((year! / 100) * (180 / Math.PI)).toBeLessThan(2 * 45)
  })

  test('the banner says DIEGOX and nothing else', () => {
    const { banner } = words()
    expect(banner.map((text) => text.textContent)).toEqual([profile.nickname.toUpperCase()])
  })
})

describe('letters on an arc, for the picture files', () => {
  const place = (text: string, side: 'top' | 'bottom') =>
    arcLetters(text, { half: 100, radius: 80, box: 0, step: 10, side })

  test('over the top: from left to right, leaning outwards', () => {
    const [a, b, c] = place('ABC', 'top')
    expect(b).toMatchObject({ char: 'B', turn: 0, left: 100, top: 20 })
    expect(a!.left).toBeLessThan(100)
    expect(a!.turn).toBeLessThan(0)
    expect(c!.turn).toBeCloseTo(-a!.turn)
  })

  test('under it: the right way up, still from left to right', () => {
    const [a, b, c] = place('ABC', 'bottom')
    expect(b).toMatchObject({ char: 'B', top: 180 })
    expect(b!.turn).toBeCloseTo(0)
    expect(a!.left).toBeLessThan(c!.left)
    expect(a!.turn).toBeGreaterThan(0)
    expect(c!.turn).toBeCloseTo(-a!.turn)
  })
})
