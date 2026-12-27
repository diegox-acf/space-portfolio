// Dates are shown in ISO form (CLAUDE.md). Placeholders keep their brackets.
const DATE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/

/** `2025-06`, `[2025-06]` and `present` are shown as written. */
export function formatMonth(value: string): string {
  return value
}

/** `2021-03 – present` */
export function formatRange(start: string, end: string): string {
  return `${formatMonth(start)} – ${formatMonth(end)}`
}

/** The `dateTime` value for <time>: only a real year, month or day has one. */
export function machineDate(value: string): string | undefined {
  return DATE.test(value) ? value : undefined
}
