import { useId } from 'react'
import { palette } from '../../tokens/generated/tokens.ts'
import { BANNER_WORD, patchArt, RING_WORDS } from './patch-art.tsx'

const SIZES = { small: 'patch-small', medium: 'patch-medium', large: 'patch-large' } as const

/** Two half rings that both read from left to right. `middle` is the length to the middle of the words. */
const TOP = { d: 'M120 211a91 91 0 1 1 0-182a91 91 0 1 1 0 182', middle: 91 * Math.PI }
const BOTTOM = { d: 'M20 120a100 100 0 0 0 200 0', middle: 50 * Math.PI }
/** The room of one letter: with it the words are as long in every font. */
const LETTER = 11.5

type Props = {
  size?: keyof typeof SIZES
  /** Only the About page header gives the patch a name (docs/design/components.md). */
  label?: string
  className?: string
}

/** The mission patch: the name and the year on its ring, the black hole, the nickname on a banner. */
export function MissionPatch({ size = 'small', label, className = '' }: Props) {
  const id = useId()
  return (
    <svg
      viewBox="0 0 240 240"
      className={`${SIZES[size]} shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {patchArt()}
      {(
        [
          [TOP, RING_WORDS.top],
          [BOTTOM, RING_WORDS.bottom],
        ] as const
      ).map(([{ d, middle }, words], i) => {
        const length = words.length * LETTER
        return (
          <g key={d}>
            <path id={`${id}-${i}`} d={d} fill="none" />
            <text fontSize="12.5" fontWeight="800" fill={palette.ink}>
              <textPath
                href={`#${id}-${i}`}
                startOffset={Math.round(middle - length / 2)}
                textLength={length}
              >
                {words}
              </textPath>
            </text>
          </g>
        )
      })}
      <text
        x="121"
        y="164.5"
        textAnchor="middle"
        fontSize="20"
        fontWeight="900"
        letterSpacing="2"
        fill={palette.ink}
      >
        {BANNER_WORD}
      </text>
    </svg>
  )
}
