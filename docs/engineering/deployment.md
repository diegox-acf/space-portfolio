# Deployment

## Now: Vercel

- **Build:** `pnpm build` checks the content, runs Next.js with `output: 'export'`, then finalizes `out/`: it writes each page's security policy ([D-045](../decisions.md)) and fixes two Next.js export problems (prefetch file names on Windows, routes with no entries). The result is a fully static site in `out/`.
- **Settings in `vercel.json`:** `framework: null` and `outputDirectory: "out"`, so Vercel serves plain files the way S3 will; `cleanUrls: true`; `trailingSlash: false`. Node 26.x and pnpm 12 are pinned in `package.json`.
- **Project:** a Vercel project connected to the GitHub repository.
  - **Preview deploys** for every branch and pull request (each Spec Kit feature branch, e.g. `001-plain-view`, gets its own preview URL).
  - **Production** deploys from `main`.
- **Domain:** Vercel's default domain until Diego chooses one.
- **Environment variables:** none needed (no backend, no secrets).
- **Project settings (Diego, once):** previews open without a login, so they can be tried on a phone; the Vercel toolbar is off, because it loads from another domain and the security policy blocks it.
- **Headers** (in `vercel.json`):
  - Security headers from [quality.md](quality.md) (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and the CSP's `frame-ancestors`; the rest of the CSP is in each page).
  - Long-lived immutable caching for hashed assets (`/_next/static/*`, fonts, star data); short caching for HTML.
- **404:** the exported `404.html` (Planet 404) is served for unknown paths.
- **Check in feature 01:** clean URLs and trailing slashes, and that `/dev/null` resolves correctly.

## CI (GitHub Actions)

On every pull request and push to `main`:

1. `pnpm install --frozen-lockfile`
2. Dependency audit (`pnpm audit --audit-level high`)
3. Lint, format check and type check
4. Unit and component tests
5. Build (static export) + bundle-size check
6. Playwright e2e with axe (Chromium, laptop and phone) against the built site

Steps 2 to 5 run on one machine. Step 6 runs at the same time on ten, each with its own build and every tenth test, because the browser tests alone take about 50 minutes on one. The check `check` passes only when all of them do.

Vercel builds and deploys separately; a failing CI check blocks merging.

## Branches

- `main` is always deployable.
- One branch per Spec Kit feature (`NNN-feature-name`), merged by pull request after the definition of done.

## Later: AWS

To be discussed (see [later.md](../later.md)). The plan in short:

- **S3** (private bucket) + **CloudFront** (Origin Access Control) + **ACM** certificate + **Route 53** domain.
- Provisioned with **Terraform + Terragrunt**.
- A CloudFront Function for clean URLs and trailing slashes, and the 404 page mapping.
- Deploys from GitHub Actions with **OIDC** (no long-lived keys): sync `out/` to S3, invalidate CloudFront.
- The static export moves without code changes; the infrastructure itself can become content (a satellite or the `colophon` command).
