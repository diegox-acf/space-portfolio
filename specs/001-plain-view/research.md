# Research: Plain View + Foundation

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-12-17

"Tested" means it was tried in a throwaway Next.js 16.5.3 static export (built on Windows, opened in Chrome), not only read in the docs.

## R1. Security headers on a static export

**Decision**: split the Content-Security-Policy in two.

- **In each page:** after `next build`, a script (`scripts/finalize-export.ts`) hashes every inline script of every HTML file and writes a `<meta http-equiv="Content-Security-Policy">` tag right after the charset tag. `script-src` is `'self'` plus that page's hashes. There is no `'unsafe-inline'`, for scripts or for styles.
- **In `vercel.json`:** `frame-ancestors 'none'` (a meta tag can't set it) and the other headers from [quality.md](../../docs/engineering/quality.md).

Exact values: [contracts/headers.md](./contracts/headers.md).

**Rationale**

- Next.js writes 6 or 7 inline scripts into every exported page, and their content is different on each page. Nonces need a server. Next.js's own integrity option only covers external scripts.
- Hashes in the page go wherever the file goes, so the AWS move needs no change.
- If the header also had a `script-src`, the browser would apply both policies and block the inline scripts. That is why the header holds only what the meta tag can't.
- Tested: every page starts its scripts, links between pages work, and an injected script is blocked.

**Alternatives considered**

- `'unsafe-inline'` in the header: one line, but it turns off most of the protection.
- Hashes in `vercel.json`: Vercel reads that file before the build, so the hashes don't exist yet.

**Consequence**: no `style` attributes in components, because `style-src 'self'` blocks them. A lint rule enforces it.

## R2. Short addresses (`/projects`, `/experiments`, `/extras`)

**Decision**: three tiny exported pages with `<meta http-equiv="refresh" content="0; url=/#projects">`, a plain link as a backup, and `noindex`.

**Rationale**: works with scripting off, on any host, and in local tests. Tested both ways.

**Alternatives considered**: redirects in `vercel.json` (tied to Vercel, and not testable against the local build); Next.js `redirect()` (made for a server, and less direct in an export).

## R3. Content format

**Decision**: TypeScript objects in `content/*.ts`, Markdown strings for long text, checked with **zod** by `scripts/check-content.ts` as the first step of `pnpm build`. Markdown is rendered with **react-markdown**, in server components only.

**Rationale**

- Types give completion and errors in the editor. zod covers what types can't: dates, repeated slugs, references, phone numbers.
- The check is a separate step, so its messages stay readable and zod never reaches the browser. Node runs the `.ts` files directly, with no extra tool. Tested.
- react-markdown shows raw HTML as text and drops `javascript:` links by default. Tested. It adds 0 KB to the page scripts.

**Alternatives considered**: JSON + Markdown files (no types while editing, two formats); MDX (can run code inside content, which the spec forbids); writing our own small Markdown parser (more code and more risk than one well-known library).

## R4. Styling

**Decision**: **Tailwind CSS v4**, with its whole default theme removed (`--*: initial`) and only our tokens put back.

**Rationale**: with the defaults gone, a class such as `bg-red-500` produces nothing, so most of FR-010 is enforced by the setup. Tested. A lint rule blocks the two ways around it: values in square brackets (`p-[13px]`) and `style` attributes. A unit test checks our few CSS files for raw values.

**Alternatives considered**: CSS Modules (no shared limits, more files); Tailwind with its default theme (hundreds of colours outside P1).

## R5. Tokens

**Decision**: `tokens/palette.json`, `tokens/motion.json` and a new `tokens/layout.json` (spacing, text sizes, borders, breakpoint). `pnpm tokens` generates one CSS file and one TypeScript file, both committed. A unit test fails if they are out of date.

**Rationale**: committed files mean the editor, the type check and CI work without an extra step.

## R6. Reduced motion

**Decision**: one Tailwind variant, `calm:`, that is on when the device asks for less motion **or** when `<html data-motion="reduce">`. The footer switch writes `sp:motion`. A short inline script in the head applies the saved choice before the first paint and marks that scripting is on, which is what makes the switch visible.

**Rationale**: tested with both triggers. The control is the UI kit's pill switch (D-051, D-054): one native checkbox with `role="switch"`, labelled "Always reduce motion". Off follows the system; on always reduces. A native checkbox already announces its state and works with the keyboard.

**Not now**: zustand and GSAP. One saved value and CSS hovers don't need them. They arrive with feature 02.

## R7. Preview image and favicon

**Decision**: the build draws `/og.png` (1200 × 630) with Next.js's built-in `ImageResponse`, and `/favicon.svg` from the same patch art. One image for every page.

**Rationale**: the patch carries the name and start year, so drawing it in the build keeps "one edit, correct everywhere" true. Ring text placed letter by letter works with the built-in font. Tested. No new library.

**Alternatives considered**: a committed PNG (goes stale without anyone noticing); one image per page (the spec only asks for the patch).

## R8. Two Next.js traps found while testing

| Trap | Effect | Fix |
|---|---|---|
| On Windows, the export gives prefetch files the wrong name (`__next.about/__PAGE__.txt` instead of `__next.about.__PAGE__.txt`) | 404 errors in the console, only on local Windows builds. From its source, Linux (CI and Vercel) is not affected | `finalize-export.ts` renames them |
| A dynamic route with no entries stops the build | Breaks the edge case "a content type has no entries" | Return one `_none` entry that shows the 404 page; `finalize-export.ts` deletes its files |

## R9. Hosting settings

**Decision**: `vercel.json` sets `framework: null`, `outputDirectory: "out"`, `cleanUrls: true`, `trailingSlash: false`, the headers and long caching for `/_next/static/`. `package.json` pins Node 26.x and pnpm 12.29.0.

**Rationale**: Vercel then serves plain files, the same way S3 will. Node 26 is Vercel's default and the version on Diego's machine.

**To check on the first preview deploy**: Vercel's docs list pnpm 9 and 10 for this lockfile version. pnpm should switch itself to the pinned version; if it doesn't, set `installCommand`.

## R10. Tests and checks

| Need | Decision | Why |
|---|---|---|
| Browser tests | Playwright against `out/`, served by a small in-repo server that reads `vercel.json` | Tests see the same headers and addresses as production |
| Sizes | Two Playwright projects: laptop, and an Android phone with touch. Plus a 320 px overflow check | D-037 |
| Script budget | Our own script: adds up the Brotli size of the scripts each HTML page loads | size-limit can't read a page's script list. No extra library |
| Vulnerabilities | `pnpm audit --audit-level high` | Low-risk findings in dev tools shouldn't block a merge |
| Lint | **ESLint 9**, not 10 | Two plugins inside `eslint-config-next` don't support 10 yet |

## R11. Measured cost

| Item | Measured | Budget |
|---|---|---|
| Scripts per page, Brotli (Next.js + links + one small interactive component) | 117.1 KB | 150 KB |
| Left for our code | about 33 KB; expected use under 5 KB | – |

## R12. Contrast

Every text pair planned for this feature passes AA except two, which are limited:

| Pair | Ratio | Rule |
|---|---|---|
| `teal` on `horizon` | 4.23 | Large text only; use `cream` for links there |
| `red` on `sky` | 3.94 | Large text only |

**Added by D-051** (`paper` and `muted` join P1), all pass AA: `muted` on `cream` 5.98, `muted` on `paper` 6.94, `ink` on `paper` 16.19, `redInk` on `paper` 6.57, `orangeInk` on `paper` 6.19. The current-page bar (`orangeInk` on `cream`, 5.33) passes the 3:1 rule for non-text marks.

**Problem found**: the dashed `sun` focus ring from [motion.md](../../docs/design/motion.md) has a contrast of only **1.15 on cream cards**, where most links are. WCAG asks for 3, so the ring would be almost invisible.

**Decision**: keep the dashed sun ring and draw it on a solid `ink` band. Sun on ink is 12.1 and ink on cream is 13.9, so it is visible on both backgrounds. It is drawn in the UI kit (D-051).
