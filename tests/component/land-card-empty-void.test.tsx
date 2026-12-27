import { render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import DevNullPage from '../../app/dev/null/page.tsx'
import { CardContents } from '../../src/universe/system/card/contents.tsx'

// Feature 006, quickstart 19: content without abandoned projects keeps the field, in both places.
vi.mock('../../content/dev-null.ts', () => ({ devNull: [] }))

test.each([
  ['the card', () => <CardContents id="/dev/null" />, 'Nothing has fallen in yet.'],
  ['the plain page', () => <DevNullPage />, null],
] as const)('%s with nothing that fell in: it says so, and can still be fed', (_, page, says) => {
  const { container } = render(page())
  if (says) expect(screen.getByText(says)).toBeInTheDocument()
  expect(within(container).queryByText('Lessons')).toBeNull()
  expect(screen.getByRole('textbox', { name: 'Feed the void' })).toBeInTheDocument()
})
