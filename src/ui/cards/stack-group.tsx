import type { StackItem } from '../../../content/schema.ts'
import { ChipList } from '../chip.tsx'

/** The categories in the order `content/index.ts` sorts them, as the page and the card name them. */
const CATEGORIES = [
  ['language', 'Languages'],
  ['frontend', 'Frontend'],
  ['backend', 'Backend'],
  ['infra', 'Infrastructure'],
  ['data', 'Data'],
  ['tool', 'Tools'],
] as const

/** One level of use, its technologies grouped by category (D-097). Empty groups are left out. */
export function StackGroup({ title, items }: { title: string; items: readonly StackItem[] }) {
  if (items.length === 0) return null
  return (
    <section className="stack-group">
      <h2 className="section-label">{title}</h2>
      {CATEGORIES.map(([category, label]) => {
        const names = items.filter((item) => item.category === category).map((item) => item.name)
        return names.length > 0 ? (
          <div key={category} className="stack-category">
            <p className="stack-category-name" aria-hidden="true">
              {label}
            </p>
            <ChipList items={names} label={label} />
          </div>
        ) : null
      })}
    </section>
  )
}
