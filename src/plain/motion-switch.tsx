'use client'

import { useSyncExternalStore } from 'react'
import { applyMotion, currentMotion, onMotionChange, saveMotion } from './motion-preference.ts'
import { useEarlyClick } from './use-early-click.ts'

function choose(checked: boolean) {
  const choice = checked ? 'reduce' : 'system'
  saveMotion(choice)
  applyMotion(choice)
}

/**
 * "Always reduce motion" (FR-017, D-054): the UI kit's pill switch, a native checkbox with
 * role="switch". Off follows the device setting; on always reduces. Hidden until scripting runs.
 */
export function MotionSwitch({ tabIndex }: { tabIndex?: number | undefined }) {
  const reduce = useSyncExternalStore(
    onMotionChange,
    () => currentMotion() === 'reduce',
    () => false,
  )
  const input = useEarlyClick(choose)
  // The whole label row is the touch area (docs/design/components.md › Form controls).
  return (
    <label className="motion-switch">
      <input
        ref={input}
        type="checkbox"
        role="switch"
        className="switch-input"
        tabIndex={tabIndex}
        checked={reduce}
        onChange={(event) => choose(event.target.checked)}
      />
      <span>Always reduce motion</span>
    </label>
  )
}
