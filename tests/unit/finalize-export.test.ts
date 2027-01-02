import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { finalizeExport, saveNotFound } from '../../scripts/finalize-export.ts'

// A small copy of what `next build` writes on Windows (research R8).
const FIXTURE = 'tests/fixtures/export'
let out: string

beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), 'export-'))
  cpSync(FIXTURE, out, { recursive: true })
})
afterEach(() => {
  rmSync(out, { recursive: true, force: true })
})

const has = (path: string) => existsSync(join(out, path))

describe('prefetch file names (Windows export)', () => {
  test('a nested prefetch file gets the flat name Linux builds use', () => {
    finalizeExport(out)
    expect(has('about/__next.about.__PAGE__.txt')).toBe(true)
    expect(has('dev/null/__next.dev.null.__PAGE__.txt')).toBe(true)
    expect(has('projects/project-1/__next.projects.$d$slug.__PAGE__.txt')).toBe(true)
  })

  test('the file keeps its content and the empty folders are removed', () => {
    finalizeExport(out)
    expect(readFileSync(join(out, 'about/__next.about.__PAGE__.txt'), 'utf8')).toBe(
      'fixture about/__next.about/__PAGE__.txt\n',
    )
    expect(has('about/__next.about')).toBe(false)
    expect(has('dev/null/__next.dev')).toBe(false)
  })

  test('names that are already flat are left alone, so Linux builds are unchanged', () => {
    finalizeExport(out)
    expect(has('__next.__PAGE__.txt')).toBe(true)
    expect(has('about/__next._tree.txt')).toBe(true)
  })

  test('running it twice changes nothing more', () => {
    finalizeExport(out)
    expect(finalizeExport(out)).toEqual({ renamed: 0, removed: [] })
  })
})

describe('empty routes', () => {
  test('the _none fallback of an empty content type is deleted', () => {
    const { removed } = finalizeExport(out)
    expect(has('extras/_none.html')).toBe(false)
    expect(has('extras/_none.txt')).toBe(false)
    expect(has('extras/_none')).toBe(false)
    expect(removed).toContain('extras/_none.html')
  })

  test('the _not-found output is deleted, and 404.html stays', () => {
    finalizeExport(out)
    expect(has('_not-found.html')).toBe(false)
    expect(has('_not-found.txt')).toBe(false)
    expect(has('_not-found')).toBe(false)
    expect(has('404.html')).toBe(true)
  })

  test('real pages stay', () => {
    finalizeExport(out)
    for (const page of ['index.html', 'about.html', 'dev/null.html', 'projects/project-1.html']) {
      expect(has(page)).toBe(true)
    }
  })
})

describe('the 404 page (feature 011, research R8)', () => {
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(out, path)), { recursive: true })
    writeFileSync(join(out, path), text)
  }

  test('the lost route becomes 404.html, and nothing of its own address is left', () => {
    write('lost.html', '<main data-lost>an ordinary page</main>')
    write('lost.txt', 'data')
    write('lost/__next._tree.txt', 'tree')
    write('lost/__next.lost/__PAGE__.txt', 'page')
    saveNotFound(out)
    expect(readFileSync(join(out, '404.html'), 'utf8')).toBe(
      '<main data-lost>an ordinary page</main>',
    )
    for (const path of ['lost.html', 'lost.txt', 'lost']) expect(has(path), path).toBe(false)
  })

  test('without it the build stops: the flight would end at the next link', () => {
    expect(() => saveNotFound(out)).toThrow(/lost\.html/)
  })
})
