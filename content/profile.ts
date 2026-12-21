import type { Profile } from './schema.ts'

// Real: the full name and the nickname. Everything else is a placeholder (FR-022).
export const profile: Profile = {
  fullName: 'Diego Adrian Charca Flores',
  nickname: 'Diegox',
  // The lead is real (D-065); Diego writes the phrases later.
  tagline: {
    lead: 'Software developer',
    phrases: [
      '[builds systems from cloud to pixels]',
      '[Java & Spring backends]',
      '[React & Next.js frontends]',
      '[AWS infrastructure as code]',
    ],
  },
  bio: '[Short bio: who Diego is, what he builds and what he is curious about.]',
  location: '[City, Country]',
  careerStartYear: '[YEAR]',
  links: [
    { label: 'Email', href: '[Email address]', kind: 'email' },
    { label: 'GitHub', href: '[GitHub URL]', kind: 'github' },
    { label: 'LinkedIn', href: '[LinkedIn URL]', kind: 'linkedin' },
  ],
}
