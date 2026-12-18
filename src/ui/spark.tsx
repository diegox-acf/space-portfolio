import { palette } from '../../tokens/generated/tokens.ts'

/** The ✦ spark: sun fill, ink outline. Decorative. */
export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true" focusable="false">
      <path
        d="M0 -46 C 5 -10 10 -5 46 0 C 10 5 5 10 0 46 C -5 10 -10 5 -46 0 C -10 -5 -5 -10 0 -46 Z"
        fill={palette.sun}
        stroke={palette.ink}
        strokeWidth="8"
        strokeLinejoin="round"
      />
    </svg>
  )
}
