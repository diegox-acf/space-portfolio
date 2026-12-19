'use client'

import { useSyncExternalStore } from 'react'
import { applyMotion, currentMotion, onMotionChange, saveMotion } from './motion-preference.ts'

/**
 * "Always reduce motion" (FR-017, D-054): the UI kit's pill switch, a native checkbox with
 * role="switch". Off follows the device setting; on always reduces. Hidden until scripting runs.
 */
export function MotionSwitch() {
  const reduce = useSyncExternalStore(
    onMotionChange,
    () => currentMotion() === 'reduce',
    () => false,
  )
  // The whole label row is the touch area (docs/design/components.md › Form controls).
  return (
    <label className="motion-switch">
      <input
        type="checkbox"
        role="switch"
        className="switch-input"
        checked={reduce}
        onChange={(event) => {
          const choice = event.target.checked ? 'reduce' : 'system'
          saveMotion(choice)
          applyMotion(choice)
        }}
      />
      <span>Always reduce motion</span>
    </label>
  )
}
