import { palette } from '../../tokens/generated/tokens.ts'

export const dynamic = 'force-static'

// The simplified mission patch (contracts/routes.md › Files): no ring text at favicon size.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<circle cx="32" cy="32" r="31" fill="${palette.ink}"/>
<circle cx="32" cy="32" r="27" fill="${palette.cream}" stroke="${palette.orange}" stroke-width="2"/>
<circle cx="32" cy="32" r="19" fill="${palette.sky}" stroke="${palette.ink}" stroke-width="2"/>
<path d="M12 32 A20 6 0 0 1 52 32" fill="none" stroke="${palette.orange}" stroke-width="4"/>
<circle cx="32" cy="31" r="8" fill="${palette.void}" stroke="${palette.sun}" stroke-width="1.5"/>
<path d="M12 32 A20 6 0 0 0 52 32" fill="none" stroke="${palette.red}" stroke-width="4"/>
</svg>`

export function GET() {
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } })
}
