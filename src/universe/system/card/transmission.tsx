'use client'

// The email button (contracts/landing-dom.md › Contact): a plain mail link, so the mail app opens
// straight away; the "transmission" only decorates it. A placeholder address is text.
import { useEffect, useState } from 'react'
import type { Link } from '../../../../content/schema.ts'
import { motion } from '../../../../tokens/generated/tokens.ts'
import { safeHref } from '../../../lib/links.ts'
import { announce } from '../../../ui/announcer.tsx'

const SAYS = {
  none: 'Press to send a transmission',
  sending: 'Sending the transmission…',
  sent: 'Transmission sent: your mail app opens',
} as const

const addressOf = (href: string) => href.replace(/^mailto:/, '').replace(/\?.*$/, '')

export function Transmission({ link }: { link: Link }) {
  const [state, setState] = useState<keyof typeof SAYS>('none')
  useEffect(() => {
    if (state !== 'sending') return
    const timer = setTimeout(() => {
      setState('sent')
      announce(SAYS.sent)
    }, motion.duration.transmission)
    return () => clearTimeout(timer)
  }, [state])

  const href = safeHref(link.href)
  const address = <span className="mail-address">{addressOf(link.href)}</span>
  if (!href)
    return (
      <p className="mail">
        <span className="mail-label">{link.label}</span>
        {address}
      </p>
    )
  return (
    <a
      className="mail mail-link"
      href={href}
      data-transmission={state}
      onClick={() => {
        setState('sending')
        announce(SAYS.sending)
      }}
    >
      <span className="mail-label">{link.label}</span>
      {address}
      <span className="mail-says">{SAYS[state]}</span>
      <span className="mail-waves" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </a>
  )
}
