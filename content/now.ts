import type { Now } from './schema.ts'

export const now: Now = {
  updatedAt: '[2026-12-17]',
  items: [
    {
      slug: 'now-1',
      title: '[Learning 1]',
      kind: 'learning',
      started: '[2026-10]',
      note: '[What and why.]',
      progress: '[Where it stands]',
    },
    {
      slug: 'now-2',
      title: '[Building 1]',
      kind: 'building',
      started: '[2026-09]',
      note: '[What and why.]',
    },
    {
      slug: 'now-3',
      title: '[Learning 2]',
      kind: 'learning',
      started: '[2026-11]',
      note: '[What and why.]',
    },
  ],
}
