// pnpm check:content: runs before every build and before `pnpm dev` (FR-019 to FR-021).
// Output and exit codes: specs/001-plain-view/contracts/commands.md › Content check output.
import { checkContent, formatReport, realContent } from '../content/check.ts'

export function runContentCheck(): 0 | 1 {
  const { text, exitCode } = formatReport(checkContent(realContent()))
  if (exitCode === 0) console.log(text)
  else console.error(text)
  return exitCode
}

if (import.meta.main) process.exitCode = runContentCheck()
