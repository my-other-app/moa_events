import { Link } from "@/lib/router";
import { eventPagePath } from "@/seo/urls";
import { formatWhen } from "@/utils/format";
import { EmptyState } from "../discover/bits";
import { Face, RichText } from "../discover/eventparts";
import { Trail } from "../discover/trail";
import { SpeakerFollow } from "./speakerislands";

/**
 * A speaker's page, as Figma W7.2 (340:35505; src/app/speakers/[slug]/page.jsx renders it on the server): the trail,
 * their photo (or initials), name, "headline · city" and links, their bio, the next talks (each a card with Register)
 * and the past ones (a row to the event, with its slides and recording), and "Is this you?" until it is claimed.
 * `page` is parseSpeakerPage's result after stableSpeakerPage (every image a /media address). Only Follow runs in the
 * browser; Figma draws no Follow, so it sits at the head's right (kept, owner question in WEBSITE_PIXEL_LANE_B.md).
 */

const shortDay = (iso) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : null);
const eventOf = (t) => (t.slug || t.eventId !== null ? { slug: t.slug, id: t.eventId } : null);

function NextTalk({ talk }) {
  const ev = eventOf(talk);
  const line = [talk.talkTitle ? talk.name : null, formatWhen(talk.date), talk.room, talk.city].filter(Boolean).join(" · ");
  return (
    <li className="sp-next">
      <div className="sp-next-text">
        <h3 className="sp-next-title">{ev ? <Link to={eventPagePath(ev)}>{talk.talkTitle || talk.name}</Link> : talk.talkTitle || talk.name}</h3>
        {line ? <p className="sp-next-line">{line}</p> : null}
      </div>
      {ev ? (
        <Link className="dc-btn dc-btn--accent sp-next-go" to={eventPagePath(ev, "register")}>
          Register
        </Link>
      ) : null}
    </li>
  );
}

function PastTalk({ talk }) {
  const ev = eventOf(talk);
  const head = [talk.talkTitle ? talk.name : null, shortDay(talk.date)].filter(Boolean).join(" · ");
  const extras = [talk.slides ? ["slides", talk.slides] : null, talk.recording ? ["recording", talk.recording] : null].filter(Boolean);
  return (
    <li className={`sp-past${ev ? " is-link" : ""}`}>
      <div className="sp-past-text">
        <h3 className="sp-past-title">{ev ? <Link to={eventPagePath(ev)}>{talk.talkTitle || talk.name}</Link> : talk.talkTitle || talk.name}</h3>
        <p className="sp-past-line">
          {head}
          {extras.map(([label, url]) => (
            <span key={label}>
              {" · "}
              <a href={url} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            </span>
          ))}
        </p>
      </div>
      {ev ? (
        <span className="sp-past-arrow" aria-hidden="true">
          →
        </span>
      ) : null}
    </li>
  );
}

export function SpeakerView({ page }) {
  const first = page.name.split(/\s+/)[0];
  const sub = [page.headline, page.city].filter(Boolean).join(" · ");
  return (
    <article className="sp sp--w7" aria-labelledby="sp-title">
      <div className="dc-wrap sp-wrap" data-dark="">
        <Trail trail={[["Home", "/"], ["Speakers", null], [page.name, null]]} />
        <header className="sp-head">
          <Face name={page.name} src={page.photo} size={56} />
          <div className="sp-intro">
            <h1 id="sp-title" className="sp-name">
              {page.name}
            </h1>
            {sub ? <p className="sp-headline">{sub}</p> : null}
            {page.links.length ? (
              <ul className="sp-links" aria-label={`${page.name} elsewhere`}>
                {page.links.map((l) => (
                  <li key={l.kind}>
                    <a className="sp-tag" href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`${page.name} on ${l.label} (opens in a new tab)`}>
                      {l.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="sp-side">
            <SpeakerFollow slug={page.slug} name={page.name} followers={page.followers} />
          </div>
        </header>

        {page.bio ? <RichText text={page.bio} className="sp-bio" /> : null}

        <section id="upcoming" className="sp-section" aria-labelledby="upcoming-title">
          <div>
            <p className="dc-section-eyebrow">Speaking next</p>
            <h2 id="upcoming-title" className="sp-h2">
              Upcoming talks
            </h2>
          </div>
          {page.upcoming.length ? (
            <ul className="sp-list">
              {page.upcoming.map((t) => (
                <NextTalk key={t.eventId} talk={t} />
              ))}
            </ul>
          ) : (
            <p className="sp-empty">{`Nothing coming up just now. Follow ${first} to hear when they're on a new event.`}</p>
          )}
        </section>

        {page.past.length ? (
          <section id="past" className="sp-section" aria-labelledby="past-title">
            <div>
              <p className="dc-section-eyebrow">Past talks</p>
              <h2 id="past-title" className="sp-h2">
                Slides and recordings
              </h2>
            </div>
            <ul className="sp-list sp-list--past">
              {page.past.map((t) => (
                <PastTalk key={t.eventId} talk={t} />
              ))}
            </ul>
          </section>
        ) : null}

        {page.claimed ? null : (
          <p className="sp-claimline">
            <Link to="/speakers/me">Is this you? Claim and edit this profile.</Link>
          </p>
        )}
      </div>
    </article>
  );
}

/** A speaker address with no public page behind it: said kindly, with somewhere to go. */
export function SpeakerMissing() {
  return (
    <div className="dc-wrap">
      <div className="dc-section">
        <EmptyState as="h1" title="We couldn't find that speaker" message="The link may be old, or the speaker's page may not be public.">
          <Link className="dc-btn" to="/events">
            Find events
          </Link>
          <Link className="dc-btn dc-btn--ghost" to="/clubs">
            Browse clubs
          </Link>
        </EmptyState>
      </div>
    </div>
  );
}
