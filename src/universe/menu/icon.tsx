/** The lines of the menu's icons, 24 by 24 (the picked study, M1). */
const LINES = {
  menu: 'M5 7.5h14M5 12h14M5 16.5h14',
  close: 'M5 5l14 14M19 5L5 19',
  terminal: 'M4 7l5 5-5 5M12 17h8',
  plain: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7',
  camera: 'M3 8h4l2-3h6l2 3h4v11H3zM15.5 13a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  calm: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15h18',
  figures: 'M4 18l5-9 6 3 5-8M4 18h.01M9 9h.01M15 12h.01M20 4h.01',
  spark: 'M12 3c.8 6 3 8.2 9 9-6 .8-8.2 3-9 9-.8-6-3-8.2-9-9 6-.8 8.2-3 9-9z',
} as const

export type MenuIconName = keyof typeof LINES

export const MenuIcon = ({ name }: { name: MenuIconName }) => (
  <svg viewBox="0 0 24 24" className="menu-icon" aria-hidden="true" focusable="false">
    <path d={LINES[name]} />
  </svg>
)
