import { ImageResponse } from 'next/og'
import { profile } from '../../content/index.ts'
import { arcLetters } from '../../src/lib/ring-letters.ts'
import { BANNER, BANNER_WORD, patchArt, RING_WORDS } from '../../src/ui/patch-art.tsx'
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
const PATCH = 480 // the patch art is drawn on a 240 grid (src/ui/patch-art.tsx), so × 2
const SCALE = PATCH / 240
const RING_RADIUS = 95 * SCALE // the middle of the letters
const LETTER = 30
const LETTER_ROOM = 12 * SCALE
const SPARK =
  'M0 -46 C 5 -10 10 -5 46 0 C 10 5 5 10 0 46 C -5 10 -10 5 -46 0 C -10 -5 -5 -10 0 -46 Z'

function Patch() {
  const letters = (['top', 'bottom'] as const).flatMap((side) =>
    arcLetters(RING_WORDS[side], {
      half: PATCH / 2,
      radius: RING_RADIUS,
      box: LETTER,
      step: LETTER_ROOM,
      side,
    }),
  )
  return (
    <div style={{ display: 'flex', position: 'relative', width: PATCH, height: PATCH }}>
      <svg width={PATCH} height={PATCH} viewBox="0 0 240 240">
        {patchArt()}
      </svg>
      {letters.map(({ char, turn, left, top }, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left,
            top,
            width: LETTER,
            height: LETTER,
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
          left: BANNER.x * SCALE,
          top: BANNER.y * SCALE,
          width: BANNER.width * SCALE,
          height: BANNER.height * SCALE,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: palette.ink,
          fontSize: 40,
          fontWeight: 700,
          letterSpacing: 4,
        }}
      >
        {BANNER_WORD}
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
