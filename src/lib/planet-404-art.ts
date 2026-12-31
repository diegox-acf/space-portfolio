// Planet 404 as a flat drawing, and the "4 0 4" patch (feature 011, D-151 B3, research R10, R11), as
// SVG markup: the pages, the card, the corner and the two files all show this one. The numerals are
// paths, so they look the same without the page's font; nothing here comes from a visitor.
import { layout, palette } from '../../tokens/generated/tokens.ts'
import { flatGround, GROUND } from './planet-404-ground.ts'

/** The planet in a box of 400: its middle and its radius. */
const X = 200
const Y = 208
const R = 128
/** The side the drawing shows: the one the 3D planet turns to the sun. */
const FROM = { latitude: 14, longitude: -90 }

/** Numerals on a baseline, 44 high, around their middle. */
const FOUR = 'M-2-44H11V-18H18V-8H11V0H-1V-8H-19V-18ZM-1-18V-31L-9-18Z'
const ZERO =
  'M0-45C13-45 17-35 17-22S13 1 0 1-17-9-17-22-13-45 0-45ZM0-34C-5-34-6-29-6-22S-5-10 0-10 6-15 6-22 5-34 0-34Z'

const circle = (x: number, y: number, r: number, look: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" ${look}/>`
/** Everything around a circle: a shade, once it is cut to the planet. */
const around = (x: number, y: number, r: number) =>
  `<path fill-rule="evenodd" d="M60 70H340V350H60ZM${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0Z" fill="${palette.ink}" opacity=".42"/>`

const FLAG = `<g transform="translate(236 92) rotate(8)"><path d="M0 4V-92" stroke="${palette.ink}" stroke-width="13" stroke-linecap="round"/><path d="M0 2V-90" stroke="${palette.cream}" stroke-width="6" stroke-linecap="round"/><path d="M4-90C22-84 36-92 58-80L54-42C36-52 22-46 4-50Z" fill="${palette.red}" stroke="${palette.ink}" stroke-width="5" stroke-linejoin="round"/><g fill="${palette.cream}" fill-rule="evenodd" transform="translate(30 -59) rotate(6) scale(.4)"><path d="${FOUR}" transform="translate(-39)"/><path d="${ZERO}"/><path d="${FOUR}" transform="translate(39)"/></g>${circle(0, -96, 6, `fill="${palette.orange}" stroke="${palette.ink}" stroke-width="4"`)}</g>`

/** The planet in its box of 400. `id` names its clip, once per page. */
export function planetArt(id: string, flag = true): string {
  const ground = flatGround(FROM.latitude, FROM.longitude)
    .map(({ colour, d }) => `<path d="${d}" fill="${palette[colour]}"/>`)
    .join('')
  return `${flag ? FLAG : ''}<clipPath id="${id}">${circle(X, Y, R, '')}</clipPath><g clip-path="url(#${id})">${circle(X, Y, R, `fill="${palette[GROUND]}"`)}<g transform="translate(${X} ${Y}) scale(${R / 100})">${ground}</g>${around(176, 184, 126)}${around(154, 162, 108)}</g>${circle(X, Y, R, `fill="none" stroke="${palette.ink}" stroke-width="9"`)}`
}

export const PATCH_BOX = 240
export const RING = { text: 'PLANET 404 · LOST & FOUND · PLANET NINE · ', radius: 91 }

const NUMERAL = `fill="${palette.cream}" fill-rule="evenodd" d="${FOUR}"`
/** The ring's text is text, of one length in every font. */
const ringText = (id: string) =>
  `<path id="${id}-ring" d="M120 120m-91 0a91 91 0 1 1 182 0a91 91 0 1 1-182 0" fill="none"/><text font-family="${layout.font.display.replaceAll('"', "'")}" font-size="13" font-weight="800" fill="${palette.ink}"><textPath href="#${id}-ring" textLength="560">${RING.text.trim().replace('&', '&amp;')}</textPath></text>`

/** The patch in its box of 240; without its ring's text where that is set letter by letter. */
export function patchArt(id: string, ring = true): string {
  return `${circle(120, 120, 116, `fill="${palette.ink}"`)}${circle(120, 120, 108, `fill="${palette.cream}" stroke="${palette.teal}" stroke-width="5"`)}${circle(120, 120, 76, `fill="${palette.sky}" stroke="${palette.ink}" stroke-width="4"`)}${ring ? ringText(id) : ''}<path ${NUMERAL} transform="translate(71 142)"/><path ${NUMERAL} transform="translate(169 142)"/><g transform="translate(80 78.4) scale(.2)">${planetArt(id, false)}</g>`
}

/** The patch as a file. */
export const patchFile = (ring = true) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PATCH_BOX} ${PATCH_BOX}" width="960" height="960">${patchArt('p', ring)}</svg>`
