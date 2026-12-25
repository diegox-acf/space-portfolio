import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test } from 'vitest'
import { roles } from '../../content/index.ts'
import { RoleTabs, yearsOf } from '../../src/universe/system/card/role-tabs.tsx'

// contracts/landing-dom.md › Role tabs.
afterEach(() => cleanup())

const selected = () => screen.getAllByRole('tab').findIndex((t) => t.ariaSelected === 'true')

describe('RoleTabs', () => {
  test('a list named "Mission log", named tabs, the newest first', () => {
    render(<RoleTabs roles={roles} />)
    expect(screen.getByRole('tablist', { name: 'Mission log' })).toBeInTheDocument()
    const tabs = screen.getAllByRole('tab')
    expect(tabs[0]).toHaveAccessibleName(`${roles[0]!.company}, ${yearsOf(roles[0]!)}`)
    expect(tabs[0]).toHaveTextContent(yearsOf(roles[0]!))
    const panel = screen.getByRole('tabpanel')
    expect(panel).toHaveAttribute('aria-labelledby', tabs[0]!.id)
    expect(tabs[0]).toHaveAttribute('aria-controls', panel.id)
    expect(panel).toHaveTextContent(roles[0]!.company)
  })

  test('arrows move and select, around the ends; Home and End go to them', async () => {
    const user = userEvent.setup()
    render(<RoleTabs roles={roles} />)
    screen.getAllByRole('tab')[0]!.focus()
    await user.keyboard('{ArrowRight}')
    expect(selected()).toBe(1)
    expect(screen.getAllByRole('tab')[1]).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveTextContent(roles[1]!.company)
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(selected()).toBe(roles.length - 1)
    await user.keyboard('{Home}')
    expect(selected()).toBe(0)
    await user.keyboard('{End}')
    expect(selected()).toBe(roles.length - 1)
  })

  test('only the selected tab is in the Tab order', async () => {
    render(<RoleTabs roles={roles} />)
    await userEvent.click(screen.getAllByRole('tab')[2]!)
    expect(screen.getAllByRole('tab').map((t) => t.tabIndex)).toEqual(
      roles.map((_, i) => (i === 2 ? 0 : -1)),
    )
  })

  test('years, from real and placeholder dates', () => {
    expect(yearsOf({ start: '[2023-05]', end: 'present' })).toBe('2023–now')
    expect(yearsOf({ start: '2021-08', end: '2023-04' })).toBe('2021–2023')
    expect(yearsOf({ start: '2021-02', end: '2021-11' })).toBe('2021')
  })
})
