import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { nextProject, projectBySlug, projects, shippedFrom } from '../../../content/index.ts'
import { nowRead } from '../../../src/lib/now-read.ts'
import { missionFor } from '../../../src/lib/missions.ts'
import { staticParams } from '../../../src/lib/static-params.ts'
import { pageMetadata } from '../../../src/lib/metadata.ts'
import { SeenNow } from '../../../src/plain/seen-now.tsx'
import { ProjectCard } from '../../../src/ui/cards/project.tsx'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return staticParams(projects)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = projectBySlug((await params).slug)
  return project
    ? pageMetadata({
        path: `/projects/${project.slug}`,
        title: project.title,
        description: project.tagline,
      })
    : {}
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = projectBySlug(slug)
  if (!project) notFound()
  return (
    <main id="main" tabIndex={-1} className="page page-item">
      <ProjectCard
        project={project}
        form="full"
        kicker={missionFor(projects, slug)?.kicker}
        next={nextProject(slug)}
        startedOnNow={shippedFrom(slug)[0]?.started}
      />
      <SeenNow read={nowRead(`/projects/${slug}`)} />
    </main>
  )
}
