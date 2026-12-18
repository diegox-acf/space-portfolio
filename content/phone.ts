// No phone number anywhere on the site (D-038). data-model.md › Rules V8 and V9.
// Messages never repeat the number: CI logs are public.

// Real dates and year ranges are digit runs that are not phone numbers (V9).
const YEAR = '(?:19|20)\\d{2}'
const NOT_PHONES = new RegExp(
  [
    `${YEAR}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])`, // 2025-06-14
    `${YEAR}\\s*[–—-]\\s*${YEAR}`, // 2021–2022
    `${YEAR}-(?:0[1-9]|1[0-2])`, // 2025-06
  ]
    .map((pattern) => `(?<!\\d)${pattern}(?!\\d)`)
    .join('|'),
  'g',
)

// A run of digits where each gap is at most three characters that are not letters, digits or
// sentence punctuation: spaces, dots, dashes of any kind, slashes, brackets, underscores…
const DIGIT_RUN = /\d(?:[^\p{L}\p{N},;:!?%]{0,3}\d)+/gu
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF\u00AD]/g

/** True when the text holds 8 or more digits in one phone-like run (V9). */
export function hasPhoneNumber(text: string): boolean {
  const cleaned = text.normalize('NFKC').replace(INVISIBLE, '').replace(NOT_PHONES, ' x ')
  return (cleaned.match(DIGIT_RUN) ?? []).some((run) => run.replace(/\D/g, '').length >= 8)
}

/** True for a tel:, sms:, callto:, FaceTime or WhatsApp address (V8). */
export function isPhoneLink(href: string): boolean {
  const value = href.trim().replace(/^<|>$/g, '')
  return (
    /^(tel|sms|callto|facetime|facetime-audio|whatsapp):/i.test(value) ||
    /^https?:\/\/(wa\.me|(api\.|web\.|chat\.)?whatsapp\.com)(\/|$)/i.test(value)
  )
}
