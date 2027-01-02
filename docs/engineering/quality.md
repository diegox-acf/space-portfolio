# Quality

The rules every feature must meet. They feed the Spec Kit constitution and each feature's acceptance criteria.

## Performance budgets

| Metric | Budget | Where it applies |
|---|---|---|
| LCP | < 2.0 s on a mid-range phone, 4G | Every route (plain content paints first) |
| CLS | < 0.05 | Every route |
| INP | < 200 ms | Every route, including the universe UI |
| First-load JS (plain view) | < 150 KB Brotli | Plain pages, before any 3D. An empty Next.js 16.5 app already uses 114 KB ([D-034](../decisions.md)) |
| Hero download | < 1 MB compressed | Observatory |
| Whole world | < 4 MB compressed | Everything the universe can load |
| Triangles in view | < 150k | Any scene |
| Draw calls | < 100 | Any scene |
| Frame rate | 60 fps laptop · 30+ fps mid-range phone | With the device tier applied |
| Terminal, font included | ≤ 60 KB Brotli, 0 KB before its first opening ([D-111](../decisions.md)) | Feature 05 |
| Ship cursor | ≤ 8 KB Brotli, in no first load and never fetched on a phone ([D-134](../decisions.md)) | Feature 08. It may add less than 1 KB to every page and 3 KB to the universe's files ([D-136](../decisions.md)) |
| Tonight's sky | < 120 KB Brotli, the star catalogue in it < 60 KB; in no first load and not in the hero ([D-138](../decisions.md)) | Feature 09. Measured 2026-12-28: 49 KB, of which 23 KB are the stars. It may add less than 0.5 KB to every page and 5 KB to the hero's files; it uses nearly all of both, so later work on the hero has to make its own room |
| Sound | 0 KB of audio files (made in code, [D-030](../decisions.md)); its code ≤ 10 KB Brotli, in no first load and never fetched by a muted visitor ([D-148](../decisions.md)) | Feature 10. Measured 2026-12-30: 3.4 KB. It may add less than 0.5 KB to every page and 2 KB to the hero's files, and uses nearly all of both (469 bytes and 1.8 KB). The frame rate is the same with sound on and off |

**Test devices:** a Windows laptop (Chrome/Edge), a Mac (Safari) when available, an iPhone (Safari), a mid-range Android phone (Chrome). Throttled Chrome profiles in between.

## Accessibility (WCAG 2.2 AA for all DOM UI)

- **Content never lives only in 3D.** Every destination exists as HTML; the canvas is `aria-hidden`.
- **Keyboard:** everything works without a mouse. Global keys (only when focus isn't in a text field):

| Key | Action |
|---|---|
| Tab / Shift+Tab | Move through controls |
| Enter / Space | Activate |
| Esc | Close card / terminal / menu; skip warp; leave the sky |
| W A S D / arrows | Fly; in the sky, the arrows look around |
| Shift | Boost |
| E | Land |
| F | Autopilot |
| Ctrl + `` ` `` | Terminal, everywhere; `` ` `` alone only in flight ([D-106](../decisions.md)) |
| M | Mute, in flight, on an open card and in the sky ([D-147](../decisions.md), [D-149](../decisions.md)) |

- **Focus:** always visible (a thin sun line on an ink band, [D-046](../decisions.md), [D-168](../decisions.md)); focus moves into cards and the terminal and returns afterwards.
- **Announcements:** landing, trap and mode changes are announced through a polite live region.
- **Reduced motion:** honoured from the OS setting and an in-site toggle; every motion has the mapped calm version ([design/motion.md](../design/motion.md)).
- **Contrast:** token text pairs tested automatically; AA minimum.
- **Targets:** ≥ 24 px everywhere, ≥ 44 px on touch.
- **Small screens:** pages work from 320 px wide without sideways scrolling. Nothing depends on hover, a keyboard, a mouse or device tilt.
- **No flashing** more than 3 times per second.
- **Sound** never autoplays; nothing is conveyed by sound alone.

## SEO and sharing

- Static HTML per route with title, description and canonical URL.
- Open Graph + Twitter card with the mission patch image.
- `sitemap.xml` (without Planet 404), `robots.txt`.
- JSON-LD `Person`: name "Diego Adrian Charca Flores", alternateName "Diegox", `sameAs` links.
- One `h1` per page; the hero's `h1` is the full name.

## Privacy

- No cookies, no third-party trackers, no runtime CDNs (fonts and libraries are bundled or self-hosted).
- Location: guessed from the timezone; exact location only after the visitor presses "use my location", used in the browser only, never stored or sent.
- Feed the void: text stays in the browser, is never stored or sent.
- `localStorage` keys are listed in [architecture.md](architecture.md); nothing personal is stored.
- Diego's phone number never appears in the site, the content files or the repo ([D-038](../decisions.md)). The email and city may.
- Analytics: none in v1. If added later, it must be cookie-less and privacy-friendly (new decision required).

## Security

- Static site: no server code, no secrets in the repo or the bundle.
- Security headers through Vercel config: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (geolocation only on request, gyroscope for tilt) and a Content-Security-Policy with `frame-ancestors 'none'`.
- The rest of the Content-Security-Policy is a `<meta>` tag in each page, written after the build: `script-src 'self'` plus a hash of each inline script on that page, `style-src 'self'`, no `'unsafe-inline'` ([D-045](../decisions.md)). Components never use `style` attributes.
- Dependency audit in CI; pin versions with the lockfile.
- Fed text and terminal input are rendered as text, never as HTML.

## Testing strategy

| Level | Tool | What |
|---|---|---|
| Unit | Vitest | Terminal parser, file system, commands and layout (the browser wraps the text, D-111), content schemas, layout math (orbit order, sizes), state machine, sky wrappers, token contrast |
| Component | Vitest + Testing Library | Cards, autopilot menu, terminal UI, buttons, loading screen (a11y roles, focus, keyboard) |
| End-to-end | Playwright (Chromium), at laptop size and as an emulated Android phone with touch | Plain view journeys on every route; deep link; terminal navigation; a WebGL smoke test (canvas mounts, launch, autopilot landing, URL changes). The universe tests use Playwright's fake clock (`page.clock`) to step animations, and report a desktop GPU name so detect-gpu doesn't rate headless SwiftShader as tier 0; flight tests also send trusted touch through a DevTools Protocol session and read the ship, draw calls and memory through three's devtools hook ([D-080](../decisions.md)); every universe test sets the date before the page loads, since the planets depend on it ([D-094](../decisions.md)); failures are forced from the test side, never by switches in the site ([D-062](../decisions.md)) |
| Accessibility | @axe-core/playwright, inside the end-to-end tests | WCAG 2.2 AA rules on every plain route, open cards and the terminal. Keyboard tests and the accessibility review still apply: axe finds only part of the problems |
| Visual / manual | Screenshots on the test devices | Each milestone. Emulation does not show real phone speed, Safari problems or device tilt, so real phones are checked here |
| Performance | Lighthouse (manual per milestone), bundle-size check in CI (page scripts under 150 KB, hero under 1 MB, whole world under 4 MB, terminal at most 60 KB and in no first load, ship cursor at most 8 KB and in no first load, tonight's sky at most 120 KB and its stars 60 KB, in no first load and not in the hero, no three.js, markdown rendering or land map in any first load), the dev stats overlay while building | Budgets above |

**Keep test runs light** (Diego's machine): run only the tests a change touches, with one worker. The full browser run happens on GitHub, never here ([D-122](../decisions.md)).

### The full browser run

About 1,100 tests, laptop and phone. On one machine it takes 40 to 60 minutes; GitHub Actions splits it over ten and needs about 8 ([deployment.md](deployment.md) › CI).

1. **While building:** run only the specs the change touches.
   ```bash
   pnpm build && pnpm test:e2e tests/e2e/terminal.spec.ts --workers=1
   ```
2. **At the end of a feature or fix:** commit, and ask Diego before pushing and opening the pull request. That starts the full run; so does every later push to the branch. A branch without a pull request runs nothing.
   ```bash
   git push -u origin NNN-feature-name
   gh pr create --base main
   gh pr checks --watch
   ```
3. **Read the result:** `check` is green only when all ten machines and the quality job are. Look for tests that passed on a second try too ("flaky").
   ```bash
   gh run list --branch NNN-feature-name --limit 1    # the run's id
   gh run view <run-id> --log-failed
   gh run download <run-id>                           # reports and traces of failed machines
   ```
4. **A failure:** run that one test here and fix it. Passes here but not there? CI has wider system fonts (`useWideFonts` in `tests/e2e/support/fonts.ts`) and slower machines. Then push again.
5. **Green:** Diego merges.

## Definition of done (every feature)

- [ ] All acceptance criteria in the feature file pass.
- [ ] Reduced-motion and keyboard paths work.
- [ ] Checked on a phone (or a phone profile) and a laptop.
- [ ] Budgets hold; no console errors or warnings.
- [ ] Tests added for new logic; touched tests pass; CI green.
- [ ] Reviewed with ECC agents: code + TypeScript + React reviewers; accessibility architect for UI; performance optimizer for 3D work.
- [ ] Any changed decision written back to [decisions.md](../decisions.md) and the affected docs.
