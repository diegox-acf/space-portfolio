import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

// vercel.json is what production uses; the local server only copies it (research R9, contracts/headers.md).
type Rule = { source: string; headers: { key: string; value: string }[] }
const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  framework: null
  outputDirectory: string
  cleanUrls: boolean
  trailingSlash: boolean
  headers: Rule[]
}
const rule = (source: string) => config.headers.find((r) => r.source === source)
const asMap = (r: Rule | undefined) =>
  Object.fromEntries((r?.headers ?? []).map((h) => [h.key, h.value]))

describe('vercel.json', () => {
  test('serves the static export as plain files (research R9)', () => {
    expect(config).toMatchObject({
      framework: null,
      outputDirectory: 'out',
      cleanUrls: true,
      trailingSlash: false,
    })
  })

  test('every response gets exactly the headers in contracts/headers.md', () => {
    expect(asMap(rule('/(.*)'))).toEqual({
      'Content-Security-Policy': "frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy':
        'camera=(), microphone=(), payment=(), usb=(), geolocation=(self), gyroscope=(self), accelerometer=(self)',
    })
  })

  test('the host header never holds script-src, which would block the hashed inline scripts (R1)', () => {
    for (const r of config.headers) {
      for (const h of r.headers) expect(h.value).not.toMatch(/script-src|default-src|unsafe-/)
    }
  })

  test('built assets are cached for a year', () => {
    expect(asMap(rule('/_next/static/(.*)'))).toEqual({
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })

  test('GPU benchmark data is cached for a year; its path carries the detect-gpu version (feature 02, contracts/headers.md)', () => {
    expect(asMap(rule('/gpu-benchmarks/(.*)'))).toEqual({
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
  })
})
