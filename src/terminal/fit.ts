// How the text sits on the screen (research R7). The browser wraps it; this decides the rest.

/** Characters of `character` pixels that fit in `width`. */
export const columnsIn = (width: number, character: number): number =>
  character > 0 ? Math.floor(width / character) : 0

/** Too narrow for a name and its note side by side. */
export const isNarrow = (columns: number): boolean => columns < 48

/** Where to scroll after a command: to its first line if it is longer than the screen, else the end. */
export function screenStart(block: {
  top: number
  height: number
  view: number
  total: number
}): number {
  if (block.height > block.view) return block.top
  return Math.max(0, block.total - block.view)
}

/** Text is left below. Browsers round scroll places to part of a pixel. */
export const hasMore = (screen: { at: number; view: number; total: number }): boolean =>
  screen.total - screen.view - screen.at > 1

/** The next or previous screen, with one line kept for the eyes. */
export function turnPage(
  screen: { at: number; view: number; total: number; line: number },
  way: 1 | -1,
): number {
  const step = Math.max(screen.line, screen.view - screen.line)
  return Math.max(0, Math.min(screen.total - screen.view, screen.at + way * step))
}
