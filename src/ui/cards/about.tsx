import type { Profile } from '../../../content/schema.ts'
import { Markdown } from '../markdown.tsx'
import { MissionPatch } from '../mission-patch.tsx'
import { ContactLinks } from './contact-links.tsx'
import { Dots, type Form } from './parts.tsx'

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
export function AboutCard({
  profile,
  form,
  kicker,
  titleId,
}: {
  profile: Profile
  form: Form
  /** On the landing card: what the place is; the nickname then joins the location. */
  kicker?: string
  titleId?: string
}) {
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
        <p className="kicker">{kicker ?? profile.nickname}</p>
        <h2 className="card-title" id={titleId} tabIndex={titleId ? -1 : undefined}>
          {profile.fullName}
        </h2>
        {kicker ? (
          <p className="card-meta">
            <Dots parts={[profile.nickname, profile.location]} />
          </p>
        ) : profile.location ? (
          <p className="card-meta">{profile.location}</p>
        ) : null}
        <Markdown>{profile.bio}</Markdown>
        <AboutTagline tagline={profile.tagline} />
        <ContactLinks links={profile.links} />
      </div>
    </article>
  )
}
