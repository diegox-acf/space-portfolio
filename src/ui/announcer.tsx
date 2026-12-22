// The site's live region (contracts/hero-dom.md › Live region announcements): a polite status in
// the root layout. React renders it empty and never updates it; `announce` writes the message.

const ID = 'announcer'

export function Announcer() {
  return <p id={ID} role="status" aria-live="polite" className="sr-only" />
}

let pending: ReturnType<typeof setTimeout> | undefined

/** Says `message` once. The region is cleared first, so the same message is said again. */
export function announce(message: string): void {
  const region = document.getElementById(ID)
  if (!region) return
  region.textContent = ''
  clearTimeout(pending)
  pending = setTimeout(() => {
    // Looked up again: the write lands in the region on the page now.
    const current = document.getElementById(ID)
    if (current) current.textContent = message
  }, 0)
}
