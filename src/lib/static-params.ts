/**
 * Static params for an item page. With no entries, one `_none` param keeps the static export
 * working; the finalize step deletes that route afterwards (research R8).
 */
export function staticParams(items: readonly { slug: string }[]): { slug: string }[] {
  return items.length > 0 ? items.map(({ slug }) => ({ slug })) : [{ slug: '_none' }]
}
