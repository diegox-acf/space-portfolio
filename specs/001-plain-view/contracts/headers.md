# Contract: Security Headers

Why it is split in two: [research.md, R1](../research.md).

## Sent by the host, on every response (`vercel.json`)

| Header | Value |
|---|---|
| `Content-Security-Policy` | `frame-ancestors 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), payment=(), usb=(), geolocation=(self), gyroscope=(self), accelerometer=(self)` |

Location and tilt stay allowed for our own pages because features 02 and 09 need them. Nothing in this feature asks for either.

`/_next/static/*` also gets `Cache-Control: public, max-age=31536000, immutable`.

## Written into each page by the build (meta tag)

```text
default-src 'self';
script-src 'self' <sha256 of each inline script on this page>;
style-src 'self';
img-src 'self';
font-src 'self';
connect-src 'self';
object-src 'none';
base-uri 'none';
form-action 'none'
```

## Must hold

- The tag comes before every script in the page.
- `'unsafe-inline'` and `'unsafe-eval'` never appear.
- No page logs a policy violation, on first load or after following links.
- A script added to a page by hand does not run.
- Later features extend the policy only with a new entry in `docs/decisions.md`.
