// Copies detect-gpu's benchmark data into public/gpu-benchmarks/<version>/, so the device check
// fetches it from our own domain (D-062, contracts/commands.md). Runs before `next build` and
// before `pnpm dev`. The folder is git-ignored; the version in the path makes it safe to cache
// for a year.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const PACKAGE = join(ROOT, 'node_modules', 'detect-gpu')

export function installedVersion(): string {
  const pkg = JSON.parse(readFileSync(join(PACKAGE, 'package.json'), 'utf8')) as { version: string }
  return pkg.version
}

export function copyBenchmarks(options: {
  from: string
  publicDir: string
  version: string
}): string {
  const { from, publicDir, version } = options
  const files = existsSync(from) ? readdirSync(from).filter((f) => f.endsWith('.json')) : []
  if (files.length === 0) throw new Error(`GPU benchmarks: no benchmark data in ${from}`)
  const root = join(publicDir, 'gpu-benchmarks')
  rmSync(root, { recursive: true, force: true })
  const target = join(root, version)
  mkdirSync(target, { recursive: true })
  for (const file of files) cpSync(join(from, file), join(target, file))
  return target
}

if (import.meta.main) {
  const version = installedVersion()
  copyBenchmarks({
    from: join(PACKAGE, 'dist', 'benchmarks'),
    publicDir: join(ROOT, 'public'),
    version,
  })
  console.log(`GPU benchmarks: copied detect-gpu ${version} data into public/gpu-benchmarks/`)
}
