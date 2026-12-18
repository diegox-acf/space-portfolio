// Dates are shown in ISO form (CLAUDE.md). Placeholders keep their brackets.
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** `2025-06`, `[2025-06]` and `present` are shown as written. */
export function formatMonth(value: string): string {
  return value
}

/** `2021-03 – present` */
export function formatRange(start: string, end: string): string {
  return `${formatMonth(start)} – ${formatMonth(end)}`
}

/** The `dateTime` value for <time>: only a real month has one. */
export function machineMonth(value: string): string | undefined {
  return MONTH.test(value) ? value : undefined
}
