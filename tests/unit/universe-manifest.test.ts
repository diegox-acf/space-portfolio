import { cpSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  UNIVERSE_MARKER,
  findUniverseFiles,
  writeUniverseManifest,
} from '../../scripts/finalize-export.ts'

// research.md R5; contracts/commands.md › Finalize step. The fixtures copy the shape of a real
// Turbopack export: the loader chunk holds the list of chunks its import() loads.
const FIXTURE = 'tests/fixtures/universe'
const CHUNKS = '_next/static/chunks'
const NOT_FOUND =
  'Finalize: universe chunks not found (marker "sp:universe-entry"). The loading ring would have no real progress.'

let out: string
beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), 'manifest-'))
  cpSync(FIXTURE, out, { recursive: true })
})
afterEach(() => {
  rmSync(out, { recursive: true, force: true })
})

const size = (name: string) => statSync(join(out, CHUNKS, name)).size

describe('findUniverseFiles', () => {
  test('lists every chunk the universe import loads, with its raw size', () => {
    const manifest = findUniverseFiles(out)
    expect(manifest.files).toEqual([
      { path: `/${CHUNKS}/1sched0ler.js`, bytes: size('1sched0ler.js') },
      { path: `/${CHUNKS}/0uni1ver2se.js`, bytes: size('0uni1ver2se.js') },
    ])
    expect(manifest.bytes).toBe(size('1sched0ler.js') + size('0uni1ver2se.js'))
  })

  test('leaves out chunks the home page already loads on first paint', () => {
    const paths = findUniverseFiles(out).files.map((file) => file.path)
    expect(paths).not.toContain(`/${CHUNKS}/4tok5ens.js`)
  })

  test('without a home page, every listed chunk counts', () => {
    rmSync(join(out, 'index.html'))
    const paths = findUniverseFiles(out).files.map((file) => file.path)
    expect(paths).toContain(`/${CHUNKS}/4tok5ens.js`)
  })

  test('ignores chunk lists that do not include the universe entry', () => {
    const paths = findUniverseFiles(out).files.map((file) => file.path)
    expect(paths).not.toContain(`/${CHUNKS}/5det6ectgpu.js`)
  })

  test('stops the build when no chunk holds the marker', () => {
    writeFileSync(join(out, CHUNKS, '0uni1ver2se.js'), 'class WebGLRenderer{}')
    expect(() => findUniverseFiles(out)).toThrow(NOT_FOUND)
  })

  test('stops the build when no chunk list includes the universe entry', () => {
    writeFileSync(join(out, CHUNKS, '2loa1der.js'), 'a.v(()=>import("x"))')
    expect(() => findUniverseFiles(out)).toThrow(NOT_FOUND)
  })

  test('stops the build when a listed chunk is missing from the export', () => {
    rmSync(join(out, CHUNKS, '1sched0ler.js'))
    expect(() => findUniverseFiles(out)).toThrow(/1sched0ler\.js/)
  })
})

describe('writeUniverseManifest', () => {
  test('writes universe/files.json in the contract shape', () => {
    const written = writeUniverseManifest(out)
    const file = JSON.parse(readFileSync(join(out, 'universe', 'files.json'), 'utf8')) as unknown
    expect(file).toEqual(written)
    expect(Object.keys(written).sort()).toEqual(['bytes', 'files'])
  })
})

test('the build looks for the same marker the universe entry exports', () => {
  const entry = readFileSync('src/universe/universe.tsx', 'utf8')
  expect(entry).toContain(`export const UNIVERSE_MARKER = '${UNIVERSE_MARKER}'`)
})
