import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Markdown } from '../../src/ui/markdown.tsx'

// data-model.md › Rules V7: only https:, mailto: and site paths stay links.
describe('Markdown', () => {
  test('renders emphasis and paragraphs', () => {
    const { container } = render(<Markdown>{'Built the **billing** service.'}</Markdown>)
    expect(container.querySelector('strong')?.textContent).toBe('billing')
  })

  test('raw HTML and <script> are shown as text and never run', () => {
    const { container } = render(
      <Markdown>{'Hello <b>bold</b> <script>alert(1)</script>'}</Markdown>,
    )
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
  })

  test('a javascript: link is not a link', () => {
    render(<Markdown>{'[click](javascript:alert(1))'}</Markdown>)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('click')).toBeInTheDocument()
  })

  test.each(['http://example.com', 'ftp://example.com', '//evil.example'])(
    '%s is not a link',
    (href) => {
      render(<Markdown>{`[site](${href})`}</Markdown>)
      expect(screen.queryByRole('link')).toBeNull()
    },
  )

  test.each([
    ['https://example.com/a', 'https://example.com/a'],
    ['mailto:hi@example.com', 'mailto:hi@example.com'],
    ['/projects/project-1', '/projects/project-1'],
  ])('%s stays a link', (href, expected) => {
    render(<Markdown>{`[go](${href})`}</Markdown>)
    expect(screen.getByRole('link', { name: 'go' })).toHaveAttribute('href', expected)
  })

  test('a placeholder in brackets stays plain text', () => {
    render(<Markdown>{'[Short bio]'}</Markdown>)
    expect(screen.getByText('[Short bio]')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
