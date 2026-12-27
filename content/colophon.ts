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
      title: 'Solar system',
      items: [
        {
          label: 'Real',
          note: 'the planets, Pluto and the Moon start where they are today, in their true order, with true orbit shapes, tilts and size ranking',
        },
        {
          label: 'Distances',
          note: 'squeezed: the farther out, the more, so the edge is seconds away instead of years',
        },
        {
          label: 'Sizes',
          note: 'small bodies are drawn bigger than they are, or you could not see them',
        },
        {
          label: 'Time',
          note: 'runs fast, on two clocks: Mercury goes round the sun in two minutes, the space station round Earth in forty seconds',
        },
        {
          label: 'Orbits near a planet',
          note: 'moons, satellites and the station circle much closer than they do in reality',
        },
        {
          label: 'One flat plane',
          note: 'every planet moves on the same level, so a ship can steer between them',
        },
        {
          label: 'The black hole',
          note: 'stands in the true direction of the one at the centre of our galaxy, far closer and brighter than it is, and two seconds away by warp',
        },
        { label: 'The comet', note: 'is made up' },
        {
          label: 'Natural Earth',
          note: 'the outline of the continents, public domain',
          href: 'https://www.naturalearthdata.com',
        },
      ],
    },
    {
      title: 'Credits',
      items: [
        { label: 'Type', note: 'the system fonts of your device' },
        {
          label: 'VT323',
          note: 'the font of the terminal, by Peter Hull, under the SIL Open Font License 1.1',
          href: 'https://fonts.google.com/specimen/VT323',
        },
      ],
    },
    {
      title: 'Licences',
      items: [{ label: '[Licence]', note: '[Licence note]' }],
    },
  ],
}
