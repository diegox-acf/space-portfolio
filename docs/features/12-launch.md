# 12 · Real content + launch

**Tier:** must · **Depends on:** 01–05, plus whichever of 06–11 are in v1 · **Milestone:** M6 Polish + launch

## Goal

Turn the finished build into Diego's public portfolio: real content instead of placeholders, a final check on real devices, a domain, and a README that introduces the project.

## User stories

- As a visitor, I read about Diego's real work, with no placeholder anywhere.
- As Diego, I can't publish a placeholder by accident.
- As a developer who finds the repo, I understand what it is, see it, and can run it in a few minutes.
- As someone who gets the link in a message, I see the right title, description and patch on the final domain.

## Behaviour

**Real content**
- Diego supplies the facts; Claude edits them into `content/`. Nothing is invented: a fact Diego has not confirmed stays a placeholder or is left out.
- Needed: bio and tagline, career start year, links, 5 roles, projects, experiments, extras, stack tiers, `/now` items, `/dev/null` entries and off-CV facts (only if feature 11 is in v1).
- Diego checks every role and project for employer-confidential details before it is committed. The phone number never appears ([D-038](../decisions.md)).

**Launch mode**
- One setting in the repo. While it is off, the site can deploy with placeholders. Once it is on, the production build fails if any placeholder remains ([experience/content-model.md](../experience/content-model.md)).

**Final checks**
- The complete test suite in CI, and the budgets in [engineering/quality.md](../engineering/quality.md) measured on the production site.
- By hand: an iPhone (Safari), a mid-range Android phone (Chrome), a Windows laptop, and Firefox and Safari on a computer when available.
- Accessibility by hand: keyboard only, a screen reader (NVDA), 200% zoom and reduced motion.

**Domain**
- Diego chooses it. Canonical URLs, `sitemap.xml`, link previews and JSON-LD use it, and the Vercel address redirects to it.

**Repo README**
- What it is, a screenshot, the live link, the stack, how to run it with pnpm, a link to `docs/`, and credits.

## Acceptance criteria

- [ ] Launch mode is on and the production build passes with no placeholders.
- [ ] Diego has approved every page's text.
- [ ] The full test suite passes, and every budget holds on the production site.
- [ ] The site works on a real iPhone and a real Android phone: plain view, hero, flight, landing and terminal.
- [ ] Every page can be used with the keyboard only and with a screen reader.
- [ ] Canonical URLs, the sitemap and link previews use the final domain; the Vercel address redirects to it.
- [ ] The README lets someone run the site locally with the commands it lists.
- [ ] The release is tagged `v1.0.0`.

## Mobile

Checked on real phones, not only emulated ones.

## Reduced motion

One complete visit with reduced motion on: every transition has its calm version.

## Out of scope

AWS hosting, translations, analytics, and anything else in [later.md](../later.md).

## Open questions

| Question | Default |
|---|---|
| What if there are fewer than 6 projects or 4 experiments? | Show fewer. The world is laid out from the content, so it adapts |
| Domain name | Vercel's default domain until Diego chooses |
| Licence for the public repo | No licence file until Diego picks one, so all rights stay reserved |
