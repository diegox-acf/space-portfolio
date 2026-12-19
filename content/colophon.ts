import type { Colophon } from './schema.ts'

// How this site is built. These are facts about the site, so they are real.
export const colophon: Colophon = {
  sections: [
    {
      title: 'Stack',
      items: [
        { label: 'Next.js', note: 'static export', href: 'https://nextjs.org' },
        { label: 'React', href: 'https://react.dev' },
        { label: 'TypeScript', href: 'https://www.typescriptlang.org' },
        { label: 'Tailwind CSS', href: 'https://tailwindcss.com' },
      ],
    },
    {
      title: 'Tools',
      items: [
        { label: 'Vitest', href: 'https://vitest.dev' },
        { label: 'Playwright', href: 'https://playwright.dev' },
        { label: 'Vercel', note: 'hosting', href: 'https://vercel.com' },
        { label: 'Claude', note: 'built with Claude' },
      ],
    },
    {
      title: 'Credits',
      items: [{ label: 'Type', note: 'the system fonts of your device' }],
    },
    {
      title: 'Licences',
      items: [{ label: '[Licence]', note: '[Licence note]' }],
    },
  ],
}
