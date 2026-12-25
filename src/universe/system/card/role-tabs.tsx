'use client'

// The station's roles as tabs (contracts/landing-dom.md › Role tabs): one per module, in the modules'
// colours. The arrows move and select; only the selected tab is in the Tab order.
import { useRef, useState, type KeyboardEvent } from 'react'
import type { Role } from '../../../../content/schema.ts'
import { RoleCard } from '../../../ui/cards/role.tsx'

const yearIn = (date: string) => /\d{4}/.exec(date)?.[0]

/** "2021–2023", "2023–now", or one year. */
export function yearsOf({ start, end }: Pick<Role, 'start' | 'end'>): string {
  const from = yearIn(start) ?? start
  const to = end === 'present' ? 'now' : (yearIn(end) ?? end)
  return from === to ? from : `${from}–${to}`
}

export function RoleTabs({ roles }: { roles: readonly Role[] }) {
  const [picked, setPicked] = useState(roles[0]?.slug)
  const tabs = useRef(new Map<string, HTMLButtonElement>())
  const at = Math.max(
    0,
    roles.findIndex((role) => role.slug === picked),
  )
  const role = roles[at]
  if (!role) return null

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const goes: Record<string, number> = {
      ArrowRight: (at + 1) % roles.length,
      ArrowLeft: (at - 1 + roles.length) % roles.length,
      Home: 0,
      End: roles.length - 1,
    }
    const next = goes[event.key]
    const to = next === undefined ? undefined : roles[next]
    if (!to) return
    event.preventDefault()
    setPicked(to.slug)
    tabs.current.get(to.slug)?.focus()
  }

  return (
    <>
      <div role="tablist" aria-label="Mission log" className="role-tabs" onKeyDown={onKeyDown}>
        {roles.map((item, i) => (
          <button
            key={item.slug}
            type="button"
            role="tab"
            id={`role-tab-${item.slug}`}
            className="role-tab"
            aria-selected={i === at}
            aria-controls="role-panel"
            aria-label={`${item.company}, ${yearsOf(item)}`}
            tabIndex={i === at ? 0 : -1}
            ref={(element) => {
              if (element) tabs.current.set(item.slug, element)
              else tabs.current.delete(item.slug)
            }}
            onClick={() => setPicked(item.slug)}
          >
            {yearsOf(item)}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="role-panel" aria-labelledby={`role-tab-${role.slug}`}>
        <RoleCard key={role.slug} role={role} form="full" level={3} />
      </div>
    </>
  )
}
