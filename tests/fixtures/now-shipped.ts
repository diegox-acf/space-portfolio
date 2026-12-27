import { projects } from '../../content/projects.ts'
import type { Now } from '../../content/schema.ts'

/**
 * `content/now.ts` with two things in progress and one that shipped as the first project, whatever
 * the real content says: `vi.mock('…/content/now.ts', () => import('../fixtures/now-shipped.ts'))`.
 */
export const now: Now = {
  updatedAt: '2026-12-17',
  items: [
    {
      slug: 'still-learning',
      title: 'Still learning this',
      kind: 'learning',
      started: '2026-10',
      note: 'A note.',
      progress: 'Halfway',
    },
    {
      slug: 'came-true',
      title: 'What it was called on /now',
      kind: 'building',
      started: '2025-06',
      note: 'A note.',
      graduatedTo: projects[0]!.slug,
    },
    {
      slug: 'still-building',
      title: 'Still building this',
      kind: 'building',
      started: '2026-09',
      note: 'A note.',
    },
  ],
}
