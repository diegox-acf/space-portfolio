'use client'

import { useSyncExternalStore } from 'react'
import { chooseCursor, cursorOn, onCursorChoice } from './cursor-preference.ts'
import { useEarlyClick } from './use-early-click.ts'

/**
 * "Ship cursor" (feature 008 FR-009, contracts/pointer.md): the reduced-motion switch's twin. On by
 * default; it acts at once. CSS shows it only with scripting and where there is a mouse.
 */
export function CursorSwitch({ tabIndex }: { tabIndex?: number | undefined }) {
  const on = useSyncExternalStore(onCursorChoice, cursorOn, () => true)
  const input = useEarlyClick(chooseCursor)
  return (
    <label className="motion-switch cursor-switch">
      <input
        ref={input}
        type="checkbox"
        role="switch"
        className="switch-input"
        tabIndex={tabIndex}
        checked={on}
        onChange={(event) => chooseCursor(event.target.checked)}
      />
      <span>Ship cursor</span>
    </label>
  )
}
