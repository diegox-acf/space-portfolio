import type { ReactNode } from 'react'

/** A plain page: one h1 and its content. */
export function PageFrame({
  title,
  lead,
  children,
}: {
  title: string
  lead?: ReactNode
  children?: ReactNode
}) {
  return (
    <main id="main" tabIndex={-1} className="page">
      <h1 className="page-title">{title}</h1>
      {lead ? <div className="page-lead">{lead}</div> : null}
      {children}
    </main>
  )
}
