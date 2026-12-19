import type { Experiment } from './schema.ts'

export const experiments: Experiment[] = [
  {
    slug: 'experiment-1',
    title: '[Experiment 1]',
    summary: '[One or two lines about it.]',
    year: '[2025]',
    stack: ['Go'],
    link: '[Repository URL]',
  },
  {
    slug: 'experiment-2',
    title: '[Experiment 2]',
    summary: '[One or two lines about it.]',
    year: '[2024]',
    stack: ['TypeScript'],
  },
  {
    slug: 'experiment-3',
    title: '[Experiment 3]',
    summary: '[One or two lines about it.]',
    year: '[2023]',
    stack: ['Docker', 'Linux'],
    link: '[Demo URL]',
  },
  {
    slug: 'experiment-4',
    title: '[Experiment 4]',
    summary: '[One or two lines about it.]',
    year: '[2022]',
    stack: ['React'],
  },
]
