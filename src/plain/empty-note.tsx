/** Shown on a page whose content type has no entries yet (edge case: empty types). */
export function EmptyNote({ children = 'Nothing here yet.' }: { children?: string }) {
  return <p className="page-lead">{children}</p>
}
