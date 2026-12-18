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
| Fixed choices (scope, kind, tier, category) | One of the listed values | Not possible. On a placeholder entry any value is fine. Stack tiers need Diego's confirmation |

Anything in square brackets counts as a placeholder, except Markdown links (`[text](address)`).

## Rules the build checks

| # | Rule | Applies to |
|---|---|---|
| V1 | Required fields are present, and there are no unknown fields | All |
| V2 | Months are `YYYY-MM`; `end` may be `present`; `end` is not before `start` | Projects, roles, extras, now |
| V3 | Slugs use `a-z`, `0-9` and single dashes, and are unique within their type | All with a slug |
| V4 | Every `stack` name exists in `stack.ts`; `graduatedTo` is a project slug | Projects, experiments, roles, now |
| V5 | Counts: 0–2 moons, 2–4 highlights, 1–3 lessons | Projects, dev/null |
| V6 | Colours are P1 token names | Projects, roles |
| V7 | Link addresses are `https:`, `mailto:` or a path on this site (`/…`) | All links, also inside Markdown |
| V8 | No `tel:`, `sms:` or WhatsApp address | All links, also inside Markdown |
| V9 | No phone-like number: 8 or more digits, allowing spaces, dots, dashes, brackets and a leading `+`. ISO dates and year ranges (`2021–2022`) are not counted | All text |
| V10 | Placeholders are listed. They never fail the build in this feature | All |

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
