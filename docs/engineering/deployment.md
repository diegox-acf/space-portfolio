# Deployment

## Now: Vercel

- **Build:** `pnpm build` with Next.js `output: 'export'` produces a fully static site in `out/`.
- **Project:** a Vercel project connected to the GitHub repository.
  - **Preview deploys** for every branch and pull request (each Spec Kit feature branch, e.g. `001-plain-view`, gets its own preview URL).
  - **Production** deploys from `main`.
- **Domain:** Vercel's default domain until Diego chooses one.
- **Environment variables:** none needed (no backend, no secrets).
- **Headers** (in `vercel.json`):
  - Security headers from [quality.md](quality.md) (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
  - Long-lived immutable caching for hashed assets (`/_next/static/*`, fonts, star data); short caching for HTML.
- **404:** the exported `404.html` (Planet 404) is served for unknown paths.
- **Check in feature 01:** clean URLs and trailing slashes, and that `/dev/null` resolves correctly.

## CI (GitHub Actions)

On every pull request and push to `main`:

1. `pnpm install --frozen-lockfile`
2. Lint and type check
3. Unit and component tests
4. Build (static export) + bundle-size check
5. Playwright e2e (Chromium) against the built site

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
