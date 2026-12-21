import Link from 'next/link'
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react'

type Look = { variant?: 'primary' | 'secondary'; small?: boolean }

const classes = ({ variant = 'secondary', small }: Look, extra = '') =>
  `btn btn-${variant}${small ? ' btn-small' : ''} ${extra}`.trim()

/**
 * Button (B4): lifts with red and teal outlines on hover, drops onto its shadow on press; only
 * colour changes under `calm`. A small button keeps a 44 px touch area around its 36 px pill.
 */
export function Button({
  variant,
  small,
  className,
  children,
  type = 'button',
  ...rest
}: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes({ variant, small }, className)} {...rest}>
      <span className="btn-face">{children}</span>
    </button>
  )
}

/** A link drawn as a button, for actions that go to another page. */
export function ButtonLink({
  href,
  variant,
  small,
  className,
  children,
  onClick,
}: Look & {
  href: string
  className?: string
  children: ReactNode
  onClick?: MouseEventHandler<HTMLAnchorElement>
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={classes({ variant, small }, className)}
      onClick={onClick}
    >
      <span className="btn-face">{children}</span>
    </Link>
  )
}
