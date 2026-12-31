import type { Extra } from './schema.ts'

export const extras: Extra[] = [
  {
    slug: 'extra-1',
    kind: 'certification',
    title: '[Certification]',
    issuer: '[Issuer]',
    date: '[2025-02]',
    link: '[Credential URL]',
    summary: '[What it covers.]',
  },
  {
    slug: 'extra-2',
    kind: 'talk',
    title: '[Talk title]',
    issuer: '[Venue]',
    date: '[2024-09]',
    summary: '[What the talk was about.]',
  },
  {
    slug: 'extra-3',
    kind: 'open-source',
    title: '[Open-source contribution]',
    issuer: '[Project]',
    date: '[2024-01]',
    link: '[Pull request URL]',
    summary: '[What changed.]',
  },
  {
    slug: 'extra-4',
    kind: 'writing',
    title: '[Article title]',
    issuer: '[Publication]',
    date: '[2023-06]',
    link: '[Article URL]',
    summary: '[What it argues.]',
    signal: true,
  },
]
