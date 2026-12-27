import { render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { reveal } from '../../src/universe/system/card/use-keyboard.ts'

// Feature 006, void-dom.md › The field: what is typed in stays in view (WCAG 2.4.11).
const at = (top: number, bottom: number) => ({ top, bottom }) as DOMRect
const boxes = new Map<string, DOMRect>()

afterEach(() => vi.restoreAllMocks())

/** A paper from 100 to `end`; the form from 300 to 480, its field from 330 to 374. */
function sheet(end: number) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return boxes.get(this.tagName) ?? at(0, 0)
  })
  boxes.set('DIV', at(100, end)).set('FORM', at(300, 480)).set('INPUT', at(330, 374))
  render(
    <div data-testid="paper">
      <form>
        <input aria-label="field" />
        <button type="submit">send</button>
      </form>
    </div>,
  )
  return screen.getByTestId('paper')
}

test('the whole form, when there is room for it', () => {
  const paper = sheet(400)
  screen.getByRole('textbox').focus()
  reveal(paper)
  expect(paper.scrollTop).toBe(80)
})

test('a sheet shorter than the form: the field, never past it', () => {
  const paper = sheet(180)
  screen.getByRole('textbox').focus()
  reveal(paper)
  expect(330 - paper.scrollTop).toBe(108)
})

test('in view already, or only the button has the focus: nothing moves', () => {
  const paper = sheet(500)
  screen.getByRole('textbox').focus()
  reveal(paper)
  expect(paper.scrollTop).toBe(0)
  boxes.set('DIV', at(100, 400))
  screen.getByRole('button').focus()
  reveal(paper)
  expect(paper.scrollTop).toBe(0)
})
