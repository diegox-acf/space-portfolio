// The drawings, as rows of characters for a number of columns (research R8, D-102).
const LETTERS = [
  '####   ###  #####  ####   ###',
  '#   #   #   #     #      #   #    *',
  '#   #   #   ####  #  ##  #   #   ***',
  '#   #   #   #     #   #  #   #    *',
  '####   ###  #####  ####   ###',
]
const LETTERS_WIDTH = Math.max(...LETTERS.map((row) => row.length))

/** DIEGO✦ in big letters (M2): with a margin and a rule where there is room. */
export function patch(columns: number): string[] {
  if (columns >= 40) return [...LETTERS, '-'.repeat(LETTERS_WIDTH)].map((row) => ` ${row}`)
  return columns >= LETTERS_WIDTH ? LETTERS : ['* DIEGO *']
}

export const PATCH_ALT = 'DIEGO and a spark in big letters'
