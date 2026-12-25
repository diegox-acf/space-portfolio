import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Announcer } from '../../src/ui/announcer.tsx'
import { Share } from '../../src/universe/system/card/share.tsx'
import { Transmission } from '../../src/universe/system/card/transmission.tsx'

// contracts/landing-dom.md › Share, › Contact.
const url = () => `${window.location.origin}/stack`
const define = (name: 'share' | 'clipboard', value: unknown) =>
  Object.defineProperty(navigator, name, { value, configurable: true })
let user: ReturnType<typeof userEvent.setup>
beforeEach(() => {
  user = userEvent.setup()
})
afterEach(() => {
  cleanup()
  define('share', undefined)
})

const press = () => user.click(screen.getByRole('button', { name: 'Share' }))

describe('Share', () => {
  test('on touch, the device’s own sheet', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    define('share', share)
    render(<Share path="/stack" title="Stack" coarse />)
    await press()
    expect(share).toHaveBeenCalledWith({ title: 'Stack', url: url() })
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
  })

  test('closing the sheet does nothing more', async () => {
    define('share', vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError')))
    const writeText = vi.fn()
    define('clipboard', { writeText })
    render(<Share path="/stack" title="Stack" coarse />)
    await press()
    expect(writeText).not.toHaveBeenCalled()
  })

  test('on a laptop it copies, says so and announces it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    define('clipboard', { writeText })
    define('share', vi.fn())
    render(
      <>
        <Announcer />
        <Share path="/stack" title="Stack" coarse={false} />
      </>,
    )
    await press()
    expect(writeText).toHaveBeenCalledWith(url())
    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Link copied'))
  })

  test('copying refused: the address in a field, selected', async () => {
    define('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('denied')) })
    render(
      <>
        <Announcer />
        <Share path="/stack" title="Stack" coarse={false} />
      </>,
    )
    await press()
    const field = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Link' })
    expect(field).toHaveValue(url())
    expect(field).toHaveAttribute('readonly')
    expect(field).toHaveFocus()
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, url().length])
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Copy the link from the field'),
    )
  })
})

describe('Transmission', () => {
  test('a real mail link that opens at once; the text changes', async () => {
    render(<Announcer />)
    render(<Transmission link={{ label: 'Email', href: 'mailto:hi@example.com', kind: 'email' }} />)
    const link = screen.getByRole('link', { name: /Email/ })
    expect(link).toHaveAttribute('href', 'mailto:hi@example.com')
    expect(link).toHaveTextContent('hi@example.com')
    let prevented = true
    link.addEventListener('click', (event) => {
      prevented = event.defaultPrevented
      event.preventDefault()
    })
    await user.click(link)
    expect(prevented).toBe(false)
    expect(link).toHaveAttribute('data-transmission', 'sending')
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Sending the transmission…'),
    )
  })

  test('a placeholder address is text', () => {
    render(<Transmission link={{ label: 'Email', href: '[Email address]', kind: 'email' }} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('[Email address]')).toBeInTheDocument()
  })
})
