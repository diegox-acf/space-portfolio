import type { ReactNode } from 'react'

/** Chip: a paper pill with an ink border (K7 A). */
export function Chip({ children }: { children: ReactNode }) {
  return <span className="chip">{children}</span>
}

/** A row of chips as a list. */
export function ChipList({ items, label }: { items: readonly string[]; label?: string }) {
  if (items.length === 0) return null
  return (
    <ul className="chip-list" aria-label={label}>
      {items.map((item) => (
        <li key={item}>
          <Chip>{item}</Chip>
        </li>
      ))}
    </ul>
  )
}
