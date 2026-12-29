'use client'

import { choose, useMuted, useSoundAvailable } from '../../state/sound.ts'

/** "Sound" in Settings (feature 010, FR-006): the mute button's twin, on while not muted. */
export function SoundSwitch({ tabIndex }: { tabIndex?: number | undefined }) {
  const muted = useMuted()
  if (!useSoundAvailable()) return null
  return (
    <label className="motion-switch" data-mutes="">
      <input
        type="checkbox"
        role="switch"
        className="switch-input"
        tabIndex={tabIndex}
        checked={!muted}
        onChange={(event) => choose(!event.target.checked)}
      />
      <span>Sound</span>
    </label>
  )
}
