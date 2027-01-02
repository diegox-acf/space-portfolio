// What Planet 404's card, the terminal and the 404 page say (feature 011).
import { PLANET_NAME } from './planet-404.ts'

/** Every wrong address, on its page and in the flight (contracts/not-found.md). */
export const LOST = {
  title: '404 · lost in space',
  text: 'This address drifted out of the solar system.',
} as const
/** Its card's words (contracts/planet.md › The card). */
export const LOST_FOUND = {
  title: 'Lost & found',
  lead: 'Things nobody put on the CV.',
  nothing: 'Nobody has handed anything in yet.',
  patch: 'Yours to keep',
  /** Around the command. */
  more: ['One more thing: type', 'in the terminal.'],
  command: 'whoami --really',
} as const

export const PATCH_FILES = (['SVG', 'PNG'] as const).map((kind) => ({
  kind,
  href: `/planet-404-patch.${kind.toLowerCase()}`,
  label: `Download the patch as ${kind}`,
}))

/** Said once, when it is found. */
export const FOUND = `${PLANET_NAME} found.`
/** Where the corner with the patch is in view: in flight and in the sky. */
export const FOUND_SAYS = `${FOUND} Its patch is in the corner now.`
