import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { brotliCompressSync, constants } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  CURSOR_LIMIT,
  HERO_LIMIT,
  LIMIT,
  SYSTEM_ONLY,
  TERMINAL_LIMIT,
  WORLD_LIMIT,
  firstLoad3d,
  formatSizeReport,
  measureCursor,
  measureExport,
  measureHero,
  measureSystem,
  measureTerminal,
  misplacedSystem,
  pageScripts,
  pageType,
  strayCode,
  measureSky,
  measureSound,
  SKY_LIMIT,
  SOUND_LIMIT,
  STARS_LIMIT,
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

// Feature 002, contracts/commands.md › pnpm check:size: the hero budget and the first-load guard.
const universe = (files: Record<string, string>) => {
  for (const [path, body] of Object.entries(files)) write(path, body)
  const listed = Object.keys(files).filter((path) => path.startsWith('_next/'))
  write(
    'universe/files.json',
    JSON.stringify({ files: listed.map((path) => ({ path: `/${path}`, bytes: 1 })), bytes: 1 }),
  )
}

describe('firstLoad3d', () => {
  test('finds 3D code in a script a page loads on first paint', () => {
    write('_next/static/chunks/plain.js', 'export const page = 1')
    write('_next/static/chunks/three.js', 'class WebGLRenderer {}')
    write('index.html', html('<script src="/_next/static/chunks/plain.js"></script>'))
    write(
      'about.html',
      html(
        '<script src="/_next/static/chunks/plain.js"></script><script src="/_next/static/chunks/three.js"></script>',
      ),
    )
    expect(firstLoad3d(out)).toEqual([
      { page: 'about.html', script: '/_next/static/chunks/three.js' },
    ])
  })

  test('3D code that only the universe import loads is fine', () => {
    write('_next/static/chunks/plain.js', 'import("./three.js")')
    write('_next/static/chunks/three.js', 'class WebGLRenderer {}')
    write('index.html', html('<script src="/_next/static/chunks/plain.js"></script>'))
    expect(firstLoad3d(out)).toEqual([])
  })
})

describe('measureHero', () => {
  test('the Brotli size of the universe chunks plus the largest GPU benchmark file', () => {
    const scene = 'class WebGLRenderer {}' + 'mesh '.repeat(2000)
    const scheduler = 'function schedule(){}' + JSON.stringify([...Array(400).keys()])
    universe({
      '_next/static/chunks/scene.js': scene,
      '_next/static/chunks/scheduler.js': scheduler,
    })
    const small = JSON.stringify(['gpu', 1])
    const large = JSON.stringify([...Array(900).keys()].map((n) => ['gpu ' + n, n * 7]))
    write('gpu-benchmarks/5.0.70/d-small.json', small)
    write('gpu-benchmarks/5.0.70/m-large.json', large)
    expect(measureHero(out)).toEqual({
      bytes: brotli(scene) + brotli(scheduler) + brotli(large),
      chunks: brotli(scene) + brotli(scheduler),
      benchmark: brotli(large),
    })
  })

  test('stops when the build wrote no universe/files.json', () => {
    expect(() => measureHero(out)).toThrow(/universe\/files\.json/)
  })

  test('stops when the file list is empty or not a list, instead of passing at 0 bytes', () => {
    write('gpu-benchmarks/5.0.70/d-small.json', '[]')
    write('universe/files.json', JSON.stringify({ files: [], bytes: 0 }))
    expect(() => measureHero(out)).toThrow(/lists no files/)
    write('universe/files.json', JSON.stringify({ files: 'nope' }))
    expect(() => measureHero(out)).toThrow(/not a file list/)
  })

  test('stops when the GPU benchmark data is missing from the export', () => {
    universe({ '_next/static/chunks/scene.js': 'class WebGLRenderer {}' })
    expect(() => measureHero(out)).toThrow(/gpu-benchmarks/)
  })
})

describe('formatSizeReport with the hero and the first-load guard', () => {
  const pages = [{ page: 'index.html', type: 'Home', bytes: 120_000 }]

  test('prints the hero and first-load lines after the page lines', () => {
    const report = formatSizeReport(pages, {
      hero: { bytes: 274_944, chunks: 263_987, benchmark: 10_957 },
      firstLoad3d: [],
    })
    expect(report.exitCode).toBe(0)
    expect(report.text.split('\n').slice(-2)).toEqual([
      'Hero: 268.5 KB (Brotli) of 280 KB · universe chunks 257.8 KB + largest GPU benchmark 10.7 KB',
      'First load: no 3D code on any page',
    ])
  })

  test('3D code in a first load fails and names the page and script', () => {
    const report = formatSizeReport(pages, {
      hero: { bytes: 1000, chunks: 900, benchmark: 100 },
      firstLoad3d: [{ page: 'about.html', script: '/_next/static/chunks/three.js' }],
    })
    expect(report.exitCode).toBe(1)
    expect(report.text).toContain(
      'First load: 3D code found in about.html (/_next/static/chunks/three.js)',
    )
  })

  test('a hero over 280 KB fails (D-184)', () => {
    const bytes = HERO_LIMIT + 50 * 1024
    const report = formatSizeReport(pages, {
      hero: { bytes, chunks: bytes - 1024, benchmark: 1024 },
      firstLoad3d: [],
    })
    expect(report.exitCode).toBe(1)
    expect(report.text).toContain('Hero: 330.0 KB is over 280 KB')
  })
})

// Feature 003, contracts/commands.md › pnpm check:size: the whole world and the System's place.
const withSystem = (hero: Record<string, string>, system: Record<string, string>) => {
  for (const [path, body] of Object.entries({ ...hero, ...system })) write(path, body)
  const list = (files: Record<string, string>) =>
    Object.keys(files).map((path) => ({ path: `/${path}`, bytes: 1 }))
  write(
    'universe/files.json',
    JSON.stringify({ files: list(hero), bytes: 1, system: { files: list(system), bytes: 1 } }),
  )
}

describe('measureSystem', () => {
  test('the Brotli size of the System chunks', () => {
    const flight = 'function stepFlight(){}' + 'orbit '.repeat(900)
    withSystem(
      { '_next/static/chunks/scene.js': 'class WebGLRenderer {}' },
      { '_next/static/chunks/system.js': flight },
    )
    expect(measureSystem(out)).toBe(brotli(flight))
  })

  test('stops when universe/files.json has no system group', () => {
    universe({ '_next/static/chunks/scene.js': 'class WebGLRenderer {}' })
    expect(() => measureSystem(out)).toThrow(/system group/)
  })
})

describe('misplacedSystem', () => {
  test("finds a System chunk in the hero's list and in a page's first load", () => {
    withSystem(
      { '_next/static/chunks/scene.js': 'x', '_next/static/chunks/system.js': 'y' },
      { '_next/static/chunks/system.js': 'y' },
    )
    write('about.html', html('<script src="/_next/static/chunks/system.js"></script>'))
    expect(misplacedSystem(out)).toEqual({
      inHero: ['/_next/static/chunks/system.js'],
      firstLoad: [{ page: 'about.html', script: '/_next/static/chunks/system.js' }],
    })
  })

  test('nothing misplaced in a clean export', () => {
    withSystem({ '_next/static/chunks/scene.js': 'x' }, { '_next/static/chunks/system.js': 'y' })
    write('index.html', html('<script src="/_next/static/chunks/plain.js"></script>'))
    write('_next/static/chunks/plain.js', 'export const page = 1')
    expect(misplacedSystem(out)).toEqual({ inHero: [], firstLoad: [] })
  })
})

describe('formatSizeReport with the whole world', () => {
  const pages = [{ page: 'index.html', type: 'Home', bytes: 120_000 }]
  const hero = { bytes: 253_542, chunks: 242_585, benchmark: 10_957 }
  const clean = { bytes: 41_472, inHero: [], firstLoad: [] }

  test('prints the whole-world line between the hero and first-load lines', () => {
    const report = formatSizeReport(pages, { hero, firstLoad3d: [], system: clean })
    expect(report.exitCode).toBe(0)
    expect(report.text.split('\n').slice(-3)).toEqual([
      'Hero: 247.6 KB (Brotli) of 280 KB · universe chunks 236.9 KB + largest GPU benchmark 10.7 KB',
      'Whole world: 288.1 KB (Brotli) of 4 MB · hero 247.6 KB + system 40.5 KB',
      'First load: no 3D code on any page',
    ])
  })

  test('a whole world over 4 MB fails', () => {
    const report = formatSizeReport(pages, {
      hero,
      firstLoad3d: [],
      system: { ...clean, bytes: WORLD_LIMIT },
    })
    expect(report.exitCode).toBe(1)
    expect(report.text).toMatch(/^Whole world: \d+\.\d KB is over 4 MB$/m)
  })

  test("a System chunk in the hero's list fails and names it", () => {
    const report = formatSizeReport(pages, {
      hero,
      firstLoad3d: [],
      system: { ...clean, inHero: ['/_next/static/chunks/system.js'] },
    })
    expect(report.exitCode).toBe(1)
    expect(report.text).toContain(
      "Hero: the system chunk /_next/static/chunks/system.js is in the hero's files",
    )
  })

  test("a System chunk in a page's first load fails and names it", () => {
    const report = formatSizeReport(pages, {
      hero,
      firstLoad3d: [],
      system: {
        ...clean,
        firstLoad: [{ page: 'about.html', script: '/_next/static/chunks/system.js' }],
      },
    })
    expect(report.exitCode).toBe(1)
    expect(report.text).toContain(
      'First load: system chunk /_next/static/chunks/system.js in about.html',
    )
  })
})

// Feature 004, contracts/commands.md › pnpm check:size: Markdown and the land map stay in the System.
describe('strayCode', () => {
  const [markdown, land] = SYSTEM_ONLY

  test("finds each in the hero's files and in a page's first load", () => {
    withSystem(
      { '_next/static/chunks/scene.js': `x("${land.sign}")` },
      { '_next/static/chunks/system.js': `y("${land.sign}", "${markdown.sign}")` },
    )
    write('_next/static/chunks/page.js', `z("${markdown.sign}")`)
    write('about.html', html('<script src="/_next/static/chunks/page.js"></script>'))
    expect(strayCode(out)).toEqual([
      { what: 'the land map', script: '/_next/static/chunks/scene.js' },
      { what: 'Markdown code', script: '/_next/static/chunks/page.js', page: 'about.html' },
    ])
  })

  test('the System itself may carry both', () => {
    withSystem(
      { '_next/static/chunks/scene.js': 'x' },
      { '_next/static/chunks/system.js': `y("${land.sign}", "${markdown.sign}")` },
    )
    expect(strayCode(out)).toEqual([])
  })

  test('the report fails and names what and where', () => {
    const report = formatSizeReport([{ page: 'index.html', type: 'Home', bytes: 1000 }], {
      hero: { bytes: 1000, chunks: 900, benchmark: 100 },
      firstLoad3d: [],
      stray: [
        { what: 'the land map', script: '/a.js' },
        { what: 'Markdown code', script: '/b.js', page: 'about.html' },
      ],
    })
    expect(report.exitCode).toBe(1)
    expect(report.text).toContain("Hero: the land map is in the hero's files (/a.js)")
    expect(report.text).toContain('First load: Markdown code found in about.html (/b.js)')
  })
})

// Feature 005, contracts/commands.md › pnpm check:size: the terminal's own line.
describe('the terminal', () => {
  const chunk = (name: string) => `_next/static/chunks/${name}`
  const code = 'let m="sp:terminal-entry";' + 'cat '.repeat(300)
  const styles = '.terminal-console{color:red}@font-face{src:url(../media/vt323.ab.woff2)}'
  const font = 'wOF2' + 'glyph'.repeat(200)
  const page = (more = '') =>
    html(
      `<link rel="stylesheet" href="/${chunk('site.css')}"/><script src="/${chunk('site.js')}"></script>${more}`,
    )
  beforeEach(() => {
    write(chunk('terminal.js'), code)
    write(chunk('terminal.css'), styles)
    write('_next/static/media/vt323.ab.woff2', font)
    // The host asks for them, together with a chunk that every page has already.
    const list = ['site.js', 'terminal.js', 'terminal.css'].map((n) => `"static/chunks/${n}"`)
    write(chunk('site.js'), `load([${list.join(',')}])`)
    write(chunk('site.css'), 'body{margin:0}')
    withSystem({ [chunk('scene.js')]: 'x' }, { [chunk('system.js')]: 'y' })
    write('index.html', page())
    write('about.html', page())
  })

  test('its code, styles and font, without what every page has', () => {
    expect(measureTerminal(out)).toEqual({
      code: brotli(code),
      styles: brotli(styles),
      font: brotli(font),
      upFront: [],
      heavy: [],
    })
  })

  test('in a first load (script, style or preloaded font), or in the universe list, it is found', () => {
    write('about.html', page(`<script src="/${chunk('terminal.js')}"></script>`))
    write('contact.html', page(`<link rel="stylesheet" href="/${chunk('terminal.css')}"/>`))
    const media = '/_next/static/media/vt323.ab.woff2'
    write('now.html', page(`<link rel="preload" as="font" href="${media}"/>`))
    withSystem(
      { [chunk('scene.js')]: 'x', [chunk('terminal.js')]: code },
      { [chunk('system.js')]: 'y' },
    )
    expect(measureTerminal(out).upFront).toEqual([
      { page: 'about.html', file: `/${chunk('terminal.js')}` },
      { page: 'contact.html', file: `/${chunk('terminal.css')}` },
      { page: 'now.html', file: media },
      { page: 'universe/files.json', file: `/${chunk('terminal.js')}` },
    ])
  })

  test('3D code or the Markdown library in it is found', () => {
    write(chunk('terminal.js'), `${code} WebGLRenderer ${SYSTEM_ONLY[0].sign}`)
    expect(measureTerminal(out).heavy.map(({ what }) => what)).toEqual(['3D code', 'Markdown code'])
  })

  test('stops when its files cannot be found', () => {
    write(chunk('terminal.js'), 'let m="something else"')
    expect(() => measureTerminal(out)).toThrow(/Terminal: .*sp:terminal-entry/)
  })

  const report = (terminal: Partial<ReturnType<typeof measureTerminal>>) =>
    formatSizeReport([{ page: 'index.html', type: 'Home', bytes: 1000 }], {
      hero: { bytes: 1000, chunks: 900, benchmark: 100 },
      firstLoad3d: [],
      terminal: { code: 20_070, styles: 3789, font: 18_330, upFront: [], heavy: [], ...terminal },
    })

  test('prints its line', () => {
    expect(report({}).exitCode).toBe(0)
    expect(report({}).text).toContain(
      'Terminal: 41.2 KB (Brotli) of 60 KB · code 19.6 KB + styles 3.7 KB + font 17.9 KB',
    )
  })

  test('over 60 KB, up front, or with heavy code, it fails and says why', () => {
    const over = report({ code: TERMINAL_LIMIT })
    expect(over.exitCode).toBe(1)
    expect(over.text).toMatch(/^Terminal: 81\.6 KB is over 60 KB$/m)
    const early = report({ upFront: [{ page: 'about.html', file: '/t.js' }] })
    expect(early.exitCode).toBe(1)
    expect(early.text).toContain("First load: the terminal's /t.js is in about.html")
    const heavy = report({ heavy: [{ what: '3D code', file: '/t.js' }] })
    expect(heavy.exitCode).toBe(1)
    expect(heavy.text).toContain('Terminal: 3D code found in /t.js')
  })
})

describe('the ship cursor (feature 008, D-134)', () => {
  const chunk = (name: string) => `_next/static/chunks/${name}`
  const code = 'layer.className="ship-cursor";let a=1'
  const styles = '.ship-cursor{position:fixed}'
  const shapes = 'let rocket="M0 0"'
  const files = (hero: string[]) =>
    write(
      'universe/files.json',
      JSON.stringify({
        files: hero.map((name) => ({ path: `/${chunk(name)}`, bytes: 1 })),
        bytes: 1,
        system: { files: [{ path: `/${chunk('system.js')}`, bytes: 1 }], bytes: 1 },
      }),
    )
  const base = `<script src="/${chunk('base.js')}"></script>`
  beforeEach(() => {
    write(
      chunk('base.js'),
      'load(["static/chunks/base.js","static/chunks/shapes.js","static/chunks/cursor.css","static/chunks/cursor.js"])',
    )
    write(chunk('cursor.js'), code)
    write(chunk('cursor.css'), styles)
    write(chunk('shapes.js'), shapes)
    write(chunk('system.js'), 'y')
    write(chunk('scene.js'), 'x')
    write('about.html', html(base))
    write('contact.html', html(base))
    // The warp draws the same rocket, so its shapes may be in the universe's list.
    files(['scene.js', 'shapes.js'])
  })

  test('measures its code, the shared shapes and its styles, but not what every page has', () =>
    expect(measureCursor(out)).toEqual({
      code: brotli(code) + brotli(shapes),
      styles: brotli(styles),
      upFront: [],
      heavy: [],
    }))

  test('in a first load, or in the universe list, it is found', () => {
    write('about.html', html(`${base}<script src="/${chunk('cursor.js')}"></script>`))
    write('contact.html', html(`${base}<link rel="stylesheet" href="/${chunk('cursor.css')}"/>`))
    files(['scene.js', 'cursor.js'])
    expect(measureCursor(out).upFront).toEqual([
      { page: 'about.html', file: `/${chunk('cursor.js')}` },
      { page: 'contact.html', file: `/${chunk('cursor.css')}` },
      { page: 'universe/files.json', file: `/${chunk('cursor.js')}` },
    ])
  })

  test('3D code in it is found', () => {
    write(chunk('shapes.js'), 'new WebGLRenderer')
    expect(measureCursor(out).heavy).toEqual([`/${chunk('shapes.js')}`])
  })

  test('stops when its files cannot be found', () => {
    write(chunk('cursor.js'), 'let m="something else"')
    expect(() => measureCursor(out)).toThrow(/Ship cursor: .*ship-cursor/)
  })

  const report = (cursor: Partial<ReturnType<typeof measureCursor>>) =>
    formatSizeReport([{ page: 'index.html', type: 'Home', bytes: 1000 }], {
      hero: { bytes: 1000, chunks: 900, benchmark: 100 },
      firstLoad3d: [],
      cursor: { code: 4096, styles: 512, upFront: [], heavy: [], ...cursor },
    })

  test('prints its line', () => {
    expect(report({}).exitCode).toBe(0)
    expect(report({}).text).toContain(
      'Ship cursor: 4.5 KB (Brotli) of 8 KB · code 4.0 KB + styles 0.5 KB',
    )
  })

  test('over 8 KB, up front, or with 3D code, it fails and says why', () => {
    const over = report({ code: CURSOR_LIMIT })
    expect(over.exitCode).toBe(1)
    expect(over.text).toMatch(/^Ship cursor: 8\.5 KB is over 8 KB$/m)
    const early = report({ upFront: [{ page: 'about.html', file: '/c.js' }] })
    expect(early.exitCode).toBe(1)
    expect(early.text).toContain("First load: the ship cursor's /c.js is in about.html")
    const heavy = report({ heavy: ['/c.js'] })
    expect(heavy.exitCode).toBe(1)
    expect(heavy.text).toContain('Ship cursor: 3D code found in /c.js')
  })
})

describe('tonight’s sky (feature 009, contracts/files.md › Sizes)', () => {
  const chunk = (name: string) => `_next/static/chunks/${name}`
  const packed = `sp:sky-stars|${'AbC4'.repeat(300)}`
  const screen = 'let m="sp:sky-screen";' + 'draw '.repeat(300)
  const stars = `let s="${packed}";`
  const tonight = 'let m="sp:sky-tonight";' + 'moon '.repeat(300)
  const page = (more = '') => html(`<script src="/${chunk('site.js')}"></script>${more}`)
  const files = { [chunk('scene.js')]: 'x', [chunk('shared.js')]: 'three' }
  beforeEach(() => {
    write(chunk('screen.js'), screen)
    write(chunk('stars.js'), stars)
    write(chunk('tonight.js'), tonight)
    write(chunk('planets.js'), 'planets '.repeat(50))
    const list = (...names: string[]) =>
      `load([${names.map((name) => `"static/chunks/${name}"`).join(',')}])`
    write(
      chunk('site.js'),
      list('tonight.js', 'planets.js') +
        list('shared.js', 'screen.js', 'stars.js', 'tonight.js', 'planets.js'),
    )
    // The System has the planets too.
    withSystem(files, { [chunk('planets.js')]: 'planets '.repeat(50) })
    write('index.html', page())
    write('about.html', page())
  })

  test('its files once each, without what the hero has', () => {
    const planets = brotli('planets '.repeat(50))
    expect(measureSky(out)).toEqual({
      bytes: brotli(screen) + brotli(stars) + brotli(tonight) + planets,
      stars: brotli(packed),
      upFront: [],
    })
  })

  test('in a first load, or in the universe list, it is found; the shared planets may be there', () => {
    write('sky.html', page(`<script src="/${chunk('tonight.js')}"></script>`))
    withSystem({ ...files, [chunk('stars.js')]: stars }, { [chunk('planets.js')]: 'planets' })
    expect(measureSky(out).upFront).toEqual([
      { page: 'sky.html', file: `/${chunk('tonight.js')}` },
      { page: 'universe/files.json', file: `/${chunk('stars.js')}` },
    ])
  })

  test('stops when a part of it cannot be found', () => {
    write(chunk('stars.js'), 'let m="something else"')
    expect(() => measureSky(out)).toThrow(/Sky: .*sp:sky-stars/)
  })

  const report = (sky: Partial<ReturnType<typeof measureSky>>) =>
    formatSizeReport([{ page: 'index.html', type: 'Home', bytes: 1000 }], {
      hero: { bytes: 1000, chunks: 900, benchmark: 100 },
      firstLoad3d: [],
      sky: { bytes: 53_248, stars: 24_166, upFront: [], ...sky },
    })

  test('prints its line, and fails over a limit or up front', () => {
    expect(report({}).exitCode).toBe(0)
    expect(report({}).text).toContain('Sky: 52.0 KB (Brotli) of 120 KB · stars 23.6 KB of 60 KB')
    expect(report({ bytes: SKY_LIMIT + 1 }).exitCode).toBe(1)
    expect(report({ stars: STARS_LIMIT + 1 }).exitCode).toBe(1)
    const early = report({ upFront: [{ page: 'about.html', file: '/s.js' }] })
    expect(early.exitCode).toBe(1)
    expect(early.text).toContain("First load: the sky's /s.js is in about.html")
  })
})

describe('the sounds (feature 010, D-148)', () => {
  const chunk = (name: string) => `_next/static/chunks/${name}`
  const code = 'let l=c.createDynamicsCompressor();' + 'tone '.repeat(200)
  const page = (more = '') => html(`<script src="/${chunk('site.js')}"></script>${more}`)
  beforeEach(() => {
    write(chunk('sound.js'), code)
    write(chunk('levels.js'), 'levels')
    write(chunk('store.js'), 'store')
    write(
      chunk('site.js'),
      'load(["static/chunks/site.js","static/chunks/store.js","static/chunks/levels.js","static/chunks/sound.js"])',
    )
    withSystem({ [chunk('store.js')]: 'store' }, { [chunk('system.js')]: 'y' })
    write('index.html', page())
    write('about.html', page())
  })

  test('its files, without what every page and the hero have', () =>
    expect(measureSound(out)).toEqual({ bytes: brotli(code) + brotli('levels'), upFront: [] }))

  test('in a first load, or in either list of the universe, it is found', () => {
    write('about.html', page(`<script src="/${chunk('sound.js')}"></script>`))
    withSystem({ [chunk('store.js')]: 'store' }, { [chunk('sound.js')]: code })
    expect(measureSound(out).upFront).toEqual([
      { page: 'about.html', file: `/${chunk('sound.js')}` },
      { page: 'universe/files.json', file: `/${chunk('sound.js')}` },
    ])
  })

  test('stops when its file cannot be found', () => {
    write(chunk('sound.js'), 'let m="something else"')
    expect(() => measureSound(out)).toThrow(/Sound: .*createDynamicsCompressor/)
  })

  const report = (sound: ReturnType<typeof measureSound>) =>
    formatSizeReport([{ page: 'index.html', type: 'Home', bytes: 1000 }], {
      hero: { bytes: 1000, chunks: 900, benchmark: 100 },
      firstLoad3d: [],
      sound,
    })

  test('prints its line, and fails over 10 KB or up front', () => {
    const fine = report({ bytes: 5120, upFront: [] })
    expect(fine.exitCode).toBe(0)
    expect(fine.text).toContain('Sound: 5.0 KB (Brotli) of 10 KB')
    const over = report({ bytes: SOUND_LIMIT + 512, upFront: [] })
    expect(over.exitCode).toBe(1)
    expect(over.text).toMatch(/^Sound: 10\.5 KB is over 10 KB$/m)
    const early = report({ bytes: 5120, upFront: [{ page: 'about.html', file: '/s.js' }] })
    expect(early.exitCode).toBe(1)
    expect(early.text).toContain("First load: the sounds' /s.js is in about.html")
  })
})
