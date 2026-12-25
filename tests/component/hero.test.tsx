import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { profile, taglineLine } from '../../content/index.ts'
import { Hero } from '../../src/plain/home/hero.tsx'
import { modeStore, resetModeStore } from '../../src/state/mode-store.ts'
import { resetTerminalStore, terminalStore } from '../../src/state/terminal-store.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'

// contracts/hero-dom.md › Home page, universe mode; D-056, D-057, FR-018, FR-019.
vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push: vi.fn() }) }))

const html = document.documentElement

function renderHome() {
  return render(
    <main id="main">
      <Hero />
      <section id="projects" aria-labelledby="projects-title">
        <h2 id="projects-title" tabIndex={-1}>
          Projects
        </h2>
      </section>
    </main>,
  )
}

beforeEach(() => {
  html.setAttribute('data-view', 'universe')
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  resetModeStore()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  cleanup()
  for (const name of ['data-view', 'data-universe', 'data-motion']) html.removeAttribute(name)
})

describe('Hero', () => {
  test('one h1 with the full name, the wordmark named "Diegox" with hidden letters, the tagline', () => {
    renderHome()
    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent(profile.fullName)
    const wordmark = screen.getByRole('img', { name: profile.nickname })
    const letters = wordmark.querySelectorAll('[data-glyph]')
    expect(letters).toHaveLength(6)
    for (const letter of letters) expect(letter).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText(taglineLine())).toBeInTheDocument()
  })

  test('the actions come in the order Launch, Terminal, plain view, all drawn as buttons', () => {
    renderHome()
    const actions = document.querySelector('.hero-actions') as HTMLElement
    const controls = [...actions.querySelectorAll<HTMLElement>('button, a')]
    expect(controls.map((control) => control.textContent?.trim())).toEqual([
      'Launch',
      'Terminal',
      'plain view',
    ])
    expect(controls[0]).toHaveClass('btn')
    expect(controls[1]).toHaveClass('btn')
  })

  test('Launch scrolls to Projects and focuses its heading, without changing the remembered view', async () => {
    renderHome()
    localStorage.setItem(VIEW_KEY, 'universe')
    await userEvent.click(screen.getByRole('button', { name: 'Launch' }))
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Projects' })).toHaveFocus()
    expect(localStorage.getItem(VIEW_KEY)).toBe('universe')
  })

  test('Terminal is a button that asks for the terminal (feature 005)', async () => {
    resetTerminalStore()
    renderHome()
    const button = screen.getByRole('button', { name: 'Terminal' })
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    await userEvent.click(button)
    expect(terminalStore().getState().phase).toBe('loading')
    expect(button).toHaveAttribute('aria-busy', 'true')
    act(() => resetTerminalStore())
  })

  test('plain view picks plain view and keeps focus on the hero heading', async () => {
    renderHome()
    act(() => {
      modeStore().getState().start()
      modeStore().getState().checked('high')
      modeStore().getState().firstFrame()
    })
    await userEvent.click(screen.getByRole('button', { name: 'plain view' }))
    // The switch plays S3 first (contracts/view-switching.md), then focuses the h1.
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
    expect(localStorage.getItem(VIEW_KEY)).toBe('plain')
    expect(modeStore().getState().view).toBe('plain')
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  test('there is no Continue flight control (FR-019)', () => {
    renderHome()
    expect(screen.queryByRole('button', { name: /continue flight/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /continue flight/i })).toBeNull()
  })
})
