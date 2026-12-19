import ReactMarkdown, { type Components } from 'react-markdown'
import { safeHref } from '../lib/links.ts'
import { InkLink } from './ink-link.tsx'

// Raw HTML is dropped; headings and images keep only their text, so content cannot break the page
// outline or load outside files. Only https:, mailto: and site paths stay links (data-model.md › V7).
const components: Components = {
  a: ({ href, children }) => {
    const safe = safeHref(href)
    return safe ? <InkLink href={safe}>{children}</InkLink> : <span>{children}</span>
  },
}

const DROPPED = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img']

/** Markdown from content files, rendered at build time. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={`prose-ink ${className ?? ''}`.trim()}>
      <ReactMarkdown skipHtml disallowedElements={DROPPED} unwrapDisallowed components={components}>
        {children}
      </ReactMarkdown>
    </div>
  )
}
