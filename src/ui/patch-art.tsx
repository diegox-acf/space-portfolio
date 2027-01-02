import { profile } from '../../content/profile.ts'
import { palette } from '../../tokens/generated/tokens.ts'

// The mission patch without its words (P2 of space-polish-study.html, D-166), on a grid of 240: the pages
// write the words as SVG text, the link-preview picture letter by letter.

/** The words on the ring: the name over the top, the year under it. */
export const RING_WORDS = {
  top: profile.fullName.toUpperCase(),
  bottom: `EST. ${profile.careerStartYear}`.toUpperCase(),
}
export const BANNER_WORD = profile.nickname.toUpperCase()

export const BANNER = { x: 59, y: 142, width: 122, height: 31 }

const SPARK =
  'M0 -46 C 5 -10 10 -5 46 0 C 10 5 5 10 0 46 C -5 10 -10 5 -46 0 C -10 -5 -5 -10 0 -46 Z'
/** The middle of each star: x, y and radius. */
const STARS = [
  [84, 74, 1.6],
  [150, 66, 2],
  [168, 90, 1.4],
  [72, 138, 1.5],
  [170, 138, 1.8],
] as const

/** A plain function, not a component: the link preview's drawer doesn't know components inside an SVG. */
export const patchArt = () => (
  <g>
    <circle cx="120" cy="120" r="116" fill={palette.ink} />
    <circle
      cx="120"
      cy="120"
      r="108"
      fill={palette.cream}
      stroke={palette.orange}
      strokeWidth="5"
    />
    <circle cx="120" cy="120" r="76" fill={palette.sky} stroke={palette.ink} strokeWidth="4" />
    {/* One spark on each side, where the name ends and the year begins. */}
    {[44.1, 195.9].map((x) => (
      <path
        key={x}
        transform={`translate(${x} 177.2) scale(0.12)`}
        d={SPARK}
        fill={palette.sun}
        stroke={palette.ink}
        strokeWidth="8"
      />
    ))}
    {STARS.map(([x, y, r]) => (
      <circle key={x} cx={x} cy={y} r={r} fill={palette.cream} />
    ))}
    {/* The black hole: the disk passes behind and in front of the shadow. */}
    <g transform="translate(120 104) scale(0.4)">
      <path
        d="M -170 0 A 170 44 0 0 1 170 0"
        fill="none"
        stroke={palette.orange}
        strokeWidth="22"
      />
      <path d="M -96 2 A 96 96 0 0 1 96 2" fill="none" stroke={palette.sun} strokeWidth="12" />
      <circle r="66" fill="none" stroke={palette.sun} strokeWidth="3" />
      <circle r="61" fill={palette.void} stroke={palette.ink} strokeWidth="4" />
      <path d="M -170 0 A 170 44 0 0 0 170 0" fill="none" stroke={palette.red} strokeWidth="22" />
    </g>
    <rect {...BANNER} rx="5" fill={palette.orange} stroke={palette.ink} strokeWidth="3" />
  </g>
)
