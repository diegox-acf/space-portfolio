# Content model

All content lives in the repo as typed data, validated at build time. Both plain view and the 3D world read from the same source, so they can never drift apart. The format is TypeScript objects with Markdown strings, checked with zod before every build ([D-044](../decisions.md)); the fields below are the contract.

**Placeholders:** until Diego fills in real content from his CV and links, every text field holds a bracketed placeholder such as `[Project 1]`. A build check lists remaining placeholders, and the production build fails on any placeholder once launch mode is on (see [roadmap.md](../roadmap.md)).

Fields that aren't free text use these forms: a month is written `[2025-06]` (shown with its brackets, sorted by the value inside), the career start year is `[YEAR]`, and a link address is `[GitHub URL]` (its label shows as plain text, not as a broken link).

## Counts (v1)

| Type | Count | Lives in |
|---|---|---|
| Profile | 1 | Sun (`/about`), hero, plain view home |
| Project | 6 (at most 8) | Missions to real bodies (`/projects/<slug>`), [D-086](../decisions.md). The system has room for eight; the content check stops at nine (rule V13) |
| Experiment | ~4 | Asteroid belt (`/experiments/<slug>`) |
| Role | 5 | Space station modules (`/experience`) |
| Extra | ~4 | Deep-space probes (`/extras/<slug>`) |
| Stack item | ~15–25 | Six satellites around Earth, one per category (`/stack`); Observatory constellations |
| Now item | ~3 | The comet (`/now`) |
| Dev/null entry | 2–3 | Black hole (`/dev/null`) |
| Void feed line | ~10–20 | Strings streaming into the black hole |
| Off-CV fact | ~4–6 | Planet 404 (Planet Nine) card |
| Colophon | 1 | `/colophon` page, terminal `colophon` command |

## Types

### Profile

| Field | Type | Example / placeholder |
|---|---|---|
| `fullName` | string | `Diego Adrian Charca Flores` |
| `nickname` | string | `Diegox` |
| `tagline` | `{ lead: string, phrases: string[] }` | `lead`: `Software developer`; `phrases`: 1 to 6 one-line phrases of at most 36 characters, the first `[builds systems from cloud to pixels]`. The hero's split-flap board turns through the phrases; the plain hero, page descriptions, link previews and `whoami` use the still line "lead · first phrase" ([D-065](../decisions.md)); the About section shows the full line "lead · every phrase" ([D-066](../decisions.md)) |
| `bio` | markdown | `[Short bio]` |
| `location` | string? | `[City, Country]` |
| `careerStartYear` | number | `[YEAR]` (printed on the patch: "EST. YEAR") |
| `links` | Link[] | GitHub, LinkedIn, email… |

`Link`: `{ label, href, kind: 'email' | 'github' | 'linkedin' | 'x' | 'site' | 'other' }`

**No phone number, ever** ([D-038](../decisions.md)). There is no phone field, and the content check fails the build on a `tel:` or WhatsApp link, or on a phone-like number in any text field.

### Project (mission)

| Field | Type | Notes |
|---|---|---|
| `slug` | string | URL and terminal name |
| `title` | string | `[Project 1]` |
| `tagline` | string | one line |
| `date` | ISO month | picks the body: the newest goes nearest home (the Moon, Venus, Mars, Mercury, Jupiter, Saturn, then Uranus, Neptune) |
| `scope` | `'S' \| 'M' \| 'L'` | picks the craft: S flyby, M orbiter, L lander (on a gas giant, an orbiter with an entry probe) |
| `scopeNote` | string | `[team / size]`, shown as "Scope" in the card's meta row ([D-050](../decisions.md)) |
| `role` | string | what Diego did |
| `stack` | string[] | references stack item names |
| `summary` | markdown | card body |
| `highlights` | string[] | 2–4 bullets |
| `instruments` | `{ name, description }[]` | 0–2 sub-features, shown as the craft's instruments (was `moons`, [D-086](../decisions.md)) |
| `links` | `{ live?, repo?, writeup? }` | |
| `media` | `{ src, alt, kind: 'image' \| 'clip' }?` | screenshot or short clip in the card ([D-050](../decisions.md)). Left out when missing. `src` is a file on this site under `/media/`, `alt` is required, and a clip is a short muted video (`.webm` or `.mp4`). Placeholder content uses `[screenshot]`, which draws the dashed slot ([D-054](../decisions.md)) |
| `palette` | token name? | optional accent for the mission's craft and card (from P1 only) |

### Experiment (asteroid)

`slug`, `title`, `summary` (1–2 lines), `year`, `stack`, `link?`

### Role (station module)

| Field | Type | Notes |
|---|---|---|
| `slug` | string | |
| `company` | string | `[Company 1]` |
| `title` | string | `[Role]` |
| `start`, `end` | ISO month, `end` may be `present` | |
| `location` | string? | |
| `summary` | markdown | |
| `shipped` | string[] | what Diego shipped, mission-log style |
| `stack` | string[] | |
| `patch` | `{ motto, color }` | the mission patch on the module (colour from P1) |

### Extra (probe)

`slug`, `kind: 'certification' | 'talk' | 'open-source' | 'writing' | 'award' | 'other'`, `title`, `issuer` (or venue), `date`, `link?`, `summary`, `signal?` (`true` on exactly one extra: its report mentions the odd signal that leads to Planet 404, rule V14, [D-155](../decisions.md))

### Stack item (satellite / star)

| Field | Type | Notes |
|---|---|---|
| `name` | string | `Go`, `Kubernetes`… |
| `category` | `'language' \| 'frontend' \| 'backend' \| 'infra' \| 'data' \| 'tool'` | groups constellations and satellite clusters |
| `tier` | `'core' \| 'regular' \| 'occasional'` | star type: bright giant / main sequence / dwarf |

Default seed from Diego's profile (tiers to confirm): Java, Spring, Node.js, Express, Go, React, Next.js, TypeScript, Tailwind CSS, AWS, Terraform, Terragrunt, Kubernetes, Docker, SQL, NoSQL, Linux. Go is `occasional`: learned, not used in a job.

### Now item (on the comet)

`slug`, `title`, `kind: 'learning' | 'building'`, `started` (ISO month), `note`, `progress?` (free text, not a percentage), `graduatedTo?` (project slug once shipped; then it leaves `/now` and the project exists as a mission, stamped with the item's start month, [D-124](../decisions.md)). Plus a page-level `updatedAt` date.

### Dev/null entry

`slug`, `name`, `years` (e.g. `2021–2022`), `whyAbandoned`, `lessons: string[]` (1–3), `lastCommit?` (a fake-or-real last commit message, also fed to the void).

### Void feed line

Plain strings streamed into the black hole: abandoned project names, commit messages (`fix: actually fix it`, `wip`, `final_final_v2`), deleted TODOs. Placeholders are fine; they are jokes, not facts.

### Off-CV fact (Planet 404)

`{ label, text }`, e.g. `[Favourite constellation]`, `[Current hobby]`. Shown only on the Planet 404 card and in the terminal, by `cat .planet-404` and the secret command ([D-152](../decisions.md)).

### Colophon

A list of sections, each `{ title, items: { label, href?, note? }[] }`: stack, tools, credits, licences.

## Derived data (computed, never hand-edited)

- The mission's body from `date` (newest nearest home); its craft from `scope`.
- Autopilot menu groups and terminal file tree from the content lists.
- Sitemap, Open Graph metadata and JSON-LD `Person` from `Profile`.
- One satellite per stack category; Observatory constellations from categories and tiers.
