import { experiments, extras, projects } from '../../content/index.ts'

export type SitePage = {
  path: string
  /** The page's own title: the `h1` and the first part of the tab title. */
  title: string
  group: 'Pages' | 'Projects' | 'Experiments' | 'Extras'
}

type Lists = {
  projects: readonly { slug: string; title: string }[]
  experiments: readonly { slug: string; title: string }[]
  extras: readonly { slug: string; title: string }[]
}

/** Every page in contracts/routes.md › Pages, without the forwards and the 404 page (FR-005). */
export function buildSiteMap(lists: Lists): SitePage[] {
  const page = (path: string, title: string): SitePage => ({ path, title, group: 'Pages' })
  return [
    page('/', 'Home'),
    page('/about', 'About'),
    ...lists.projects.map((p) => ({
      path: `/projects/${p.slug}`,
      title: p.title,
      group: 'Projects' as const,
    })),
    ...lists.experiments.map((e) => ({
      path: `/experiments/${e.slug}`,
      title: e.title,
      group: 'Experiments' as const,
    })),
    page('/experience', 'Experience'),
    page('/stack', 'Stack'),
    ...lists.extras.map((e) => ({
      path: `/extras/${e.slug}`,
      title: e.title,
      group: 'Extras' as const,
    })),
    page('/now', 'Now'),
    page('/dev/null', '/dev/null'),
    page('/contact', 'Contact'),
    page('/sky', 'Tonight’s sky'),
    page('/system', 'Map'),
    page('/colophon', 'Colophon'),
  ]
}

export const sitePages = buildSiteMap({ projects, experiments, extras })
