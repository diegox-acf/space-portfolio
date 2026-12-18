import type { Profile } from '../../../content/schema.ts'
import { Markdown } from '../markdown.tsx'
import { MissionPatch } from '../mission-patch.tsx'
import { ContactLinks } from './contact-links.tsx'
import type { Form } from './parts.tsx'

/** About: the short bio on the home page; the patch, name, bio and links on the About page. */
export function AboutCard({ profile, form }: { profile: Profile; form: Form }) {
  if (form === 'short') return <Markdown className="about-short">{profile.bio}</Markdown>
  return (
    <article className="card about-card">
      <MissionPatch size="large" label={profile.fullName} />
      <div>
        <p className="kicker">{profile.nickname}</p>
        <p className="card-title">{profile.fullName}</p>
        {profile.location ? <p className="card-meta">{profile.location}</p> : null}
        <Markdown>{profile.bio}</Markdown>
        <ContactLinks links={profile.links} />
      </div>
    </article>
  )
}
