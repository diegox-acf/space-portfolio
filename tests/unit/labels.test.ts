import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import {
  EXTRA_KINDS,
  FELL_IN,
  EXPERIMENT_KICKER,
  LINK_NAMES,
  NOW_KINDS,
  PROJECT_LINKS,
  SECTIONS,
  STACK_CATEGORIES,
  STACK_TIERS,
  extraKicker,
  lastCommit,
  roleKicker,
} from '../../src/lib/labels.ts'
import { whereIs } from '../../src/lib/where.ts'
import { buildWorld } from '../../src/universe/logic/world.ts'

// The words the cards, the pages, the hover labels and the terminal share (feature 005, research R6).
describe('where each place lives', () => {
  const world = buildWorld({ projects, experiments, extras, roles, stack })

  test('is the same text as its hover label, missions included', () => {
    expect(world.length).toBeGreaterThan(10)
    for (const place of world) expect(whereIs(place, projects), place.id).toBe(place.label)
  })

  test('reads as today', () => {
    const at = (id: string) =>
      whereIs(
        world.find((d) => d.id === id)!,
        projects,
      )
    expect(at('/about')).toBe('the sun')
    expect(at('/contact')).toBe('Earth · home')
    expect(at('/experience')).toBe('space station · in Earth orbit')
    expect(at('/stack')).toBe('satellites around Earth')
    expect(at('/now')).toBe('comet · passing through')
    expect(at('/dev/null')).toBe('black hole · far beyond the system')
    expect(at(`/projects/${projects[0]!.slug}`)).toMatch(/^The Moon · .+ mission · newest$/)
  })

  test('says nothing about a project past the missions', () => {
    expect(whereIs({ id: '/projects/nope', group: 'Projects' }, projects)).toBeUndefined()
  })
})

describe('labels', () => {
  test('kinds', () => {
    expect(EXTRA_KINDS).toEqual({
      certification: 'Certification',
      talk: 'Talk',
      'open-source': 'Open source',
      writing: 'Writing',
      award: 'Award',
      other: 'Other',
    })
    expect(NOW_KINDS).toEqual({ learning: 'Learning', building: 'Building' })
  })

  test('levels and categories of the stack, in order', () => {
    expect(STACK_TIERS.map(([, name]) => name)).toEqual(['Core', 'Regular', 'Occasional'])
    expect(STACK_CATEGORIES.map(([, name]) => name)).toEqual([
      'Languages',
      'Frontend',
      'Backend',
      'Infrastructure',
      'Data',
      'Tools',
    ])
  })

  test('sections, links and kickers', () => {
    expect(SECTIONS).toEqual({
      highlights: 'Highlights',
      instruments: 'Instruments',
      stack: 'Stack',
      links: 'Links',
      shipped: 'Shipped',
      lessons: 'Lessons',
    })
    expect(PROJECT_LINKS).toEqual([
      ['live', 'Live'],
      ['repo', 'Repository'],
      ['writeup', 'Write-up'],
    ])
    expect(LINK_NAMES).toEqual({ experiment: 'Open the experiment', extra: 'Open' })
    expect(EXPERIMENT_KICKER).toBe('Experiment · asteroid')
    expect(extraKicker('open-source')).toBe('Open source · probe')
    expect(roleKicker('Ship it')).toBe('Module · Ship it')
    expect(FELL_IN).toBe('Fell in')
    expect(lastCommit('fix later')).toBe('last commit fix later')
    expect(lastCommit(undefined)).toBeUndefined()
  })
})
