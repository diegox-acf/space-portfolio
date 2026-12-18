import type { NowItem } from '../../../content/schema.ts'
import { Card, Dots, When, type Form } from './parts.tsx'

const KIND: Record<NowItem['kind'], string> = { learning: 'Learning', building: 'Building' }

/** Something in progress: the name on the home page; the full note on the Now page. */
export function NowCard({ item, form }: { item: NowItem; form: Form }) {
  if (form === 'short') return <span className="name-pill">{item.title}</span>
  return (
    <Card
      level={2}
      kicker={KIND[item.kind]}
      title={item.title}
      meta={
        <Dots
          parts={[
            <span key="s">
              since <When value={item.started} />
            </span>,
            item.progress,
          ]}
        />
      }
    >
      <p className="card-lead">{item.note}</p>
    </Card>
  )
}
