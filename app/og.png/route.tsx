import { ImageResponse } from 'next/og'
import { profile } from '../../content/index.ts'
import { palette } from '../../tokens/generated/tokens.ts'

export const dynamic = 'force-static'

// The link-preview image (FR-023, research R7): the mission patch on the night sky, 1200 × 630.
// ImageResponse can't follow an SVG textPath, so the ring text is placed letter by letter. Its
// built-in font has only 400 and 700, so bold is 700.
const WIDTH = 1200
const HEIGHT = 630
// ImageResponse can't read the CSS tokens, so the image's own sizes are named here.
const SIDE_PADDING = 80
const WORDMARK_SHADOW = 6
const PATCH = 480 // the patch art is drawn on a 240 grid (src/ui/mission-patch.tsx), so × 2
const SCALE = PATCH / 240
const RING_RADIUS = 91 * SCALE
const SPARK =
  'M0 -46 C 5 -10 10 -5 46 0 C 10 5 5 10 0 46 C -5 10 -10 5 -46 0 C -10 -5 -5 -10 0 -46 Z'

/** Each letter of the ring text with its place and turn, clockwise from the top. */
function ringLetters(text: string) {
  const letters = [...text]
  const box = 30
  return letters.map((char, i) => {
    const turn = (i / letters.length) * 360
    const angle = (turn * Math.PI) / 180
    return {
      char,
      turn,
      left: PATCH / 2 + RING_RADIUS * Math.sin(angle) - box / 2,
      top: PATCH / 2 - RING_RADIUS * Math.cos(angle) - box / 2,
      box,
    }
  })
}

function Patch() {
  const ring = `${profile.fullName} · EST. ${profile.careerStartYear} · `.toUpperCase()
  return (
    <div style={{ display: 'flex', position: 'relative', width: PATCH, height: PATCH }}>
      <svg width={PATCH} height={PATCH} viewBox="0 0 240 240">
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
        <g transform="translate(120 106) scale(0.37)">
          <path
            d="M -170 0 A 170 44 0 0 1 170 0"
            fill="none"
            stroke={palette.orange}
            strokeWidth="22"
          />
          <path d="M -96 2 A 96 96 0 0 1 96 2" fill="none" stroke={palette.sun} strokeWidth="12" />
          <circle r="66" fill="none" stroke={palette.sun} strokeWidth="3" />
          <circle r="61" fill={palette.void} stroke={palette.ink} strokeWidth="4" />
          <path
            d="M -170 0 A 170 44 0 0 0 170 0"
            fill="none"
            stroke={palette.red}
            strokeWidth="22"
          />
        </g>
        <rect
          x="62"
          y="146"
          width="116"
          height="30"
          rx="5"
          fill={palette.orange}
          stroke={palette.ink}
          strokeWidth="3"
        />
        <path
          transform="translate(156 161) scale(0.11)"
          d={SPARK}
          fill={palette.sun}
          stroke={palette.ink}
          strokeWidth="8"
        />
      </svg>
      {ringLetters(ring).map(({ char, turn, left, top, box }, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left,
            top,
            width: box,
            height: box,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `rotate(${turn}deg)`,
            color: palette.ink,
            fontSize: 25,
            fontWeight: 700,
          }}
        >
          {char}
        </div>
      ))}
      <div
        style={{
          position: 'absolute',
          left: 62 * SCALE,
          top: 146 * SCALE,
          width: 94 * SCALE,
          height: 30 * SCALE,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: palette.ink,
          fontSize: 36,
          fontWeight: 700,
          letterSpacing: 2,
        }}
      >
        DIEGO
      </div>
    </div>
  )
}

export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 64,
        padding: `0 ${SIDE_PADDING}px`,
        background: palette.sky,
      }}
    >
      <Patch />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            color: palette.sun,
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: 3,
          }}
        >
          {profile.fullName.toUpperCase()}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            color: palette.cream,
            fontSize: 120,
            fontWeight: 700,
            textShadow: `${WORDMARK_SHADOW}px ${WORDMARK_SHADOW}px 0 ${palette.red}`,
          }}
        >
          DIEGO
          <svg width="80" height="80" viewBox="-50 -50 100 100">
            <path d={SPARK} fill={palette.sun} stroke={palette.ink} strokeWidth="8" />
          </svg>
        </div>
      </div>
    </div>,
    { width: WIDTH, height: HEIGHT },
  )
}
