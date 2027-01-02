'use client'

// What the menu holds in the sky before the entries every screen has (feature 013, contracts/menu.md ›
// Entries): the arrows, and the switches for the constellations and Diego's skills.
import { MenuIcon, type MenuIconName } from '../menu/icon.tsx'
import { showLines, stepView } from './look.ts'
import { useSky, type Lines } from './store.ts'

const ARROWS = [
  { way: 'left', across: -1, up: 0, turn: 180 },
  { way: 'right', across: 1, up: 0, turn: 0 },
  { way: 'up', across: 0, up: 1, turn: 270 },
  { way: 'down', across: 0, up: -1, turn: 90 },
] as const

/** Turning one on turns the other off; both may be off (FR-022). */
function LinesSwitch({
  shows,
  icon,
  children,
}: {
  shows: Exclude<Lines, 'none'>
  icon: MenuIconName
  children: string
}) {
  const lines = useSky((state) => state.lines)
  return (
    <div className="menu-row menu-switch">
      <MenuIcon name={icon} />
      <label className="motion-switch">
        <input
          type="checkbox"
          role="switch"
          className="switch-input"
          aria-describedby="sky-either"
          checked={lines === shows}
          onChange={(event) => showLines(event.currentTarget.checked ? shows : 'none')}
        />
        <span>{children}</span>
      </label>
    </div>
  )
}

export function SkyEntries() {
  return (
    <>
      <div
        className="menu-row"
        role="group"
        aria-labelledby="sky-look"
        aria-describedby="sky-facing"
      >
        <span id="sky-look" className="menu-words">
          Look around
        </span>
        {ARROWS.map(({ way, across, up, turn }) => (
          <button
            key={way}
            type="button"
            className="sky-arrow"
            aria-label={`Look ${way}`}
            onClick={() => stepView(across, up)}
          >
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
              <path d="M2 1l9 5-9 5z" fill="currentColor" transform={`rotate(${turn} 6 6)`} />
            </svg>
          </button>
        ))}
      </div>
      <LinesSwitch shows="figures" icon="figures">
        Constellations
      </LinesSwitch>
      <LinesSwitch shows="skills" icon="spark">
        Skills
      </LinesSwitch>
      <span id="sky-either" hidden>
        Only one of the two shows at a time.
      </span>
    </>
  )
}
