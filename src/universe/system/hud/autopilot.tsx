'use client'

// The autopilot menu (US2, contracts/flight-dom.md › Autopilot): every destination in FR-021's
// order, with Projects, Experiments and Extras as submenus, so any destination is at most two
// choices away once it is open (FR-024). A cream panel under the HUD on a laptop, a bottom sheet
// with a close button on a phone. Roving focus: one item is in the tab order at a time.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { DestinationEntry, DestinationGroup } from '../../../lib/destinations.ts'

/** A place to land at, tonight's sky, which is on the hill (feature 009, K11), or Planet 404. */
export type MenuEntry = Omit<DestinationEntry, 'group'> & {
  group: DestinationGroup | 'Sky' | typeof OFF_THE_MAP
}
const OFF_THE_MAP = 'Off the map'

export interface AutopilotMenuProps {
  open: boolean
  entries: readonly MenuEntry[]
  coarse: boolean
  /** Bumped when the visitor opened the menu (button or F): focus moves into it. */
  focusRequest: number
  onChoose: (id: string) => void
  onClose: () => void
}

type Item =
  | { kind: 'leaf'; entry: MenuEntry }
  | { kind: 'group'; group: MenuEntry['group']; entries: MenuEntry[] }

/** Groups shown as submenus; the rest are single destinations. */
const GROUPS: readonly MenuEntry['group'][] = ['Projects', 'Experiments', 'Extras']

function toItems(entries: readonly MenuEntry[]): Item[] {
  const items: Item[] = []
  for (const entry of entries) {
    if (!GROUPS.includes(entry.group)) {
      items.push({ kind: 'leaf', entry })
      continue
    }
    const last = items.at(-1)
    if (last?.kind === 'group' && last.group === entry.group) last.entries.push(entry)
    else items.push({ kind: 'group', group: entry.group, entries: [entry] })
  }
  return items
}

type Focus = { top: number; sub: number | null }

const wrapIndex = (i: number, n: number) => (i + n) % n

export function AutopilotMenu({
  open,
  entries,
  coarse,
  focusRequest,
  onChoose,
  onClose,
}: AutopilotMenuProps) {
  const items = useMemo(() => toItems(entries), [entries])
  const [focus, setFocus] = useState<Focus>({ top: 0, sub: null })
  const [expanded, setExpanded] = useState<number | null>(null)
  const topRefs = useRef<(HTMLButtonElement | null)[]>([])
  const subRefs = useRef<(HTMLButtonElement | null)[]>([])
  /** Set by a key or an open request; applied once the items it names are rendered. */
  const pending = useRef(false)

  useEffect(() => {
    if (!pending.current) return
    pending.current = false
    const target = focus.sub === null ? topRefs.current[focus.top] : subRefs.current[focus.sub]
    target?.focus()
  })

  // Closed: the next opening starts at the top, with no group open (adjusted during render).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) {
      setExpanded(null)
      setFocus({ top: 0, sub: null })
    }
  }

  // The visitor opened it: focus goes to the first item (the menu always opens at the top).
  useEffect(() => {
    if (!open || focusRequest === 0) return
    topRefs.current[0]?.focus()
  }, [open, focusRequest])

  const move = (next: Focus) => {
    pending.current = true
    setFocus(next)
  }

  const openGroup = (top: number) => {
    setExpanded(top)
    move({ top, sub: 0 })
  }

  const closeGroup = (top: number) => {
    setExpanded(null)
    move({ top, sub: null })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const item = items[focus.top]
    if (!item) return
    if (focus.sub !== null && item.kind === 'group') {
      const n = item.entries.length
      const keys: Record<string, () => void> = {
        ArrowDown: () => move({ top: focus.top, sub: wrapIndex((focus.sub ?? 0) + 1, n) }),
        ArrowUp: () => move({ top: focus.top, sub: wrapIndex((focus.sub ?? 0) - 1, n) }),
        Home: () => move({ top: focus.top, sub: 0 }),
        End: () => move({ top: focus.top, sub: n - 1 }),
        ArrowLeft: () => closeGroup(focus.top),
        Escape: () => closeGroup(focus.top),
      }
      const run = keys[event.key]
      if (!run) return
      event.preventDefault()
      event.stopPropagation()
      run()
      return
    }
    const n = items.length
    const keys: Record<string, () => void> = {
      ArrowDown: () => move({ top: wrapIndex(focus.top + 1, n), sub: null }),
      ArrowUp: () => move({ top: wrapIndex(focus.top - 1, n), sub: null }),
      Home: () => move({ top: 0, sub: null }),
      End: () => move({ top: n - 1, sub: null }),
      ArrowRight: () => {
        if (item.kind === 'group') openGroup(focus.top)
      },
      Escape: () => onClose(),
    }
    const run = keys[event.key]
    if (!run) return
    event.preventDefault()
    event.stopPropagation()
    run()
  }

  return (
    <div
      id="autopilot"
      className="autopilot"
      data-open={open ? '' : undefined}
      hidden={!open}
      // Esc closes it from anywhere inside, the phone sheet's close button included.
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        // Used up: the box of "lost in space", which shows again once this is closed, leaves it alone.
        event.preventDefault()
        onClose()
      }}
    >
      <h2 id="autopilot-title" className="autopilot-title">
        Autopilot
      </h2>
      {coarse && (
        <button
          type="button"
          className="autopilot-close"
          aria-label="Close autopilot"
          onClick={onClose}
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
      <ul
        role="menu"
        aria-labelledby="autopilot-title"
        className="autopilot-menu"
        onKeyDown={onKeyDown}
      >
        {items.map((item, top) => {
          const current = focus.sub === null && focus.top === top
          if (item.kind === 'leaf') {
            const apart = item.entry.group === OFF_THE_MAP
            return (
              <li
                role={apart ? 'group' : 'none'}
                aria-label={apart ? OFF_THE_MAP : undefined}
                key={item.entry.id}
              >
                {apart && (
                  <span className="autopilot-apart" aria-hidden="true">
                    {OFF_THE_MAP}
                  </span>
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="autopilot-item"
                  tabIndex={current ? 0 : -1}
                  ref={(el) => {
                    topRefs.current[top] = el
                  }}
                  onFocus={() => setFocus({ top, sub: null })}
                  onClick={() => onChoose(item.entry.id)}
                >
                  {item.entry.name}
                </button>
              </li>
            )
          }
          const isOpen = expanded === top
          return (
            <li role="none" key={item.group}>
              <button
                type="button"
                role="menuitem"
                className="autopilot-item"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                tabIndex={current ? 0 : -1}
                ref={(el) => {
                  topRefs.current[top] = el
                }}
                onFocus={() => setFocus({ top, sub: null })}
                onClick={() => (isOpen ? closeGroup(top) : openGroup(top))}
              >
                {item.group} <span aria-hidden="true">▸</span>
              </button>
              <ul role="menu" aria-label={item.group} className="autopilot-sub" hidden={!isOpen}>
                {item.entries.map((entry, sub) => (
                  <li role="none" key={entry.id}>
                    <button
                      type="button"
                      role="menuitem"
                      className="autopilot-item"
                      tabIndex={focus.top === top && focus.sub === sub ? 0 : -1}
                      ref={(el) => {
                        if (isOpen) subRefs.current[sub] = el
                      }}
                      onFocus={() => setFocus({ top, sub })}
                      onClick={() => onChoose(entry.id)}
                    >
                      {entry.name}
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
