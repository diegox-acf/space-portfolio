# Contract: Routes

What every address returns. Later features (cards, terminal, autopilot) link to these addresses, so they must not change without a decision.

## Pages

| Address | Title | Main heading | In map and sitemap |
|---|---|---|---|
| `/` | `Diegox · Diego Adrian Charca Flores` | Full name | Yes |
| `/about` | `About · Diegox` | About | Yes |
| `/projects/<slug>` | `<title> · Diegox` | Project title | Yes |
| `/experiments/<slug>` | `<title> · Diegox` | Experiment title | Yes |
| `/experience` | `Experience · Diegox` | Experience | Yes |
| `/stack` | `Stack · Diegox` | Stack | Yes |
| `/extras/<slug>` | `<title> · Diegox` | Extra title | Yes |
| `/now` | `Now · Diegox` | Now | Yes |
| `/dev/null` | `/dev/null · Diegox` | /dev/null | Yes |
| `/contact` | `Contact · Diegox` | Contact | Yes |
| `/system` | `Map · Diegox` | Map | Yes |
| `/colophon` | `Colophon · Diegox` | Colophon | Yes |
| Anything else | `404 · Diegox` | 404 · lost in space | No; status 404 |

- No trailing slash. `/about/` redirects to `/about`.
- Every page has one `h1`, a description, a canonical address, and Open Graph and Twitter tags with `/og.png`.

## Forwards

| Address | Goes to |
|---|---|
| `/projects` | `/#projects` |
| `/experiments` | `/#experiments` |
| `/extras` | `/#extras` |

They work without scripting, carry `noindex`, and are not in the map or the sitemap. If the type has no entries, the home page opens at the top.

## Home page section ids

`about`, `projects`, `experiments`, `experience`, `stack`, `extras`, `now`, `dev-null`, `contact`

## Files

| Address | Content |
|---|---|
| `/sitemap.xml` | Every page marked "Yes" above |
| `/robots.txt` | Allows crawling. Names the sitemap only after launch |
| `/og.png` | Mission patch, 1200 × 630 |
| `/favicon.svg` | Simplified patch |

Before launch, every page carries `noindex`. Crawling stays allowed on purpose: a crawler that is blocked by `robots.txt` never sees the `noindex`.
