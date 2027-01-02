import type { Page } from '@playwright/test'
import { expect } from './universe.ts'

// The menu of the landing page, the flight and the sky (feature 013).

/** The screens' own controls: in flight the plain header is still in the page, but inert. */
export const screenControls = (page: Page) => page.locator('.corner-slot, .flight-hud, .sky-hud')
export const menuButton = (page: Page) =>
  screenControls(page).getByRole('button', { name: 'Menu', exact: true })
export const menu = (page: Page) => page.getByRole('region', { name: 'Menu' })

export async function openMenu(page: Page): Promise<void> {
  await menuButton(page).click()
  await expect(menu(page)).toBeVisible()
  // On a phone it slides up, on the page's own clock, which a test may have stopped.
  await menu(page).evaluate((sheet) => sheet.getAnimations().forEach((move) => move.finish()))
}

/** Turns the sky by the menu's arrows, and closes the menu again. */
export async function lookAround(page: Page, way: string, times = 1) {
  await openMenu(page)
  const arrow = menu(page).getByRole('button', { name: `Look ${way}` })
  for (let i = 0; i < times; i++) await arrow.click()
  await menuButton(page).click()
  await expect(menu(page)).toHaveCount(0)
}

/** Presses Terminal, plain view or Camera on the screen that shows; the menu is closed after it. */
export async function choose(page: Page, action: 'Terminal' | 'Plain view' | 'Camera') {
  await openMenu(page)
  const name = action === 'Camera' ? /^Camera: / : action
  await menu(page).getByRole('button', { name }).click()
  if (action === 'Camera') await menuButton(page).click()
  await expect(menu(page)).toHaveCount(0)
}
