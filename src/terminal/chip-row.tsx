// The row of commands to tap, on a phone (contracts/terminal-dom.md). It slides sideways.
import { useLayoutEffect, useRef } from 'react'
import type { Chip } from './chips.ts'

/** All of it: a browser is content when a part of it shows. */
const show = (chip: Element) => chip.scrollIntoView({ block: 'nearest', inline: 'nearest' })

export function ChipRow({
  chips,
  onRun,
}: {
  chips: readonly Chip[]
  onRun: (command: string) => void
}) {
  const row = useRef<HTMLUListElement>(null)
  // Other chips: from the first one, unless someone is going through them with the keyboard. Then the
  // one with the focus stays in view.
  useLayoutEffect(() => {
    const list = row.current
    const focused = list?.querySelector(':focus')
    if (focused) show(focused)
    else if (list) list.scrollLeft = 0
  }, [chips])
  return (
    <ul
      ref={row}
      className="terminal-chips"
      // Without bullets, Safari takes it for no list and drops its name.
      role="list"
      aria-label="Commands"
      // The focus stays where it is, and with it the phone's keyboard, open or closed (D-107).
      onMouseDown={(event) => event.preventDefault()}
      onFocus={(event) => show(event.target)}
    >
      {chips.map(({ label, run }) => (
        <li key={run}>
          <button type="button" className="terminal-chip" onClick={() => onRun(run)}>
            {label}
          </button>
        </li>
      ))}
    </ul>
  )
}
