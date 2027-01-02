import { describe, expect, test } from 'vitest'
import sitemap from '../../app/sitemap.ts'
import { GET as png } from '../../app/planet-404-patch.png/route.tsx'
import { GET as svg } from '../../app/planet-404-patch.svg/route.ts'

// The patch to keep (feature 011, FR-010, research R11).
describe('the patch’s files', () => {
  test('the SVG stands alone', async () => {
    const response = svg()
    expect(response.headers.get('Content-Type')).toBe('image/svg+xml')
    const text = await response.text()
    expect(text).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 240 240"/)
    expect(text).toContain('LOST &amp; FOUND')
    expect(text).not.toMatch(/undefined|NaN|&(?!amp;)/)
  })

  test('the PNG is 960 × 960', async () => {
    const response = png()
    expect(response.headers.get('Content-Type')).toBe('image/png')
    const bytes = new DataView(await response.arrayBuffer())
    expect(bytes.getUint32(0)).toBe(0x89504e47)
    expect([bytes.getUint32(16), bytes.getUint32(20)]).toEqual([960, 960])
  })

  test('neither is in the sitemap', () => {
    expect(JSON.stringify(sitemap())).not.toContain('404')
  })
})
