// A text as the signs people read (feature 006, data-model.md › Fed text): a family emoji, a flag or
// an accented letter is one, never cut in half.

let segmenter: Intl.Segmenter | null | undefined

/** One sign and what belongs to it, for a browser without `Intl.Segmenter`. */
const SIGN =
  /\p{RI}\p{RI}|\p{Extended_Pictographic}[\p{M}\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}[\p{M}\u{1F3FB}-\u{1F3FF}]*)*|\P{M}\p{M}*|\p{M}+/gsu

export function graphemes(text: string): string[] {
  segmenter ??= 'Segmenter' in Intl ? new Intl.Segmenter() : null
  if (!segmenter) return text.match(SIGN) ?? []
  return Array.from(segmenter.segment(text), (part) => part.segment)
}

/** The first `limit` signs. */
export function firstSigns(text: string, limit: number): string {
  // Never more signs than code units: most texts need no split.
  return text.length <= limit ? text : graphemes(text).slice(0, limit).join('')
}

const RIGHT_TO_LEFT = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u
/** Letters join their neighbours here, so a word is drawn whole. */
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}]/u
const LEFT_TO_RIGHT = /[\p{L}\p{N}]/u
/** Brackets open the other way where the text runs from the right. */
const MIRRORED = new Map(
  ['()', '[]', '{}', '<>', '«»'].flatMap(
    ([a, b]) =>
      [
        [a, b],
        [b, a],
      ] as const,
  ),
)

/** Which way each sign runs; spaces and punctuation go with what is on both sides, or the text. */
function ways(signs: readonly string[]): { right: boolean[]; base: boolean } {
  const own = signs.map((sign) =>
    RIGHT_TO_LEFT.test(sign) ? true : LEFT_TO_RIGHT.test(sign) ? false : null,
  )
  const first = signs.find((sign) => /\p{L}/u.test(sign))
  const base = first !== undefined && RIGHT_TO_LEFT.test(first)
  let before: boolean = base
  const right = own.map((way, i) => {
    if (way !== null) return (before = way)
    const after = own.slice(i).find((next) => next !== null) ?? base
    return before === after ? before : base
  })
  return { right, base }
}

/**
 * The signs from left to right as a line shows them, for a text that is drawn sign by sign. Hebrew and
 * Arabic run from the right, numbers and other words inside them don't; an Arabic word is one piece.
 */
export function inLine(signs: readonly string[]): string[] {
  if (!signs.some((sign) => RIGHT_TO_LEFT.test(sign))) return [...signs]
  const { right, base } = ways(signs)
  const line: string[] = []
  /** The stretch that runs one way now, already in the order it is shown. */
  let stretch: string[] = []
  const end = () => {
    if (base) line.unshift(...stretch)
    else line.push(...stretch)
    stretch = []
  }
  signs.forEach((sign, i) => {
    if (i > 0 && right[i] !== right[i - 1]) end()
    if (!right[i]) stretch.push(sign)
    else if (i > 0 && stretch.length > 0 && JOINED.test(sign) && JOINED.test(signs[i - 1]!))
      stretch[0] += sign
    else stretch.unshift(MIRRORED.get(sign) ?? sign)
  })
  end()
  return line
}
