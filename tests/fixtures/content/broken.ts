// Broken content samples for tests/unit/content-check.test.ts. Each one breaks one rule
// from specs/001-plain-view/data-model.md › Rules. The phone numbers are made up.
import { experiments } from '../../../content/experiments.ts'
import { now } from '../../../content/now.ts'
import { profile } from '../../../content/profile.ts'
import { projects } from '../../../content/projects.ts'

const [first, second] = projects as [(typeof projects)[number], (typeof projects)[number]]

/** V1: a required field is missing. */
export const missingField = [{ ...first, title: undefined }, ...projects.slice(1)]

/** V2: a wrong Project.date. */
export const wrongDate = [{ ...first, date: 'June 2025' }, ...projects.slice(1)]

/** V3: the same slug twice. */
export const repeatedSlug = [first, { ...second, slug: first.slug }, ...projects.slice(2)]

/** V4: a stack name that is not a StackItem.name. */
export const unknownStack = [{ ...first, stack: ['Java', 'Cobol'] }, ...projects.slice(1)]

/** V4: graduatedTo names no project. */
export const unknownGraduate = {
  ...now,
  items: [{ ...now.items[0]!, graduatedTo: 'no-such-project' }, ...now.items.slice(1)],
}

/** V8: tel:, sms: and WhatsApp addresses. */
export const phoneLinks = {
  ...profile,
  links: [
    { label: 'Call', href: 'tel:+15550101', kind: 'other' },
    { label: 'Text', href: 'sms:+15550101', kind: 'other' },
    { label: 'WhatsApp', href: 'https://wa.me/15550101', kind: 'other' },
  ],
}

/** V8 inside Markdown. */
export const markdownPhoneLink = {
  ...profile,
  bio: 'Say hi on [WhatsApp](https://api.whatsapp.com/send?x=1).',
}

/** V9: a phone-like number in free text. */
export const phoneInText = experiments.map((e, i) =>
  i === 0 ? { ...e, summary: 'Call me: +1 (555) 010-1234' } : e,
)

/** V11: media on another domain. */
export const outsideMedia = [
  { ...first, media: { src: 'https://cdn.example.com/shot.png', alt: 'Shot', kind: 'image' } },
  ...projects.slice(1),
]
