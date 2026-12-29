import { stack } from '../../content/index.ts'
import { STACK_TIERS } from '../lib/labels.ts'
import { StackGroup } from '../ui/cards/stack-group.tsx'
import type { Level } from '../ui/cards/parts.tsx'
import { EmptyNote } from './empty-note.tsx'

/** The whole stack, by level of use and category: the Stack page's, and the sky page's. */
export function StackList({ level }: { level?: Level }) {
  if (stack.length === 0) return <EmptyNote />
  return (
    <div className="card-stack">
      {STACK_TIERS.map(([tier, title]) => (
        <StackGroup
          key={tier}
          title={title}
          items={stack.filter((item) => item.tier === tier)}
          level={level}
        />
      ))}
    </div>
  )
}
