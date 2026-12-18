# Data Model: Plain View + Foundation

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Fields and counts are defined in [content-model.md](../../docs/experience/content-model.md). This file adds only what the build needs: rules, placeholders, order and tokens.

## Content files

| File | Holds |
|---|---|
| `content/schema.ts` | zod schemas. The TypeScript types come from them |
| `content/site.ts` | Site address and `launched: false`, the one launch setting (FR-025) |
| `content/profile.ts`, `projects.ts`, `experiments.ts`, `roles.ts`, `extras.ts`, `stack.ts`, `now.ts`, `dev-null.ts`, `colophon.ts` | One entity each |
| `content/void-feed.ts`, `content/off-cv.ts` | Checked here, shown from features 06 and 11 |
| `content/index.ts` | What pages import: sorted lists and lookups. No zod, so it is safe to use in the browser later |

## Placeholders

| Field type | Real value | Placeholder |
|---|---|---|
| Text | `Built the billing API` | `[Project 1]` |
| Month | `2025-06` | `[2025-06]`: shown with its brackets, sorted by the value inside |
| Career start year | `2018` | `[YEAR]` |
| Link address | `https://…` or `mailto:…` | `[GitHub URL]`: the label is shown as plain text, not as a broken link |
| Media (`Project.media`) | `{ src: '/media/billing.webp', alt: '…', kind: 'image' }` | `{ src: '[screenshot]', alt: '[alt]', kind: 'image' }`: drawn as a dashed slot (D-054) |
| Fixed choices (scope, kind, tier, category) | One of the listed values | Not possible. On a placeholder entry any value is fine. Stack tiers need Diego's confirmation |

Anything in square brackets counts as a placeholder, except Markdown links (`[text](address)`).

## Rules the build checks

| # | Rule | Fields |
|---|---|---|
| V1 | Required fields are present, and there are no unknown fields | Every content type |
| V2 | Months are `YYYY-MM`; `end` may be `present`; `end` is not before `start`. Years are four digits; `updatedAt` is `YYYY-MM-DD` | `Project.date`, `Extra.date`, `Role.start`, `Role.end`, `NowItem.started`; `Experiment.year`, `Profile.careerStartYear`; `Now.updatedAt` |
| V3 | Slugs use `a-z`, `0-9` and single dashes, and are unique within their type | `Project.slug`, `Experiment.slug`, `Role.slug`, `Extra.slug`, `NowItem.slug`, `DevNullEntry.slug` |
| V4 | Every stack name exists as a `StackItem.name`; `graduatedTo` is a `Project.slug` | `Project.stack`, `Experiment.stack`, `Role.stack`; `NowItem.graduatedTo` |
| V5 | Counts: 0–2 moons, 2–4 highlights, 1–3 lessons | `Project.moons`, `Project.highlights`, `DevNullEntry.lessons` |
| V6 | Colours are P1 token names | `Project.palette`, `Role.patch.color` |
| V7 | Link addresses are `https:`, `mailto:` or a path on this site (`/…`) | `Link.href`, `Project.links.live`, `Project.links.repo`, `Project.links.writeup`, `Experiment.link`, `Extra.link`, `Colophon.items.href`, and links inside Markdown |
| V8 | No `tel:`, `sms:` or WhatsApp address | The same fields as V7 |
| V9 | No phone-like number: 8 or more digits, allowing spaces, dots, dashes, brackets and a leading `+`. ISO dates and year ranges (`2021–2022`) are not counted | All text |
| V10 | Placeholders are listed. They never fail the build in this feature | All fields |
| V11 | `src` is a path under `/media/` (or a placeholder); `alt` is not empty; `kind` is `image` or `clip` (D-054) | `Project.media.src`, `Project.media.alt`, `Project.media.kind` |

Failing the build on placeholders once `launched` is on belongs to feature 12. Adding it here would make SC-007 (an audit with the setting on) impossible while placeholders remain.

## Order

| List | Order |
|---|---|
| Projects, extras | `date`, newest first |
| Experiments | `year`, newest first |
| Roles | `start`, newest first |
| Stack | Category, then tier (core, regular, occasional), then name |
| Now | As written; items with `graduatedTo` are hidden |
| Dev/null | As written |
| Next project (FR-033) | The projects order; the oldest project leads to the newest |

Equal dates are ordered by title.

## Reduced-motion choice

| State | Saved as `sp:motion` | `<html>` |
|---|---|---|
| Follow my system (default) | Nothing | No `data-motion`; the device setting decides |
| Always reduce | `reduce` | `data-motion="reduce"` |

The visitor moves between the two states with the footer switch. If storage is blocked, the choice lasts for the current page.

## Tokens

| File | Groups |
|---|---|
| `tokens/palette.json` | The 15 P1 colours (D-051), and the list of allowed text and background pairs with their minimum contrast |
| `tokens/motion.json` | Durations and easings from [motion.md](../../docs/design/motion.md) |
| `tokens/layout.json` | Spacing steps, text sizes, font stacks, border widths (2, 3), hard-shadow offsets (4, 6), corners, page and text widths, 44 px touch size, laptop breakpoint |

Component values come from `docs/design/components.md` (D-051); the plain view page values come from "Plain view layout" in the same file (D-052). The contrast test reads the pair list, so a new pair must be added there before it is used.
