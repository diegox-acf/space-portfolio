// The row of commands to tap, on a phone (contracts/terminal-dom.md). It slides sideways.
import { useLayoutEffect, useRef } from 'react'
import type { Chip } from './chips.ts'

export function ChipRow({
  chips,
  onRun,
}: {
  chips: readonly Chip[]
  onRun: (command: string) => void
}) {
  const row = useRef<HTMLUListElement>(null)
  // Other chips: from the first one, unless someone is going through them with the keyboard.
  useLayoutEffect(() => {
    const list = row.current
    if (list && !list.contains(document.activeElement)) list.scrollLeft = 0
  }, [chips])
  return (
    <ul ref={row} className="terminal-chips" aria-label="Commands">
      {chips.map(({ label, run }) => (
        <li key={run}>
          <button
            type="button"
            className="terminal-chip"
            // The focus stays where it is, and with it the phone's keyboard, open or closed (D-107).
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onRun(run)}
          >
            {label}
          </button>
        </li>
      ))}
    </ul>
  )
}
