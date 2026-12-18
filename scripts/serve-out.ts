// pnpm start: serves out/ the way Vercel does, so browser tests see production behaviour:
// clean URLs, a 308 for a trailing slash, 404.html with status 404, and the headers in vercel.json.
// No dependency: Node's own http server.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

interface HeaderRule {
  source: string
  headers: { key: string; value: string }[]
}

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OUT = resolve(ROOT, 'out')
const PORT = Number(process.env.PORT ?? 4173)

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
}

/** Vercel's `source` patterns: literal segments, `:name` and `(.*)`. */
function sourceToRegExp(source: string): RegExp {
  const pattern = source
    .split(/(\(\.\*\)|:[A-Za-z]\w*)/)
    .map((part) => {
      if (part === '(.*)') return '(.*)'
      if (part.startsWith(':')) return '([^/]+)'
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    })
    .join('')
  return new RegExp(`^${pattern}$`)
}

async function loadHeaderRules(): Promise<{ match: RegExp; headers: HeaderRule['headers'] }[]> {
  const config = JSON.parse(await readFile(join(ROOT, 'vercel.json'), 'utf8')) as {
    headers?: HeaderRule[]
  }
  return (config.headers ?? []).map((rule) => ({
    match: sourceToRegExp(rule.source),
    headers: rule.headers,
  }))
}

/** The file for a clean URL: `/` → index.html, `/about` → about.html, `/x.css` → x.css. */
function fileFor(pathname: string): string {
  if (pathname === '/') return 'index.html'
  return extname(pathname) ? pathname.slice(1) : `${pathname.slice(1)}.html`
}

async function readInside(relative: string): Promise<Buffer | undefined> {
  const full = resolve(OUT, normalize(relative))
  if (!full.startsWith(OUT)) return undefined
  try {
    return await readFile(full)
  } catch {
    return undefined
  }
}

const rules = await loadHeaderRules()

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost')
  let pathname: string
  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    pathname = '/'
  }

  const headers: Record<string, string> = {}
  for (const rule of rules) {
    if (rule.match.test(pathname)) for (const { key, value } of rule.headers) headers[key] = value
  }

  // trailingSlash: false and cleanUrls: true
  const redirect =
    pathname !== '/' && pathname.endsWith('/')
      ? pathname.replace(/\/+$/, '') || '/'
      : pathname.endsWith('.html')
        ? pathname.replace(/(index)?\.html$/, '') || '/'
        : undefined
  if (redirect !== undefined) {
    response.writeHead(308, { ...headers, Location: redirect + url.search })
    response.end()
    return
  }

  const file = fileFor(pathname)
  const body = await readInside(file)
  if (body) {
    response.writeHead(200, {
      ...headers,
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    })
    response.end(body)
    return
  }

  const notFound = await readInside('404.html')
  response.writeHead(404, { ...headers, 'Content-Type': TYPES['.html'] })
  response.end(notFound ?? 'Not found')
})

server.listen(PORT, () => {
  console.log(`Serving out/ at http://localhost:${PORT}`)
})
