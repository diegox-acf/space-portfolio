import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import * as content from '../../content/index.ts'
import { HomeSections, type HomeContent } from '../../src/plain/home/sections.tsx'
import { NavLinks } from '../../src/plain/nav-links.tsx'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

// Edge case: a content type with no entries leaves no empty section and no dead header link.
const full: HomeContent = {
  profile: content.profile,
  projects: content.projects,
  experiments: content.experiments,
  roles: content.roles,
  coreStack: content.coreStack,
  extras: content.extras,
  nowItems: content.nowItems,
  devNull: content.devNull,
}

const ids = (container: HTMLElement) =>
  [...container.querySelectorAll('section[id]')].map((s) => s.id)

describe('HomeSections', () => {
  test('every type with entries has its section, with the ids from contracts/routes.md', () => {
    const { container } = render(<HomeSections content={full} />)
    expect(ids(container)).toEqual([
      'about',
      'projects',
      'experiments',
      'experience',
      'stack',
      'extras',
      'now',
      'dev-null',
      'contact',
    ])
  })

  const SECTION_ID = {
    projects: 'projects',
    experiments: 'experiments',
    extras: 'extras',
    roles: 'experience',
    nowItems: 'now',
    devNull: 'dev-null',
    coreStack: 'stack',
  } as const satisfies Partial<Record<keyof HomeContent, string>>

  test.each(Object.entries(SECTION_ID))('an empty %s leaves section #%s out', (key, id) => {
    expect(ids(render(<HomeSections content={full} />).container)).toContain(id)
    const { container } = render(<HomeSections content={{ ...full, [key]: [] }} />)
    expect(ids(container)).not.toContain(id)
    expect(ids(container)).toContain('about')
  })
})

describe('NavLinks', () => {
  test('all five links when projects and roles exist', () => {
    render(<NavLinks show={{ projects: true, experience: true }} />)
    for (const name of ['Projects', 'Experience', 'About', 'Contact', 'Map']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument()
    }
  })

  test('no projects, no Projects link; no roles, no Experience link', () => {
    render(<NavLinks show={{ projects: false, experience: false }} />)
    expect(screen.queryByRole('link', { name: 'Projects' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Experience' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Map' })).toBeInTheDocument()
  })
})
