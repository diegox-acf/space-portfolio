import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { experimentBySlug, experiments } from '../../../content/index.ts'
import { staticParams } from '../../../src/lib/static-params.ts'
import { pageMetadata } from '../../../src/lib/metadata.ts'
import { ExperimentCard } from '../../../src/ui/cards/experiment.tsx'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return staticParams(experiments)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const experiment = experimentBySlug((await params).slug)
  return experiment
    ? pageMetadata({
        path: `/experiments/${experiment.slug}`,
        title: experiment.title,
        description: experiment.summary,
      })
    : {}
}

export default async function ExperimentPage({ params }: Props) {
  const experiment = experimentBySlug((await params).slug)
  if (!experiment) notFound()
  return (
    <main id="main" tabIndex={-1} className="page page-item">
      <ExperimentCard experiment={experiment} form="full" />
    </main>
  )
}
