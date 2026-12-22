// Placeholder rules shared by the build check and the pages. No zod here, so pages can use it.

/** Anything in square brackets is a placeholder, except a Markdown link `[text](address)`. */
export function isPlaceholder(text: string): boolean {
  return /\[[^\]]+\](?!\()/.test(text)
}

/** The value inside a whole-field placeholder: `[2025-06]` → `2025-06`. */
export function unwrap(value: string): string {
  return value.replace(/^\[(.*)\]$/, '$1')
}

/** Every placeholder without its brackets, for link previews: `Dev · [builds]` → `Dev · builds`. */
export function unbracket(text: string): string {
  return text.replace(/\[([^\]]+)\](?!\()/g, '$1')
}
