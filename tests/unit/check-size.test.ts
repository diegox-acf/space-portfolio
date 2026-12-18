import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  LIMIT,
  formatSizeReport,
  measureExport,
  pageScripts,
  pageType,
} from '../../scripts/check-size.ts'

// contracts/commands.md › Size check output; quality.md budget: < 150 KB Brotli for the plain view.
let out: string
const write = (path: string, body: string) => {
  mkdirSync(dirname(join(out, path)), { recursive: true })
  writeFileSync(join(out, path), body)
}
const brotli = (text: string) =>
  brotliCompressSync(Buffer.from(text), { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length
const html = (scripts: string) =>
  `<!DOCTYPE html><html><head><meta charSet="utf-8"/>${scripts}</head><body><script>inline()</script></body></html>`

beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), 'size-'))
})
afterEach(() => {
  rmSync(out, { recursive: true, force: true })
})

describe('pageScripts', () => {
  test('lists the scripts a page loads, preloads included, and skips noModule ones', () => {
    const page = html(
      '<link rel="preload" as="script" fetchPriority="low" href="/_next/static/chunks/p.js"/>' +
        '<script src="/_next/static/chunks/a.js" async=""></script>' +
        '<script src="/_next/static/chunks/legacy.js" noModule=""></script>' +
        '<script src="/_next/static/chunks/a.js" async=""></script>',
    )
    expect(pageScripts(page)).toEqual(['/_next/static/chunks/p.js', '/_next/static/chunks/a.js'])
  })
})

describe('pageScripts on unusual markup', () => {
  test('reads modulepreload, single quotes and any case; ignores data-src and text inside scripts', () => {
    const page = html(
      "<link rel='modulepreload' href='/m.js'/>" +
        '<SCRIPT SRC="/u.js"></SCRIPT>' +
        '<script data-src="/not-loaded.js">x()</script>' +
        '<script>const s = "<script src=/fake.js></script>"</script>',
    )
    expect(pageScripts(page)).toEqual(['/m.js', '/u.js'])
  })
})

describe('pageType', () => {
  test.each([
    ['index.html', 'Home'],
    ['about.html', 'Page'],
    ['dev/null.html', 'Page'],
    ['projects/project-1.html', 'Project'],
    ['experiments/experiment-1.html', 'Experiment'],
    ['extras/extra-1.html', 'Extra'],
    ['projects.html', 'Forward'],
    ['404.html', '404'],
  ])('%s is a %s page', (path, type) => expect(pageType(path)).toBe(type))
})

describe('measureExport', () => {
  test('the size is the Brotli total of the scripts each page loads', () => {
    const a = 'export const a = "' + 'hello '.repeat(500) + '"'
    const b = 'console.log(' + JSON.stringify([...Array(300).keys()]) + ')'
    write('_next/static/chunks/a.js', a)
    write('_next/static/chunks/b.js', b)
    write('_next/static/chunks/legacy.js', 'x'.repeat(10_000))
    write(
      'index.html',
      html(
        '<script src="/_next/static/chunks/a.js"></script><script src="/_next/static/chunks/b.js"></script>' +
          '<script src="/_next/static/chunks/legacy.js" noModule=""></script>',
      ),
    )
    write('about.html', html('<script src="/_next/static/chunks/a.js"></script>'))
    const pages = measureExport(out)
    expect(pages.find((p) => p.page === 'index.html')?.bytes).toBe(brotli(a) + brotli(b))
    expect(pages.find((p) => p.page === 'about.html')?.bytes).toBe(brotli(a))
  })

  test('a page that loads no scripts stops the check, because it would measure nothing', () => {
    write('index.html', html(''))
    expect(() => measureExport(out)).toThrow(/index\.html loads no scripts/)
  })

  test('a script from another site stops the check', () => {
    write('index.html', html('<script src="https://cdn.example.com/x.js"></script>'))
    expect(() => measureExport(out)).toThrow(/another site/)
  })

  test('a script the page names but the export lacks stops the check', () => {
    write('index.html', html('<script src="/_next/static/chunks/missing.js"></script>'))
    expect(() => measureExport(out)).toThrow(/missing\.js/)
  })
})

describe('formatSizeReport', () => {
  test('one line per page type with its largest page, exit code 0 under the limit', () => {
    const report = formatSizeReport([
      { page: 'index.html', type: 'Home', bytes: 120_000 },
      { page: 'projects/project-1.html', type: 'Project', bytes: 118_000 },
      { page: 'projects/project-2.html', type: 'Project', bytes: 119_500 },
    ])
    expect(report.exitCode).toBe(0)
    expect(report.text.split('\n')).toEqual([
      `Scripts (Brotli), limit ${(LIMIT / 1024).toFixed(0)} KB:`,
      '  Home        117.2 KB  index.html',
      '  Project     116.7 KB  projects/project-2.html',
    ])
  })

  test('anything over 150 KB fails, and the line says so', () => {
    const report = formatSizeReport([{ page: 'index.html', type: 'Home', bytes: LIMIT + 1 }])
    expect(report.exitCode).toBe(1)
    expect(report.text).toMatch(/Home .* index\.html .*over the limit/)
  })

  test('an export with a big script fails end to end', () => {
    write('_next/static/chunks/big.js', randomBytes(220 * 1024).toString('base64'))
    write('index.html', html('<script src="/_next/static/chunks/big.js"></script>'))
    expect(formatSizeReport(measureExport(out)).exitCode).toBe(1)
  })
})
