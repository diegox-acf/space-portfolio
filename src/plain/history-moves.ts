// Which address changes came from Back or Forward. Browsers call a window's popstate listeners in
// the order they were added, and Next.js can change the page inside its own: so this module, part of
// the root layout, listens from the moment it loads, before the router does. The flight's own code
// loads far later and asks here (contracts/routes.md rules 8 to 11).

/** Addresses reached by Back or Forward that no page change has answered yet, oldest first. */
let moves: string[] = []

if (typeof window !== 'undefined')
  window.addEventListener('popstate', () => {
    // A hash change (the skip link) also gets here: its address is the page's own.
    if (moves.at(-1) !== window.location.pathname) moves.push(window.location.pathname)
  })

/**
 * Was the change to this address a Back or Forward? Asked once per page change. Quick presses can
 * be answered one by one or only at the last; a link clears what is left.
 */
export function cameByHistory(pathname: string): boolean {
  const index = moves.lastIndexOf(pathname)
  moves = index < 0 ? [] : moves.slice(index + 1)
  return index >= 0
}
