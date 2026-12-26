// The line one types on (contracts/shell.md › Keys on the command line).
import type { KeyboardEvent, Ref } from 'react'
import { terminal } from '../../tokens/generated/terminal.ts'
import { TOP } from './tree.ts'

export function CommandLine({
  ref,
  prompt,
  folder,
  typed,
  more,
  onType,
  onRun,
  onHistory,
  onComplete,
  onTurn,
}: {
  ref: Ref<HTMLInputElement>
  prompt: string
  /** Where it runs, for screen readers: the prompt is only for the eyes. */
  folder: string
  typed: string
  /** There is text below the screen. */
  more: boolean
  onType: (typed: string) => void
  onRun: () => void
  onHistory: (way: 'earlier' | 'later') => void
  onComplete: () => void
  onTurn: (way: 1 | -1) => void
}) {
  const keys: Record<string, () => void> = {
    ArrowUp: () => onHistory('earlier'),
    ArrowDown: () => onHistory('later'),
    PageDown: () => onTurn(1),
    PageUp: () => onTurn(-1),
    ...(more && typed === '' ? { ' ': () => onTurn(1) } : {}),
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const { ctrlKey, altKey, metaKey, shiftKey, nativeEvent } = event
    if (ctrlKey || altKey || metaKey || nativeEvent.isComposing) return
    // On an empty line, and back with Shift, it moves the focus as everywhere.
    if (event.key === 'Tab' && !shiftKey && typed.trim() !== '') {
      event.preventDefault()
      if (!event.repeat) onComplete()
      return
    }
    const act = Object.hasOwn(keys, event.key) ? keys[event.key] : undefined
    if (!act) return
    event.preventDefault()
    act()
  }
  return (
    <form
      className="terminal-line"
      onSubmit={(event) => {
        event.preventDefault()
        onRun()
      }}
    >
      <label className="terminal-field">
        <span className="terminal-prompt" aria-hidden="true">
          {prompt}
        </span>
        <input
          ref={ref}
          className="terminal-input"
          type="text"
          aria-label="Command"
          aria-describedby="terminal-folder"
          value={typed}
          onChange={(event) => onType(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={terminal.limit.characters}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
        />
      </label>
      <span id="terminal-folder" hidden>
        {folder === TOP ? 'In the top folder' : `In the folder ${folder.slice(1)}`}
      </span>
      <span className="terminal-more" data-on={more} aria-hidden="true">
        v MORE
      </span>
    </form>
  )
}
