import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { copyBenchmarks, installedVersion } from '../../scripts/copy-gpu-benchmarks.ts'
import { BENCHMARKS_URL, DETECT_GPU_VERSION } from '../../src/universe/gpu-benchmarks.ts'

// contracts/commands.md: check content → copy GPU benchmarks → next build → finalize.
const dirs: string[] = []
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'gpu-bench-'))
  dirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('copy-gpu-benchmarks', () => {
  test('copies every benchmark JSON into public/gpu-benchmarks/<version>/', () => {
    const from = temp()
    const publicDir = temp()
    writeFileSync(join(from, 'd-nvidia.json'), '[1]')
    writeFileSync(join(from, 'm-adreno.json'), '[2]')
    writeFileSync(join(from, 'README.md'), 'not data')
    const target = copyBenchmarks({ from, publicDir, version: '9.9.9' })
    expect(target).toBe(join(publicDir, 'gpu-benchmarks', '9.9.9'))
    expect(readdirSync(target).sort()).toEqual(['d-nvidia.json', 'm-adreno.json'])
    expect(readFileSync(join(target, 'd-nvidia.json'), 'utf8')).toBe('[1]')
  })

  test('removes older versions, so only the installed one is served', () => {
    const from = temp()
    const publicDir = temp()
    writeFileSync(join(from, 'd-amd.json'), '[]')
    mkdirSync(join(publicDir, 'gpu-benchmarks', '1.0.0'), { recursive: true })
    copyBenchmarks({ from, publicDir, version: '2.0.0' })
    expect(readdirSync(join(publicDir, 'gpu-benchmarks'))).toEqual(['2.0.0'])
  })

  test('fails when there is no benchmark data to copy', () => {
    expect(() => copyBenchmarks({ from: temp(), publicDir: temp(), version: '1.0.0' })).toThrow(
      /no benchmark/i,
    )
  })

  test('the site asks for the installed detect-gpu version (D-062)', () => {
    expect(DETECT_GPU_VERSION).toBe(installedVersion())
    expect(BENCHMARKS_URL).toBe(`/gpu-benchmarks/${installedVersion()}`)
  })
})
