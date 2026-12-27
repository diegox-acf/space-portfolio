import type { Page } from '@playwright/test'

/**
 * The fonts are the system's (tokens/typography): Linux falls back to DejaVu Sans, which is wider
 * than Segoe UI or San Francisco. Verdana has about its width, and Courier New that of DejaVu Sans Mono, so a check with it also holds with
 * Linux metrics on Windows and macOS. Until the page is loaded anew.
 */
export async function useWideFonts(page: Page) {
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(
      ':root { --font-body: Verdana, "DejaVu Sans", sans-serif; --font-display: Verdana, "DejaVu Sans", sans-serif; --font-mono: "Courier New", "DejaVu Sans Mono", monospace; }',
    )
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  })
}
