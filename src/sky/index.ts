// Tonight's sky as numbers and words (feature 009). It loads on demand: for the sky's screen, its plain
// page and the terminal's `date`. No React, no 3D and nothing of the universe in here.

/** How scripts/check-size.ts finds this file in the build. */
export const SKY_MARKER = 'sp:sky-tonight'

export * from './bodies.ts'
export * from './horizon.ts'
export * from './moment.ts'
export * from './phase.ts'
export * from './place.ts'
export * from './tonight.ts'
export * from './words.ts'
export { FIGURES } from './data/figures.ts'
