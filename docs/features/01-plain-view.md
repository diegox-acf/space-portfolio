# 01 · Plain view + foundation

**Tier:** must · **Depends on:** – · **Milestone:** M1 Readable

## Goal

Ship a complete, fast, accessible content site, with no 3D, that every later feature enhances. Set up the foundation the universe builds on: the app, design tokens, the content layer, SEO and deployment.

## User stories

- As a visitor without WebGL (or who prefers it), I can read everything about Diego in ordinary pages.
- As a search engine or link-preview bot, I get real HTML, a title, a description and the mission patch as the preview image for every page.
- As a keyboard or screen-reader user, I can reach every piece of content in a logical order.
- As Diego, I edit content in one place and both plain view and the universe update.

## Behaviour

**Foundation**
- Next.js app as a static export, TypeScript strict, pnpm. Folder layout as in [engineering/architecture.md](../engineering/architecture.md).
- **Design tokens:** one palette file (P1) and one motion file generate the CSS custom properties and the TypeScript constants. See [design/art-direction.md](../design/art-direction.md) and [design/motion.md](../design/motion.md).
- **Content layer:** typed, validated content per [experience/content-model.md](../experience/content-model.md), filled with placeholders.
- **Signature pieces built as reusable components now:** mission patch (SVG), spark ✦, paper grain overlay, button with the circling ✦ ([D-167](../decisions.md)), ink-draw link, thin sun-yellow focus line ([D-168](../decisions.md)).

**Pages (one static HTML file per route)**

| Route | Plain view content |
|---|---|
| `/` | Home: hero block (wordmark DIEGO✦, full name as `h1`, tagline), then sections for About, Projects, Experiments, Experience, Stack, Extras, Now, /dev/null and Contact, each linking to its page |
| `/about` | Bio, patch, links |
| `/projects/<slug>` | Project page: title, tagline, date, role, stack chips, summary, highlights, instruments ([D-086](../decisions.md)), links |
| `/experiments/<slug>` | Experiment page |
| `/experience` | Mission log of the 5 roles |
| `/stack` | Stack grouped by category and tier |
| `/extras/<slug>` | Extra page |
| `/now` | Now items with `updatedAt` |
| `/dev/null` | Graveyard entries with lessons (feed the void comes in feature 06) |
| `/contact` | Contact links |
| `/system` | The map as a list (a human-readable sitemap) |
| `/sky` | What is up tonight where the visitor is, and the stack by category (feature 09, [D-138](../decisions.md)) |
| `/colophon` | How the site is built: stack, tools, credits, licences. Linked from the footer |
| `/projects`, `/experiments`, `/extras` | Not pages: they forward to that section of the home page ([D-040](../decisions.md)) |
| any unknown | 404 page (plain poster version; Planet 404 art arrives in feature 11) |

**Home page content:** every item is listed in short form; the rest is on its own page ([D-041](../decisions.md)).

| Section | Shown on the home page |
|---|---|
| About | The bio |
| Projects | Title, tagline, date |
| Experiments | Title, summary, year |
| Experience | One line per role: title, company, dates |
| Stack | Core technologies only |
| Extras | Title, kind, date |
| Now, /dev/null | Names only |
| Contact | All the links |

**Project pages** end with a **Next project →** link: the next older project, and the oldest leads to the newest ([D-054](../decisions.md)).

**Layout:** retro poster style in DOM: the layout of screen 10 of `space-design-drafts.html` on the site mock's night look, a navy page with grain and cream cards with ink borders and hard shadows, built with the UI kit's components ([D-051](../decisions.md), [D-052](../decisions.md); details in [design/components.md](../design/components.md)). A header with the patch, the nickname and a "**Enter the universe**" link (hidden until feature 02 exists; afterwards it plays the S3 poster swap).

**Header links** ([D-042](../decisions.md)): on a laptop, Projects (that section of the home page), Experience, About, Contact and Map. On a phone, Map only. Feature 05 adds a `>_` Terminal button, only the icon on a phone ([D-105](../decisions.md)). The footer has contact, map and colophon links on both.

**Reduced-motion switch:** in the footer, with two choices: follow the system setting, or always reduce. It is remembered locally (`sp:motion`). Without JavaScript, the system setting still works.

**SEO and sharing:** per-page title and description, canonical URL, Open Graph and Twitter card with the patch image, `sitemap.xml`, `robots.txt`, JSON-LD `Person` (name, alternateName `Diegox`, `sameAs` links).

**Deploy:** Vercel project connected to the repo; preview deploys per branch; production from `main`. CI runs every step in [engineering/deployment.md](../engineering/deployment.md), including the Playwright tests with axe, the bundle-size check and a dependency audit. The site sends the security headers from [engineering/quality.md](../engineering/quality.md).

## Acceptance criteria

- [ ] Every route above builds to static HTML and renders its content with JavaScript disabled.
- [ ] Changing a value in the content files changes plain view after a rebuild; no content is duplicated in components.
- [ ] Colours, spacing, durations and easings come only from tokens (no hard-coded hex values in components).
- [ ] Lighthouse on a mid-range mobile profile: Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO 100.
- [ ] LCP < 2.0 s, CLS < 0.05 on a mid-range phone profile; first-load JS within the budget in [engineering/quality.md](../engineering/quality.md).
- [ ] Every interactive element is reachable by keyboard with the visible focus line; headings form a correct outline; colour contrast AA.
- [ ] Link previews show the patch, title and description (checked with a preview debugger).
- [ ] A build check lists remaining placeholders.
- [ ] The build fails if the content holds a phone number, or a `tel:` or WhatsApp link (covered by a unit test).
- [ ] The reduced-motion switch works on every page, is remembered, and can be used with the keyboard and a screen reader.
- [ ] The deployed site sends the security headers, and no page breaks or logs an error because of them.
- [ ] CI runs lint, type check, unit and component tests, the build, the bundle-size check, a dependency audit, and the Playwright tests with axe at laptop and phone size. A failing check blocks merging.
- [ ] Deployed on Vercel; preview URL per branch.

## Mobile

Single column, generous tap targets (≥ 44 px), cards full width. Same content. The header shows only the Map link (and `>_` from feature 05); the map and the footer lead to everything else.

## Reduced motion

Hover and press effects drop the movement and keep colour changes.

## Out of scope

Any 3D, the loading screen, the terminal, feed the void, sound, the ship cursor.

## Open questions

| Question | Answer |
|---|---|
| Content format: TypeScript objects, JSON + Markdown, or MDX? | TypeScript objects + Markdown strings, checked with zod ([D-044](../decisions.md)) |
| Tailwind CSS for DOM styling? | Yes, v4, with its default theme removed so only the tokens exist ([D-044](../decisions.md)) |
| How does the security policy work without a server? | Headers in `vercel.json` plus a hashed policy in each page ([D-045](../decisions.md)) |
| Ship a look-alike web font for font A? | No; system stack |
| May search engines index the site while it still has placeholders? | No: not until launch mode is on (feature 12) |
