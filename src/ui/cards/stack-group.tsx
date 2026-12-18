import type { StackItem } from '../../../content/schema.ts'
import { ChipList } from '../chip.tsx'

/** One group of technologies as chips. */
export function StackGroup({ title, items }: { title: string; items: readonly StackItem[] }) {
  if (items.length === 0) return null
  return (
    <section className="stack-group">
      <h2 className="section-label">{title}</h2>
      <ChipList items={items.map((item) => item.name)} />
    </section>
  )
}
