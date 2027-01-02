'use client'

// `>_` (contracts/terminal-dom.md › Openers): in the header of every plain page. The screens of
// the universe have it in their menu, which draws its own.
import { terminalStore, useTerminal } from '../state/terminal-store.ts'
import { Button } from '../ui/button.tsx'

/** What every opener shares: its press, its shortcut, and "busy" while the files load. */
export function useTerminalButton() {
  const loading = useTerminal((state) => state.phase === 'loading')
  return {
    onClick: () => terminalStore().getState().toggle(),
    title: 'Ctrl + `',
    'aria-haspopup': 'dialog',
    'aria-keyshortcuts': 'Control+`',
    'aria-busy': loading || undefined,
  } as const
}

export function TerminalButton({ inHeader = false }: { inHeader?: boolean }) {
  const shared = useTerminalButton()
  return (
    <Button small={inHeader} className={inHeader ? 'terminal-button' : undefined} {...shared}>
      <svg viewBox="0 0 24 24" className="btn-icon" aria-hidden="true" focusable="false">
        <path
          d="m4 17 6-6-6-6M12 19h8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {/* On a phone the header has room for the icon only (D-105). */}
      <span className={inHeader ? 'terminal-button-name' : undefined}>Terminal</span>
    </Button>
  )
}
