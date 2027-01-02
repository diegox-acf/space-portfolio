import { ImageResponse } from 'next/og'
import { PATCH_BOX, patchFile, RING } from '../../src/lib/planet-404-art.ts'
import { ringLetters } from '../../src/lib/ring-letters.ts'
import { palette } from '../../tokens/generated/tokens.ts'

export const dynamic = 'force-static'

// The same patch as a PNG. As in og.png, the ring's text is placed letter by letter.
const SIZE = 960
const SCALE = SIZE / PATCH_BOX
const BOX = 60
const art = `data:image/svg+xml,${encodeURIComponent(patchFile(false))}`

export function GET() {
  return new ImageResponse(
    <div style={{ display: 'flex', position: 'relative', width: SIZE, height: SIZE }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page */}
      <img src={art} width={SIZE} height={SIZE} alt="" />
      {ringLetters(RING.text, SIZE / 2, RING.radius * SCALE, BOX).map(
        ({ char, turn, left, top }, i) => (
          <div
            key={i}
            style={{
              ...{ position: 'absolute', left, top, width: BOX, height: BOX, display: 'flex' },
              ...{ alignItems: 'center', justifyContent: 'center' },
              ...{ transform: `rotate(${turn}deg)`, color: palette.ink },
              ...{ fontSize: 52, fontWeight: 700 },
            }}
          >
            {char}
          </div>
        ),
      )}
    </div>,
    { width: SIZE, height: SIZE },
  )
}
