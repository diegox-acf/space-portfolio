import type { DevNullEntry } from './schema.ts'

export const devNull: DevNullEntry[] = [
  {
    slug: 'abandoned-1',
    name: '[Abandoned project 1]',
    years: '[2021–2022]',
    whyAbandoned: '[Why it stopped.]',
    lessons: ['[Lesson 1]', '[Lesson 2]'],
    lastCommit: '[last commit message]',
  },
  {
    slug: 'abandoned-2',
    name: '[Abandoned project 2]',
    years: '[2020]',
    whyAbandoned: '[Why it stopped.]',
    lessons: ['[Lesson 1]'],
  },
  {
    slug: 'abandoned-3',
    name: '[Abandoned project 3]',
    years: '[2019–2020]',
    whyAbandoned: '[Why it stopped.]',
    lessons: ['[Lesson 1]', '[Lesson 2]', '[Lesson 3]'],
    lastCommit: '[last commit message]',
  },
]
