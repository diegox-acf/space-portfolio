import type { StackItem } from '../../../content/schema.ts'
import { STACK_CATEGORIES } from '../../lib/labels.ts'
import { ChipList } from '../chip.tsx'
import { HEADINGS, under, type Level } from './parts.tsx'

/** One level of use, its technologies grouped by category (D-097). Empty groups are left out. */
export function StackGroup({
  title,
  items,
  level = 2,
}: {
  title: string
  items: readonly StackItem[]
  level?: Level
}) {
  if (items.length === 0) return null
  const Title = HEADINGS[level]
  const Category = HEADINGS[under(level)]
  return (
    <section className="stack-group">
      <Title className="section-label">{title}</Title>
      {STACK_CATEGORIES.map(([category, label]) => {
        const names = items.filter((item) => item.category === category).map((item) => item.name)
        return names.length > 0 ? (
          <div key={category} className="stack-category">
            <Category className="stack-category-name">{label}</Category>
            <ChipList items={names} />
          </div>
        ) : null
      })}
    </section>
  )
}
