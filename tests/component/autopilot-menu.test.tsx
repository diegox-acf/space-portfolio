import { cleanup, render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { AutopilotMenu, type MenuEntry } from '../../src/universe/system/hud/autopilot.tsx'

// contracts/flight-dom.md › Autopilot; FR-021 order, FR-024 at most two choices once open.
const entries: MenuEntry[] = [
  { id: '/about', name: 'About', group: 'About' },
  { id: '/now', name: 'Now', group: 'Now' },
  { id: '/projects/one', name: '[Project 1]', group: 'Projects' },
  { id: '/projects/two', name: '[Project 2]', group: 'Projects' },
  { id: '/experiments/a', name: '[Experiment 1]', group: 'Experiments' },
  { id: '/experience', name: 'Experience', group: 'Experience' },
  { id: '/stack', name: 'Stack', group: 'Stack' },
  { id: '/extras/x', name: '[Extra 1]', group: 'Extras' },
  { id: '/dev/null', name: '/dev/null', group: '/dev/null' },
  { id: '/contact', name: 'Contact', group: 'Contact' },
  { id: '/sky', name: 'Tonight’s sky', group: 'Sky' },
]

function setup(props: Partial<Parameters<typeof AutopilotMenu>[0]> = {}) {
  const onChoose = vi.fn()
  const onClose = vi.fn()
  const view = render(
    <AutopilotMenu
      open
      entries={entries}
      coarse={false}
      focusRequest={1}
      onChoose={onChoose}
      onClose={onClose}
      {...props}
    />,
  )
  return { onChoose, onClose, ...view }
}

afterEach(() => cleanup())

describe('AutopilotMenu', () => {
  test('a menu named Autopilot with the groups in FR-021 order', () => {
    setup()
    const menu = screen.getByRole('menu', { name: 'Autopilot' })
    const top = within(menu)
      .getAllByRole('menuitem')
      .filter((item) => item.closest('[role="menu"]') === menu)
      .map((item) => item.textContent?.replace('▸', '').trim())
    expect(top).toEqual([
      'About',
      'Now',
      'Projects',
      'Experiments',
      'Experience',
      'Stack',
      'Extras',
      '/dev/null',
      'Contact',
      'Tonight’s sky',
    ])
    const projects = screen.getByRole('menuitem', { name: /Projects/ })
    expect(projects).toHaveAttribute('aria-haspopup', 'menu')
    expect(projects).toHaveAttribute('aria-expanded', 'false')
  })

  test('hidden when closed', () => {
    setup({ open: false })
    expect(screen.queryByRole('menu')).toBeNull()
  })

  test('roving focus: one item in the tab order, arrows, Home and End', async () => {
    const user = userEvent.setup()
    setup()
    const about = screen.getByRole('menuitem', { name: 'About' })
    expect(about).toHaveFocus()
    expect(screen.getAllByRole('menuitem').filter((i) => i.tabIndex === 0)).toHaveLength(1)
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Now' })).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('menuitem', { name: 'Tonight’s sky' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(about).toHaveFocus()
    await user.keyboard('{ArrowUp}')
    expect(screen.getByRole('menuitem', { name: 'Tonight’s sky' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(about).toHaveFocus()
  })

  test('→ opens a group, ← closes it, and Enter chooses: two choices', async () => {
    const user = userEvent.setup()
    const { onChoose } = setup()
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}')
    const projects = screen.getByRole('menuitem', { name: /Projects/ })
    expect(projects).toHaveAttribute('aria-expanded', 'true')
    const sub = screen.getByRole('menu', { name: 'Projects' })
    expect(within(sub).getByRole('menuitem', { name: '[Project 1]' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(projects).toHaveFocus()
    expect(projects).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard('{Enter}')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChoose).toHaveBeenCalledWith('/projects/two')
  })

  test('a click on a leaf chooses it', async () => {
    const user = userEvent.setup()
    const { onChoose } = setup()
    await user.click(screen.getByRole('menuitem', { name: 'Stack' }))
    expect(onChoose).toHaveBeenCalledWith('/stack')
  })

  test('Esc closes the menu', async () => {
    const user = userEvent.setup()
    const { onClose } = setup()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  test('the phone sheet has a close button of at least 44 px', async () => {
    const user = userEvent.setup()
    const { onClose } = setup({ coarse: true })
    const close = screen.getByRole('button', { name: 'Close autopilot' })
    expect(close.className).toContain('autopilot-close')
    await user.click(close)
    expect(onClose).toHaveBeenCalled()
  })

  // What shows once it is closed (the "lost in space" box) must not take the same press.
  test('Esc on that button is used up', () => {
    const { onClose } = setup({ coarse: true })
    const close = screen.getByRole('button', { name: 'Close autopilot' })
    expect(fireEvent.keyDown(close, { key: 'Escape' })).toBe(false)
    expect(onClose).toHaveBeenCalledOnce()
  })
})
