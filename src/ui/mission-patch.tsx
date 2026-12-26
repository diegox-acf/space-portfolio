import { useId } from 'react'
import { profile } from '../../content/profile.ts'
import { palette } from '../../tokens/generated/tokens.ts'

const SIZES = { small: 'patch-small', medium: 'patch-medium', large: 'patch-large' } as const

type Props = {
  size?: keyof typeof SIZES
  /** Only the About page header gives the patch a name (docs/design/components.md). */
  label?: string
  className?: string
}

/** The mission patch: ring text, black hole, DIEGO✦ banner (explorations/ui-kit.html). */
export function MissionPatch({ size = 'small', label, className = '' }: Props) {
  const ring = `${useId()}-ring`
  const text = `${profile.fullName} · EST. ${profile.careerStartYear} ·`.toUpperCase()
  return (
    <svg
      viewBox="0 0 240 240"
      className={`${SIZES[size]} shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path id={ring} d="M 120 120 m -91 0 a 91 91 0 1 1 182 0 a 91 91 0 1 1 -182 0" fill="none" />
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
      <text fontSize="12.5" fontWeight="800" letterSpacing="2.6" fill={palette.ink}>
        <textPath href={`#${ring}`}>{text}</textPath>
      </text>
      {/* The black hole: the disk passes behind and in front of the shadow. */}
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
        <path d="M -170 0 A 170 44 0 0 0 170 0" fill="none" stroke={palette.red} strokeWidth="22" />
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
      <text
        x="110"
        y="168"
        textAnchor="middle"
        fontSize="18"
        fontWeight="900"
        letterSpacing="1"
        fill={palette.ink}
      >
        DIEGO
      </text>
      <path
        transform="translate(156 161) scale(0.11)"
        d="M0 -46 C 5 -10 10 -5 46 0 C 10 5 5 10 0 46 C -5 10 -10 5 -46 0 C -10 -5 -5 -10 0 -46 Z"
        fill={palette.sun}
        stroke={palette.ink}
        strokeWidth="8"
      />
    </svg>
  )
}
