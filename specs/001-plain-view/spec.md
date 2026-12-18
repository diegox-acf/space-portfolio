# Feature Specification: Plain View + Foundation

**Feature Branch**: `001-plain-view`

**Created**: 2026-12-17

**Status**: Approved by Diego, 2026-12-17; updated 2026-12-18 after the analysis (D-054), approved by Diego

**Input**: User description: "Feature 01, plain view + foundation, from docs/features/01-plain-view.md (the source of truth)"

**Source**: [docs/features/01-plain-view.md](../../docs/features/01-plain-view.md). If this spec disagrees with `docs/`, the doc is right.

## Clarifications

### Session 2026-12-17

- Q: What should happen when someone opens `/projects`, `/experiments` or `/extras` without naming an item? → A: Forward to that section of the home page.
- Q: How much of each item should the home page show before the visitor opens its own page? → A: Every item, in short form.
- Q: Which links should the header show on a laptop and on a phone? → A: Laptop: Projects, Experience, About, Contact and Map. Phone: Map only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read everything about Diego (Priority: P1)

A visitor opens the site on a phone or a laptop and reads who Diego is, what Diego has built, where Diego has worked and how to get in touch, in ordinary pages that load fast and look like a 1970s space poster.

**Why this priority**: this is the whole portfolio in its simplest form. Every later feature is a layer on top of these pages.

**Independent Test**: open every page in the page list on a phone-size and a laptop-size screen, with scripting turned off, and check that its content is there.

**Acceptance Scenarios**:

1. **Given** a first-time visitor, **When** they open the home page, **Then** they see the full name above the DIEGO✦ wordmark, then the tagline, and a section for each of About, Projects, Experiments, Experience, Stack, Extras, Now, /dev/null and Contact, with every item in the short form of FR-032.
2. **Given** the home page, **When** the visitor picks a project, experiment, extra or section, **Then** its own page opens at its own address with the full content.
3. **Given** a browser with scripting turned off, **When** the visitor opens any page, **Then** all of its content and links are there and work.
4. **Given** a phone 320 px wide, **When** the visitor reads any page, **Then** the same content appears in one column without sideways scrolling, and every control is at least 44 px.
5. **Given** an address that doesn't exist, **When** the visitor opens it, **Then** they see a "404 · lost in space" page with links to the home page and the map.
6. **Given** a shortened address such as `/projects`, **When** the visitor opens it, **Then** the home page opens at its Projects section.
7. **Given** any page, **When** the visitor wants to go somewhere else, **Then** the home page and the map of all pages are each one step away in the header, and on a laptop so are Projects, Experience, About and Contact.

---

### User Story 2 - Use the site with a keyboard, a screen reader or less motion (Priority: P1)

A visitor who doesn't use a mouse, can't see the screen, or feels unwell with motion gets the same content and the same controls.

**Why this priority**: the constitution makes it a condition for shipping, and fixing it later would mean rebuilding the shared pieces every feature uses.

**Independent Test**: go through every page with only the keyboard, then with a screen reader, then with reduced motion on.

**Acceptance Scenarios**:

1. **Given** a keyboard-only visitor, **When** they press Tab through a page, **Then** they reach every control in reading order, each with the dashed sun-coloured focus ring, and can skip straight to the main content.
2. **Given** a screen reader, **When** it reads a page, **Then** there is one main heading, a correct heading outline, and a meaningful name for every link, control and image. Decoration is not announced.
3. **Given** a device set to reduce motion, **When** the visitor points at or presses a control, **Then** colours and outlines still change, and nothing moves.
4. **Given** the reduced-motion switch in the footer, **When** the visitor chooses "always reduce", **Then** it applies at once, on every page, and is still on at the next visit.
5. **Given** the switch is on "follow my system", **When** the device setting changes, **Then** the site follows it.

---

### User Story 3 - Edit content in one place (Priority: P2)

Diego changes a fact once and every page that shows it updates. Mistakes are caught before they are published.

**Why this priority**: the universe, the terminal and the sky will all read the same content, so its shape must be right before they exist.

**Independent Test**: change one value and rebuild; then add each kind of forbidden or broken content and check that the build stops with a clear message.

**Acceptance Scenarios**:

1. **Given** a project title used on several pages, **When** Diego changes it in the content and rebuilds, **Then** every page, title and preview shows the new one.
2. **Given** a new project is added to the content, **When** the site is rebuilt, **Then** it has its own page and appears on the home page, the map and the sitemap with no other change.
3. **Given** a missing required field, a wrong date, a repeated address name or a project that names an unknown stack item, **When** the site is built, **Then** the build fails and says which entry and field is wrong.
4. **Given** a phone number, or a phone or WhatsApp link, anywhere in the content, **When** the site is built, **Then** the build fails and says where it is.
5. **Given** placeholders such as `[Project 1]` remain, **When** the site is built, **Then** the build succeeds and lists every one.

---

### User Story 4 - Publish every change safely (Priority: P2)

Diego pushes a branch, gets a preview address to try on a real phone, and can't merge a change that breaks the site.

**Why this priority**: every later feature is reviewed and released this way.

**Independent Test**: push a branch with a deliberate mistake and check that it can't be merged; fix it, merge, and see it live.

**Acceptance Scenarios**:

1. **Given** a pushed feature branch, **When** the deploy finishes, **Then** it has its own preview address.
2. **Given** a pull request, **When** any check fails (code quality, types, tests, build, size, known vulnerabilities, browser tests or accessibility), **Then** it can't be merged.
3. **Given** a change merged to `main`, **When** the deploy finishes, **Then** it is live on the production address.
4. **Given** the live site, **When** any page is opened, **Then** it arrives with the security headers in [quality.md](../../docs/engineering/quality.md) and no error or warning appears in the browser console.

---

### User Story 5 - Share a link and be found (Priority: P3)

Someone pastes a link to a page in a chat, and the preview shows what it is. After launch, a search for Diego's name finds the site.

**Why this priority**: it matters at launch, but the site is useful without it.

**Independent Test**: check the preview of each kind of page with a link-preview tool.

**Acceptance Scenarios**:

1. **Given** a link to any page, **When** it is pasted in a chat or social app, **Then** the preview shows that page's title and description and the mission patch image.
2. **Given** the site has not launched yet, **When** a search engine visits, **Then** it is asked not to list any page.
3. **Given** the launch setting is on, **When** a search engine visits, **Then** it may list every page, finds them all in the sitemap, and can read that "Diegox" and "Diego Adrian Charca Flores" are the same person.

### Edge Cases

- **Optional content is missing** (no link, no moons, no screenshot, no location): that part is left out, with no empty label or gap. Placeholder content shows a dashed slot where the screenshot will go.
- **A content type has no entries:** its section disappears from the home page, the map and the header, its short address opens the top of the home page, and the build still succeeds.
- **Very long titles, words or lists:** text wraps inside its card at 320 px and at 200% zoom.
- **The browser blocks local storage:** the reduced-motion switch still works for the current page, with no error.
- **Scripting is off:** the reduced-motion switch is not shown, and the device setting applies.
- **An address with or without a trailing slash, and `/dev/null`:** both open the right page.
- **Content that contains code or markup:** it is shown as text and never runs.
- **High-contrast or forced colours mode:** text, focus and controls stay visible.

## Requirements *(mandatory)*

### Functional Requirements

**Pages**

- **FR-001**: The site MUST have the pages in the page list of the [feature doc](../../docs/features/01-plain-view.md): home, about, one per project, one per experiment, experience, stack, one per extra, now, /dev/null, contact, system (the map), colophon, and a page for unknown addresses.
- **FR-002**: Every page MUST show all its content and working links with scripting turned off.
- **FR-003**: The home page MUST show the full name as the main heading above the DIEGO✦ wordmark, then the tagline, and one section per content type, each linking to its pages.
- **FR-032**: The home page MUST list every item in short form, and leave the rest to the item's own page:
  - Projects: title, tagline and date.
  - Experiments: title, summary and year.
  - Extras: title, kind and date.
  - Experience: one line per role, with title, company and dates.
  - Stack: core technologies only.
  - Now and /dev/null: names only.
  - About: the bio. Contact: all the links.
- **FR-004**: Every page MUST have a header with the mission patch and the nickname, linking to the home page. Next to them, laptops MUST show links to Projects (that section of the home page), Experience, About, Contact and Map; phones MUST show Map only. Every page MUST also have a footer with contact, map and colophon links and the reduced-motion switch.
- **FR-005**: The map page MUST list every page of the site except the unknown-address page.
- **FR-031**: `/projects`, `/experiments` and `/extras` MUST forward to the matching section of the home page, also with scripting turned off. They are not pages, so they are not in the map or the sitemap.
- **FR-033**: A project page MUST end with a link to the next project: the next older one, and the oldest leads to the newest (D-054).
- **FR-006**: Lists MUST be ordered from the content itself: newest first for projects, experiments, roles and extras; by category, then tier, for the stack.
- **FR-007**: The site MUST NOT show links to things that don't exist yet, such as "Enter the universe", the terminal or the ship cursor switch.

**Look**

- **FR-008**: Pages MUST follow [art-direction.md](../../docs/design/art-direction.md) and the plain view layout in [components.md](../../docs/design/components.md): cream cards with ink outlines and hard shadows, paper grain, the P1 palette and the system fonts. The page is the navy night sky with cream cards, as in the site mock (D-052).
- **FR-009**: The mission patch, the ✦ spark, the paper grain, the button, the link underline and the focus ring MUST each be one shared piece that later features reuse.
- **FR-010**: All colours, spacing, text sizes, durations and easings MUST come from one shared set of values. A check MUST fail if a page or component uses its own.
- **FR-011**: Pages MUST follow the layout of screen 10 of `space-design-drafts.html`, the components of `docs/explorations/ui-kit.html` (D-051) and the night look of `docs/explorations/site-mock.html` (D-048, D-052). Diego reviews the built pages on the preview at the end of User Story 1. Any visual choice that the docs and the explorations don't settle MUST be shown to Diego as a rendered comparison, at phone and laptop size, before it is built.

**Phones**

- **FR-012**: Phones MUST get the same content and features as laptops, in one column with full-width cards. The one difference is the shorter header (FR-004), because five links don't fit at 320 px; the map and the footer lead to the same pages.
- **FR-013**: Pages MUST work from 320 px wide without sideways scrolling, with touch targets of at least 44 px. Nothing may depend on hover, a mouse or a keyboard.

**Accessibility and motion**

- **FR-014**: Every page MUST meet WCAG 2.2 AA, including contrast, focus, heading order, a skip link, 200% zoom and forced colours.
- **FR-015**: Every text and background colour pair in use MUST be checked for AA contrast automatically.
- **FR-016**: With reduced motion, hover and press effects MUST keep their colour changes and drop all movement.
- **FR-017**: The footer MUST have a reduced-motion switch with two choices, "follow my system" and "always reduce". The choice MUST apply at once, be remembered on the device, and be announced to screen readers.

**Content**

- **FR-018**: All content MUST live in one place and follow [content-model.md](../../docs/experience/content-model.md). No page may hold its own copy of a fact.
- **FR-019**: The build MUST fail, naming the entry and field, when content is missing, malformed, duplicated or refers to something that doesn't exist.
- **FR-020**: The build MUST fail when the content holds a phone number, or a phone or WhatsApp link.
- **FR-021**: The build MUST list every remaining placeholder.
- **FR-022**: Facts about Diego that are not confirmed in the docs MUST be placeholders in brackets.

**Sharing and search**

- **FR-023**: Every page MUST have its own title, description, main address and preview image with the mission patch.
- **FR-024**: The site MUST provide a sitemap, crawler rules, and machine-readable facts about Diego (full name, nickname and profile links).
- **FR-025**: One launch setting, off by default, MUST decide whether search engines may list the site. Feature 12 turns it on.

**Privacy, security and publishing**

- **FR-026**: The site MUST NOT set cookies, track visitors, or load anything from another domain. The only thing it stores on the device is the reduced-motion choice.
- **FR-027**: The live site MUST send the security headers in [quality.md](../../docs/engineering/quality.md), and no page may break because of them.
- **FR-028**: Every branch MUST get a preview deploy, and `main` MUST deploy to production.
- **FR-029**: Every pull request MUST run the checks in [deployment.md](../../docs/engineering/deployment.md), plus a check for known vulnerabilities. A failing check MUST block merging.
- **FR-030**: Automated browser tests MUST cover every page, at laptop size and as a phone with touch, including an accessibility check, a visit with scripting off and a visit with reduced motion.

### Key Entities

Fields and counts are defined in [content-model.md](../../docs/experience/content-model.md).

- **Profile**: who Diego is. Name, nickname, tagline, bio, career start year and links.
- **Project**: a featured piece of work, with a date, scope and scope note, role, highlights, up to two sub-features ("moons"), an optional screenshot or short clip, and links. Refers to stack items.
- **Experiment**: a small project with a short summary, a year and an optional link.
- **Role**: a job in the mission log, with company, title, dates, what shipped and a patch motto.
- **Extra**: a certification, talk, open-source work, article or award.
- **Stack item**: a technology with a category and a tier (core, regular, occasional).
- **Now item**: something Diego is learning or building. May point to the project it became.
- **Dev/null entry**: an abandoned project with its lessons.
- **Colophon**: how the site is built. Stack, tools, credits and licences.
- **Void feed lines and off-CV facts**: defined and checked here, but not shown until features 06 and 11.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The main content of every page is visible in under 2.0 seconds on a mid-range phone over 4G.
- **SC-002**: Nothing jumps while a page loads (layout shift under 0.05), and every control responds in under 200 ms.
- **SC-003**: The first visit downloads under 150 KB of compressed scripts.
- **SC-004**: 100% of pages show all their content with scripting turned off.
- **SC-005**: From any page, a visitor reaches any other page in at most 2 steps.
- **SC-006**: Automated accessibility checks find 0 problems on every page at both sizes, and every control can be used with the keyboard only.
- **SC-007**: In a page-quality audit on a mid-range phone profile, with the launch setting on, every page type scores at least 95 for performance, 100 for accessibility, 95 for best practices and 100 for search.
- **SC-008**: Changing one fact takes one edit, and it is correct everywhere after one rebuild.
- **SC-009**: 100% of the deliberately broken or forbidden content samples in the tests stop the build with a message that names the problem.
- **SC-010**: Every page type shows the right title, description and image in a link preview.
- **SC-011**: Diego can open a working preview of a pushed branch on a phone without any manual step.

## Assumptions

- **Content is placeholder for now.** Real content arrives with feature 12. Until then the public address shows placeholders, and search engines are asked not to list it.
- **What the docs already confirm is real from day one:** full name, nickname, the list of technologies and the number of roles. Everything else is a placeholder.
- **English only**, on current versions of Chrome, Edge, Firefox and Safari.
- **Decided in the plan, not here:** the content file format, the styling tool, and how the security headers work with a site that has no server.

**Dependencies**

- Diego reviews the built pages on the preview at the end of User Story 1 (FR-011).
- Diego connects the repository to the hosting account and turns on the rule that blocks merging when checks fail.

**Out of scope**: anything 3D, the loading screen, the terminal, feeding the void, sound, the ship cursor, the Planet 404 artwork (feature 11), real content, the final domain and the public launch (feature 12).
