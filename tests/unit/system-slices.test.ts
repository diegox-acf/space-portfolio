import { afterEach, describe, expect, test, vi } from 'vitest'
import type { BufferGeometry } from 'three'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { buildSystemWorld, systemSteps } from '../../src/universe/system/assemble.ts'
import { abandon, buildInSlices } from '../../src/universe/system/slices.ts'
import { shared } from '../../src/universe/materials/toon.ts'

// Building the System in slices, so a shared link's page stays quick to answer (quality.md: INP).
const lists = { projects, experiments, extras, roles, stack }
const DATE = Date.UTC(2026, 11, 23, 12)
const never = () => false

afterEach(() => vi.restoreAllMocks())

describe('building in slices', () => {
  test('makes the same System as building it at once', async () => {
    const names = (root: { children: { name: string }[] }) => root.children.map((c) => c.name)
    const whole = buildSystemWorld(lists, 'high', DATE)
    const expected = names(whole.root)
    whole.dispose()
    const world = await buildInSlices(systemSteps(lists, 'high', DATE), never)
    expect(names(world!.root)).toEqual(expected)
    world!.dispose()
  })

  test('lets other work through between the slices', async () => {
    let breaks = 0
    const count = setInterval(() => breaks++, 0)
    const world = await buildInSlices(systemSteps(lists, 'low', DATE), never)
    clearInterval(count)
    expect(breaks).toBeGreaterThan(2)
    world!.dispose()
  })

  test('left halfway, it stops and frees what it made', async () => {
    const steps = systemSteps(lists, 'low', DATE)
    steps.next()
    steps.next()
    const seen: BufferGeometry[] = []
    const kept = shared('ball:big', () => {
      throw new Error('the planets are not built yet')
    }) as unknown as BufferGeometry
    kept.addEventListener('dispose', () => seen.push(kept))
    abandon(steps)
    expect(seen).toContain(kept)
    expect(steps.next().done).toBe(true)
    expect(await buildInSlices(systemSteps(lists, 'low', DATE), () => true)).toBeNull()
  })
})
