import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { offCv } from '../../content/off-cv.ts'
import { devNull, nowItems, nowUpdatedAt, projects, roles } from '../../content/index.ts'
import { resetSound, soundMuted, soundStarts } from '../../src/state/sound.ts'
import { PLANET_404 } from '../../src/lib/planet-404.ts'
import { isFound, resetFound } from '../../src/state/found-404.ts'
import { announce } from '../../src/ui/announcer.tsx'
import { LostFound } from '../../src/universe/system/card/lost-found.tsx'
import { LandCard, type LandCardProps } from '../../src/universe/system/card/land-card.tsx'

vi.mock('../../src/ui/announcer.tsx', () => ({ announce: vi.fn() }))

// contracts/landing-dom.md › The card, › Focus; FR-022 to FR-025.
afterEach(() => cleanup())

function show(over: Partial<LandCardProps> = {}) {
  const props: LandCardProps = {
    id: projects[0] ? `/projects/${projects[0].slug}` : '/about',
    closing: false,
    coarse: false,
    origin: () => null,
    onTakeOff: vi.fn(),
    onNext: vi.fn(),
    onPlain: vi.fn(),
    onLink: vi.fn(),
    ...over,
  }
  return { props, ...render(<LandCard {...props} />) }
}

/** jsdom has no AnimationEvent, so React listens for the prefixed name there. */
const ended = (element: Element) => {
  for (const name of ['animationend', 'webkitAnimationEnd'])
    fireEvent(element, new Event(name, { bubbles: true }))
}

describe('LandCard', () => {
  test('it opens once, and take-off has its own closing', () => {
    const { container, rerender, props } = show()
    const card = container.querySelector('.land-card')!
    expect(card).toHaveAttribute('data-opening')
    // A child's animation says nothing about the card.
    ended(card.querySelector('.land-scroll')!)
    expect(card).toHaveAttribute('data-opening')
    ended(card)
    expect(card).not.toHaveAttribute('data-opening')
    rerender(<LandCard {...props} closing />)
    expect(card).toHaveAttribute('data-closing')
    expect(card).not.toHaveAttribute('data-opening')
  })

  test('a dialog named by its heading, which takes the focus; not modal, for the menu is beside it (D-180)', () => {
    show()
    const dialog = screen.getByRole('dialog', { name: projects[0]!.title })
    expect(dialog).not.toHaveAttribute('aria-modal')
    const heading = within(dialog).getByRole('heading', { level: 2 })
    expect(heading).toHaveAttribute('id', 'land-title')
    expect(heading).toHaveFocus()
  })

  test('the footer: Take off, Next mission, Share, Plain view, in that order', () => {
    const { container } = show()
    const footer = container.querySelector<HTMLElement>('.land-actions')!
    const controls = [...footer.querySelectorAll('button, a')].map((el) => el.textContent)
    expect(controls[0]).toContain('Take off')
    expect(controls[1]).toContain('Next mission')
    expect(controls[2]).toBe('Share')
    expect(controls[3]).toBe('Plain view')
    const takeOff = within(footer).getByRole('button', { name: 'Take off' })
    expect(takeOff).toHaveAttribute('aria-keyshortcuts', 'Escape')
    expect(within(footer).getByRole('link', { name: 'Plain view' })).toHaveAttribute(
      'href',
      `/projects/${projects[0]!.slug}`,
    )
  })

  test('Next mission only on missions, and it names the next one', async () => {
    const { props } = show()
    await userEvent.click(screen.getByRole('button', { name: /Next mission/ }))
    expect(props.onNext).toHaveBeenCalledWith(`/projects/${projects[1]!.slug}`)
    cleanup()
    show({ id: '/about' })
    expect(screen.queryByRole('button', { name: /Next mission/ })).toBeNull()
  })

  test('the black hole’s card: every project that fell in, one level down (feature 006, FR-008)', () => {
    show({ id: '/dev/null' })
    const dialog = screen.getByRole('dialog', { name: 'Things that fell in' })
    expect(within(dialog).getByText('/dev/null')).toHaveClass('kicker')
    const names = within(dialog).getAllByRole('heading', { level: 3 })
    expect(names.map((el) => el.textContent)).toEqual(devNull.map((entry) => entry.name))
    for (const { years, whyAbandoned, lessons, lastCommit } of devNull)
      for (const text of [years, whyAbandoned, ...lessons, lastCommit ?? years])
        expect(dialog).toHaveTextContent(text)
    expect(within(dialog).getAllByRole('heading', { level: 4 })).toHaveLength(devNull.length)
    expect(within(dialog).queryByText('Fell in')).toBeNull()
  })

  test('the comet’s card: how fresh it is, first (feature 007, FR-011)', () => {
    const { container } = show({ id: '/now' })
    const [first, ...others] = container.querySelectorAll('.kicker')
    expect(first).toHaveTextContent(`Comet · now · updated ${nowUpdatedAt}`)
    expect(others).toHaveLength(nowItems.length)
    // The date is said once: no line of its own under the title any more.
    const dialog = screen.getByRole('dialog', { name: 'Passing through' })
    expect(dialog.textContent.split(nowUpdatedAt)).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 2 }).nextElementSibling).not.toHaveClass(
      'card-meta',
    )
  })

  test('Take off and Plain view say so', async () => {
    const { props } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Take off' }))
    expect(props.onTakeOff).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('link', { name: 'Plain view' }))
    expect(props.onPlain).toHaveBeenCalledOnce()
  })

  test('without a menu beside it Tab goes around inside the card, both ways', async () => {
    const user = userEvent.setup()
    show()
    const last = screen.getByRole('link', { name: 'Plain view' })
    last.focus()
    await user.tab()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    expect(last).not.toHaveFocus()
    await user.tab({ shift: true })
    expect(last).toHaveFocus()
    screen.getByRole('heading', { level: 2 }).focus()
    await user.tab({ shift: true })
    expect(last).toHaveFocus()
  })

  test('dragging the handle down 80 px takes off; less springs back', () => {
    const { props, container } = show({ coarse: true })
    const handle = container.querySelector('.land-handle')!
    expect(handle).toHaveAttribute('aria-hidden', 'true')
    fireEvent.pointerDown(handle, { pointerId: 1, clientY: 100 })
    fireEvent.pointerMove(handle, { pointerId: 1, clientY: 160 })
    fireEvent.pointerUp(handle, { pointerId: 1, clientY: 160 })
    expect(props.onTakeOff).not.toHaveBeenCalled()
    fireEvent.pointerDown(handle, { pointerId: 1, clientY: 100 })
    fireEvent.pointerMove(handle, { pointerId: 1, clientY: 185 })
    fireEvent.pointerUp(handle, { pointerId: 1, clientY: 185 })
    expect(props.onTakeOff).toHaveBeenCalledOnce()
  })

  test.each([
    ['/about', 'Diego Adrian Charca Flores'],
    ['/contact', 'Contact'],
    ['/experience', 'Mission log'],
    ['/stack', 'Stack'],
    ['/now', 'Passing through'],
  ])('%s has its own title and one h2', (id, title) => {
    show({ id })
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument()
  })

  test('no empty parts or headings', () => {
    for (const id of ['/about', '/contact', '/experience', '/stack', '/now']) {
      const { container } = show({ id })
      for (const heading of container.querySelectorAll('h2, h3, h4'))
        expect(heading.textContent?.trim(), id).not.toBe('')
      for (const list of container.querySelectorAll('ul'))
        expect(list.children.length, id).toBeGreaterThan(0)
      cleanup()
    }
  })

  test('a placeholder email is text, not a link', () => {
    show({ id: '/contact' })
    expect(screen.getByText('[Email address]')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Email/ })).toBeNull()
  })

  test('the picked role stays when the card renders again (a resize)', async () => {
    const { rerender, props } = show({ id: '/experience' })
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(roles.length)
    await userEvent.click(tabs[2]!)
    rerender(<LandCard {...props} coarse />)
    expect(screen.getAllByRole('tab')[2]).toHaveAttribute('aria-selected', 'true')
  })
})

describe('M (feature 010, D-149)', () => {
  test('mutes from anywhere on the card, but is a letter in its fields', () => {
    localStorage.clear()
    vi.stubGlobal('AudioContext', class {})
    resetSound()
    // The first press has come.
    soundStarts()
    show({ id: '/dev/null' })
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-keyshortcuts', 'M')
    const field = screen.getByRole('textbox')
    expect(fireEvent.keyDown(field, { key: 'm' })).toBe(true)
    expect(soundMuted()).toBe(false)
    expect(fireEvent.keyDown(document.getElementById('land-title')!, { key: 'm' })).toBe(false)
    expect(soundMuted()).toBe(true)
    vi.unstubAllGlobals()
  })
})

describe('Lost & found, on Planet 404 (feature 011, planet.md › The card)', () => {
  beforeEach(() => {
    localStorage.clear()
    resetFound()
    vi.mocked(announce).mockClear()
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  test('every fact, the patch, both files and the command', () => {
    show({ id: PLANET_404 })
    const dialog = screen.getByRole('dialog', { name: 'Lost & found' })
    expect(within(dialog).getByText('Planet 404')).toHaveClass('kicker')
    expect(
      within(dialog)
        .getAllByRole('term')
        .map((el) => el.textContent),
    ).toEqual(offCv.map((fact) => fact.label))
    expect(
      within(dialog)
        .getAllByRole('definition')
        .map((el) => el.textContent),
    ).toEqual(offCv.map((fact) => fact.text))
    for (const kind of ['SVG', 'PNG']) {
      const link = within(dialog).getByRole('link', { name: `Download the patch as ${kind}` })
      expect(link).toHaveAttribute('href', `/planet-404-patch.${kind.toLowerCase()}`)
      expect(link).toHaveAttribute('download')
    }
    expect(dialog).toHaveTextContent('type whoami --really in the terminal')
  })

  test('without facts it says so', () => {
    render(<LostFound titleId="t" facts={[]} />)
    expect(screen.getByText('Nobody has handed anything in yet.')).toBeVisible()
    expect(screen.queryByRole('term')).toBeNull()
  })

  test('Take off is alone in the footer, and a download opens no page', () => {
    const { container, props } = show({ id: PLANET_404 })
    const footer = container.querySelector<HTMLElement>('.land-actions')!
    expect(footer.querySelectorAll('button, a')).toHaveLength(1)
    expect(within(footer).getByRole('button', { name: 'Take off' })).toBeVisible()
    const link = screen.getByRole('link', { name: 'Download the patch as SVG' })
    link.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(link)
    expect(props.onLink).not.toHaveBeenCalled()
  })

  test('opening it finds the planet, and says so once, after the title', () => {
    show({ id: PLANET_404 })
    expect(isFound()).toBe(true)
    expect(announce).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(announce).toHaveBeenCalledExactlyOnceWith(
      'Planet 404 found. Its patch is in the corner now.',
    )
    cleanup()
    show({ id: PLANET_404 })
    vi.runAllTimers()
    expect(announce).toHaveBeenCalledOnce()
  })
})
