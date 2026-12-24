import type { StackItem } from '../../../content/schema.ts'
import { ChipList } from '../chip.tsx'
import { HEADINGS, under, type Level } from './parts.tsx'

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
      {CATEGORIES.map(([category, label]) => {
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

/** The levels of use, brightest first, as the page and the card list them. */
export const STACK_TIERS = [
  ['core', 'Core'],
  ['regular', 'Regular'],
  ['occasional', 'Occasional'],
] as const satisfies readonly (readonly [StackItem['tier'], string])[]
