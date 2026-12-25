import type { Role } from '../../../content/schema.ts'
import { formatRange } from '../../lib/dates.ts'
import { SECTIONS, roleKicker } from '../../lib/labels.ts'
import { ChipList } from '../chip.tsx'
import { Markdown } from '../markdown.tsx'
import { Card, CardPart, Dots, SparkList, under, type Form, type Level } from './parts.tsx'

/** A role: one line on the home page; a module card on the Experience page. */
export function RoleCard({ role, form, level = 2 }: { role: Role; form: Form; level?: Level }) {
  const dates = formatRange(role.start, role.end)
  if (form === 'short') {
    return (
      <p className="role-line">
        <span className="role-title">{role.title}</span> · {role.company} · <span>{dates}</span>
      </p>
    )
  }
  return (
    <Card
      level={level}
      kicker={roleKicker(role.patch.motto)}
      title={`${role.title} · ${role.company}`}
      meta={<Dots parts={[dates, role.location]} />}
    >
      <Markdown>{role.summary}</Markdown>
      <CardPart level={under(level)} label={SECTIONS.shipped}>
        <SparkList items={role.shipped} />
      </CardPart>
      <ChipList items={role.stack} label={SECTIONS.stack} />
    </Card>
  )
}
