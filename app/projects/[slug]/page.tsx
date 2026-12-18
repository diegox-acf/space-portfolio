import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { nextProject, projectBySlug, projects } from '../../../content/index.ts'
import { pageTitle } from '../../../src/lib/metadata.ts'
import { ProjectCard } from '../../../src/ui/cards/project.tsx'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

// With no projects, one placeholder route keeps the export working; the finalize step removes it (R8).
export function generateStaticParams() {
  return projects.length > 0 ? projects.map(({ slug }) => ({ slug })) : [{ slug: '_none' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = projectBySlug((await params).slug)
  return project ? { title: pageTitle(project.title), description: project.tagline } : {}
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = projectBySlug(slug)
  if (!project) notFound()
  return (
    <main id="main" tabIndex={-1} className="page page-item">
      <ProjectCard project={project} form="full" next={nextProject(slug)} />
    </main>
  )
}
