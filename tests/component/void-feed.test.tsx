import { act, fireEvent, render, screen } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { VoidFeedPlain } from '../../src/plain/void-feed-plain.tsx'
import { createVoidStore } from '../../src/state/void-store.ts'
import { VoidFeed } from '../../src/ui/void-feed.tsx'

// Feature 006, void-dom.md › The field (FR-011 to FR-015).
const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Feed the void' })
const button = () => screen.getByRole('button', { name: 'Feed the void' })
const status = () => screen.getByRole('status')
const FAMILY = '👨‍👩‍👧'

/** Types as a browser does: the value first, then the event that tells how. */
function type(value: string, { inputType = 'insertText', isComposing = false, caret = -1 } = {}) {
  const input = field()
  input.value = value
  input.setSelectionRange(caret < 0 ? value.length : caret, caret < 0 ? value.length : caret)
  act(() => {
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType, isComposing }))
  })
}
const send = () => fireEvent.submit(field().closest('form')!)
const pointer = (coarse: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: coarse && query === '(pointer: coarse)',
    addEventListener: () => {},
    removeEventListener: () => {},
  }))

let store: ReturnType<typeof createVoidStore>
const feed = vi.fn((text: string) => store.getState().feed(text))
const eatAll = () =>
  act(async () => {
    for (const { id } of store.getState().meals) store.getState().eaten(id)
    await Promise.resolve()
  })

beforeEach(() => {
  store = createVoidStore()
  pointer(false)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  feed.mockClear()
})

describe('the field', () => {
  test('labelled, described, and nothing for the browser to keep, complete or correct', () => {
    render(<VoidFeed feed={feed} />)
    const input = field()
    expect(input).toHaveAccessibleDescription('nothing is sent anywhere · 60 characters at most')
    expect(input).toHaveAttribute('placeholder', 'type anything; the void will take it')
    expect(input).toHaveAttribute('autocomplete', 'off')
    expect(input).toHaveAttribute('spellcheck', 'false')
    expect(input).toHaveAttribute('autocapitalize', 'off')
    expect(input).toHaveAttribute('autocorrect', 'off')
    expect(input).toHaveAttribute('enterkeyhint', 'send')
    expect(input).not.toHaveAttribute('name')
    expect(input.form).not.toHaveAttribute('action')
    expect(status()).toBeEmptyDOMElement()
  })

  test('not in the HTML, so there is none without JavaScript', async () => {
    expect(renderToString(<VoidFeed feed={feed} />)).toBe('')
    const box = document.body.appendChild(document.createElement('div'))
    const root = await act(async () => hydrateRoot(box, <VoidFeed feed={feed} />))
    expect(field()).toBeInTheDocument()
    act(() => root.unmount())
    box.remove()
  })

  test('a text goes to the void; the field empties and keeps the focus; then it says so', async () => {
    render(<VoidFeed feed={feed} />)
    field().focus()
    type('  my monday meeting ')
    send()
    expect(feed).toHaveBeenCalledExactlyOnceWith('my monday meeting')
    expect(field()).toHaveValue('')
    expect(field()).toHaveFocus()
    expect(status()).toBeEmptyDOMElement()
    await eatAll()
    expect(status()).toHaveTextContent('Eaten. 0 bytes kept.')
  })

  test('the button does the same, and gives the focus back to the field', () => {
    render(<VoidFeed feed={feed} />)
    type('x')
    button().focus()
    fireEvent.click(button())
    expect(feed).toHaveBeenCalledOnce()
    expect(field()).toHaveFocus()
  })

  test('on a phone the focus leaves the field, so its keyboard closes', () => {
    pointer(true)
    render(<VoidFeed feed={feed} />)
    field().focus()
    type('y')
    send()
    expect(button()).toHaveFocus()
  })

  test('nothing, or only spaces: nothing happens', () => {
    render(<VoidFeed feed={feed} />)
    send()
    type('   ')
    send()
    expect(feed).not.toHaveBeenCalled()
    expect(field()).toHaveValue('   ')
  })

  test('Enter held down sends once', () => {
    render(<VoidFeed feed={feed} />)
    expect(fireEvent.keyDown(field(), { key: 'Enter' })).toBe(true)
    expect(fireEvent.keyDown(field(), { key: 'Enter', repeat: true })).toBe(false)
    expect(fireEvent.keyDown(field(), { key: 'a', repeat: true })).toBe(true)
  })

  test('three at a time: the fourth stays in the field, and it says to wait', async () => {
    render(<VoidFeed feed={feed} />)
    for (const text of ['one', 'two', 'three', 'four']) {
      type(text)
      send()
    }
    expect(field()).toHaveValue('four')
    expect(status()).toHaveTextContent('Still chewing. One moment.')
    // Asked again: new words, so a screen reader says them again.
    const said = status().firstChild
    send()
    expect(status()).toHaveTextContent('Still chewing. One moment.')
    expect(status().firstChild).not.toBe(said)
    await eatAll()
    send()
    expect(field()).toHaveValue('')
    expect(store.getState().meals.map((meal) => meal.text)).toEqual(['four'])
  })

  test('its message goes after 4 seconds, so it is said again next time', async () => {
    vi.useFakeTimers()
    render(<VoidFeed feed={feed} />)
    type('x')
    send()
    await eatAll()
    expect(status()).not.toBeEmptyDOMElement()
    act(() => vi.advanceTimersByTime(3900))
    expect(status()).not.toBeEmptyDOMElement()
    act(() => vi.advanceTimersByTime(200))
    expect(status()).toBeEmptyDOMElement()
  })

  test('a trip away ends a text: nothing was eaten, nothing is said', async () => {
    render(<VoidFeed feed={feed} />)
    type('x')
    send()
    await act(async () => {
      store.getState().clear()
      await Promise.resolve()
    })
    expect(status()).toBeEmptyDOMElement()
  })
})

describe('60 signs', () => {
  const full = 'x'.repeat(60)

  test('a longer paste keeps the first 60, never half of one', () => {
    render(<VoidFeed feed={feed} />)
    type('ab'.repeat(40), { inputType: 'insertFromPaste' })
    expect(field()).toHaveValue('ab'.repeat(30))
    // Over a full field, all of it selected.
    type(FAMILY.repeat(70))
    expect(field()).toHaveValue(FAMILY.repeat(60))
  })

  test('a sign typed into a full field is turned down, in the middle too', () => {
    render(<VoidFeed feed={feed} />)
    type(full)
    type(`${full}y`)
    expect(field()).toHaveValue(full)
    type(`${'x'.repeat(10)}y${'x'.repeat(50)}`, { caret: 11 })
    expect(field()).toHaveValue(full)
    expect(field().selectionStart).toBe(10)
  })

  test('it says so when something was left out, once for a full field', () => {
    render(<VoidFeed feed={feed} />)
    type(full)
    expect(status()).toBeEmptyDOMElement()
    type(`${full}y`)
    expect(status()).toHaveTextContent('60 characters at most. The rest was left out.')
    const said = status().firstChild
    type(`${full}z`)
    expect(status().firstChild).toBe(said)
  })

  test('a word still being composed is cut when it is done', () => {
    render(<VoidFeed feed={feed} />)
    type(`${full}かな`, { inputType: 'insertCompositionText', isComposing: true })
    expect(field()).toHaveValue(`${full}かな`)
    fireEvent.compositionEnd(field())
    expect(field()).toHaveValue(full)
  })
})

describe('on the plain page', () => {
  test('eaten in the field; a browser that can’t animate just empties it', async () => {
    const { container } = render(<VoidFeedPlain />)
    type('<b>hi</b>')
    await act(async () => {
      send()
      await Promise.resolve()
    })
    expect(field()).toHaveValue('')
    await vi.waitFor(() => expect(status()).toHaveTextContent('Eaten. 0 bytes kept.'))
    expect(container.querySelector('.void-swallow')).toBeNull()
  })

  test('letters as typed, hidden from assistive technology; one text at a time; typing on ends it', async () => {
    const cancels: (() => void)[] = []
    Element.prototype.animate = function animate() {
      let reject = () => {}
      const finished = new Promise<Animation>((_, no) => {
        reject = () => no(new DOMException('cancelled', 'AbortError'))
      })
      cancels.push(() => reject())
      return { finished, cancel: () => reject() } as unknown as Animation
    }
    const { container } = render(<VoidFeedPlain />)
    type('<b>hi</b>')
    send()
    const layer = container.querySelector('.void-swallow')!
    expect(layer).toHaveAttribute('aria-hidden', 'true')
    expect(layer.querySelector('b')).toBeNull()
    expect(layer).toHaveTextContent('<b>hi</b>')
    // Another one waits in the field.
    field().value = 'two'
    send()
    expect(field()).toHaveValue('two')
    expect(status()).toHaveTextContent('Still chewing. One moment.')
    await act(async () => {
      type('two!')
      await new Promise((resolve) => setTimeout(resolve))
    })
    expect(container.querySelector('.void-swallow')).toBeNull()
    expect(cancels).toHaveLength(1)
    expect(status()).toHaveTextContent('Eaten. 0 bytes kept.')
    Reflect.deleteProperty(Element.prototype, 'animate')
  })
})
