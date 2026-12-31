'use client'

import { choose, useMuted, useSoundAvailable } from '../../state/sound.ts'
import { useFocusMoves } from './mute-button.tsx'

/** Where the focus goes when the switch is gone: the panel's first one. */
const INSTEAD = ['.flight-settings input', '#flight-area']

/** "Sound" in Settings (feature 010, FR-006): the mute button's twin, on while not muted. */
export function SoundSwitch({ tabIndex }: { tabIndex?: number | undefined }) {
  const muted = useMuted()
  const available = useSoundAvailable()
  const focus = useFocusMoves(available, INSTEAD)
  if (!available) return null
  return (
    <label className="motion-switch" data-mutes="">
      <input
        type="checkbox"
        role="switch"
        className="switch-input"
        tabIndex={tabIndex}
        checked={!muted}
        onChange={(event) => choose(!event.target.checked)}
        {...focus}
      />
      <span>Sound</span>
    </label>
  )
}
