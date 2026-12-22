import type { Profile } from '../../../content/schema.ts'
import { Markdown } from '../markdown.tsx'
import { MissionPatch } from '../mission-patch.tsx'
import { ContactLinks } from './contact-links.tsx'
import type { Form } from './parts.tsx'

/** Under the bio: the tagline's lead and every phrase, page text in every mode (D-066). */
function AboutTagline({ tagline }: { tagline: Profile['tagline'] }) {
  return (
    <p className="about-tagline">
      <span className="about-tagline-lead">{tagline.lead}</span>
      {tagline.phrases.map((phrase) => ` · ${phrase}`).join('')}
    </p>
  )
}

/** About: the short bio on the home page; the patch, name, bio and links on the About page. */
export function AboutCard({ profile, form }: { profile: Profile; form: Form }) {
  if (form === 'short')
    return (
      <>
        <Markdown className="about-short">{profile.bio}</Markdown>
        <AboutTagline tagline={profile.tagline} />
      </>
    )
  return (
    <article className="card about-card">
      <MissionPatch size="large" label="Mission patch" />
      <div>
        <p className="kicker">{profile.nickname}</p>
        <h2 className="card-title">{profile.fullName}</h2>
        {profile.location ? <p className="card-meta">{profile.location}</p> : null}
        <Markdown>{profile.bio}</Markdown>
        <AboutTagline tagline={profile.tagline} />
        <ContactLinks links={profile.links} />
      </div>
    </article>
  )
}
