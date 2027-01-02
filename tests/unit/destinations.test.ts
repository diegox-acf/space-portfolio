import { describe, expect, test } from 'vitest'
import { experiments, extras, projects } from '../../content/index.ts'
import {
  destinationList,
  destinationPaths,
  destinations,
  isWrong,
} from '../../src/lib/destinations.ts'
import { sitePages } from '../../src/lib/site-map.ts'

// research R7, D-080: a destination's id is its plain page's path; the menu order is FR-021's.
describe('isWrong', () => {
  test('neither a place, the map nor the sky', () => {
    for (const d of destinations) expect(isWrong(d.id), d.id).toBe(false)
    for (const path of ['/system', '/sky']) expect(isWrong(path), path).toBe(false)
    for (const path of ['/nope', '/projects/nope', '/projects']) expect(isWrong(path)).toBe(true)
  })
})

describe('destinationList', () => {
  test('lists every destination in the autopilot order (FR-021)', () => {
    const groups = [...new Set(destinations.map((d) => d.group))]
    expect(groups).toEqual([
      'About',
      'Now',
      'Projects',
      'Experiments',
      'Experience',
      'Stack',
      'Extras',
      '/dev/null',
      'Contact',
    ])
  })

  test('ids are plain page paths that exist in the site map', () => {
    const pages = new Set(sitePages.map((p) => p.path))
    for (const d of destinations) expect(pages.has(d.id), d.id).toBe(true)
  })

  test('projects are newest first, with their titles as names', () => {
    const mine = destinations.filter((d) => d.group === 'Projects')
    expect(mine.map((d) => d.id)).toEqual(projects.map((p) => `/projects/${p.slug}`))
    expect(mine.map((d) => d.name)).toEqual(projects.map((p) => p.title))
  })

  test('fewer items leave no gap and no extra destination', () => {
    const list = destinationList({ projects: projects.slice(0, 2), experiments: [], extras: [] })
    expect(list.filter((d) => d.group === 'Projects')).toHaveLength(2)
    expect(list.some((d) => d.group === 'Experiments' || d.group === 'Extras')).toBe(false)
    expect(list).toHaveLength(2 + 6)
  })

  test('Planet 404 is on no list (feature 011, FR-013)', () => {
    expect(JSON.stringify(destinations)).not.toMatch(/planet|404/i)
  })

  test('the map page, colophon and home are never destinations', () => {
    for (const path of ['/', '/system', '/colophon'])
      expect(destinationPaths({ projects, experiments, extras })).not.toContain(path)
  })
})

describe('destinationPaths', () => {
  test('paths follow the list order', () => {
    expect(destinationPaths({ projects, experiments, extras })).toEqual(
      destinations.map((d) => d.id),
    )
  })

  test('the ship can go to /dev/null too (feature 006, FR-003)', () => {
    expect(destinationPaths({ projects, experiments, extras })).toContain('/dev/null')
  })
})
