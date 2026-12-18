import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { extraBySlug, extras } from '../../../content/index.ts'
import { staticParams } from '../../../src/lib/static-params.ts'
import { pageMetadata } from '../../../src/lib/metadata.ts'
import { ExtraCard } from '../../../src/ui/cards/extra.tsx'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return staticParams(extras)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const extra = extraBySlug((await params).slug)
  return extra
    ? pageMetadata({
        path: `/extras/${extra.slug}`,
        title: extra.title,
        description: extra.summary,
      })
    : {}
}

export default async function ExtraPage({ params }: Props) {
  const extra = extraBySlug((await params).slug)
  if (!extra) notFound()
  return (
    <main id="main" tabIndex={-1} className="page page-item">
      <ExtraCard extra={extra} form="full" />
    </main>
  )
}
