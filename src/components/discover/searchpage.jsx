import { Link } from "@/lib/router";
import { formatTotal } from "@/utils/format";
import { topicPagePath } from "@/seo/urls";
import { EmptyState, Section } from "./bits";
import { Crumbs } from "./chrome";
import { EventCard } from "./eventcard";
import Icon from "./icons";

/*
 * /search?q= (W9): one search across what the site can search — events and
 * clubs (the API's ?q=), and the topics and interests whose names match.
 * Server-rendered, nothing of its own in the browser: the box is a plain
 * GET form. Speakers and posts aren't searchable (no API), so the design's
 * "Speakers" and "Posts" tabs are left out (EVENT_PAGE_PARITY G89).
 */

export const SEARCH_EVENTS = 6;
export const SEARCH_CLUBS = 8;

/** The topics, and the interests inside them, whose names hold the words: [{kind, name, href, topic}]. */
export function matchTopics(topics, q) {
  const words = String(q || "").trim().toLowerCase();
  if (!words || !Array.isArray(topics)) return [];
  const out = [];
  for (const t of topics) {
    if (t.name.toLowerCase().includes(words)) out.push({ kind: "topic", name: t.name, href: topicPagePath(t) });
    for (const i of t.interests || []) if (i.name.toLowerCase().includes(words)) out.push({ kind: "interest", name: i.name, topic: t.name, href: topicPagePath(t, i.id) });
  }
  return out.slice(0, 12);
}

function SearchBox({ q }) {
  return (
    <form className="sr-box" action="/search" method="get" role="search">
      <Icon name="search" size={18} />
      <label className="dc-sr" htmlFor="sr-q">
        Search events, clubs and topics
      </label>
      <input id="sr-q" name="q" type="search" defaultValue={q} placeholder="Search events, clubs, topics" enterKeyHint="search" maxLength={100} />
    </form>
  );
}

/**
 * q        the words (trimmed), "" for none
 * events   parseEventsPage's result, or null when it couldn't be read
 * clubs    parseClubsPage's result, or null
 * topics   matchTopics' result
 */
export function SearchView({ q, events = null, clubs = null, topics = [] }) {
  const nEvents = events ? events.total : 0;
  const nClubs = clubs ? clubs.total : 0;
  const all = nEvents + nClubs + topics.length;
  const enc = encodeURIComponent(q);
  return (
    <div className="dc-wrap sr" data-dark="">
      <Crumbs trail={[["Home", "/"], ["Search", null]]} />
      <SearchBox q={q} />
      {!q ? (
        <EmptyState as="h1" title="Search MyOtherApp" message="Find events, clubs and topics by name: a hackathon, a club, “Flutter”, “AI”…">
          <Link className="dc-btn" to="/events">
            Browse events
          </Link>
          <Link className="dc-btn dc-btn--ghost" to="/topics">
            Topics
          </Link>
        </EmptyState>
      ) : (
        <>
          <h1 className="sr-title">{`Results for “${q}”`}</h1>
          <ul className="dc-chiprow sr-tabs" aria-label="Results by kind">
            <li>
              <span className="dc-chipbtn is-on" aria-current="true">
                <Icon name="check" size={14} />
                All<small>{all}</small>
              </span>
            </li>
            <li>
              <Link className="dc-chipbtn" to={`/events?q=${enc}`}>
                Events<small>{formatTotal(nEvents, events?.capped)}</small>
              </Link>
            </li>
            <li>
              <Link className="dc-chipbtn" to={`/clubs?q=${enc}`}>
                Clubs<small>{formatTotal(nClubs, clubs?.capped)}</small>
              </Link>
            </li>
            {topics.length ? (
              <li>
                <a className="dc-chipbtn" href="#sr-topics">
                  Topics<small>{topics.length}</small>
                </a>
              </li>
            ) : null}
          </ul>

          {all === 0 ? (
            <EmptyState title={`Nothing matches “${q}”`} message="Try fewer or different words, or browse what's on.">
              <Link className="dc-btn" to="/events">
                Browse events
              </Link>
              <Link className="dc-btn dc-btn--ghost" to="/clubs">
                Browse clubs
              </Link>
            </EmptyState>
          ) : null}

          {events?.items.length ? (
            <Section id="sr-events" eyebrow="Events" title={`${formatTotal(nEvents, events.capped)} ${nEvents === 1 && !events.capped ? "event" : "events"}`} seeAll={`/events?q=${enc}`}>
              <div className="dc-grid">
                {events.items.slice(0, SEARCH_EVENTS).map((e) => (
                  <EventCard key={e.id} event={e} headingLevel={3} />
                ))}
              </div>
            </Section>
          ) : null}

          {clubs?.items.length ? (
            <Section id="sr-clubs" eyebrow="Clubs" title={`${formatTotal(nClubs, clubs.capped)} ${nClubs === 1 && !clubs.capped ? "club" : "clubs"}`} seeAll={`/clubs?q=${enc}`}>
              <ul className="dc-chiprow dc-chiprow--wrap" aria-label="Clubs">
                {clubs.items.slice(0, SEARCH_CLUBS).map((c) => (
                  <li key={c.slug || c.id}>
                    <Link className="dc-chipbtn" to={`/clubs/${encodeURIComponent(c.slug)}`}>
                      {c.name}
                      {c.location_name ? <small>{c.location_name}</small> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {topics.length ? (
            <Section id="sr-topics" eyebrow="Topics" title="More matches">
              <ul className="dc-chiprow dc-chiprow--wrap" aria-label="Topics and interests">
                {topics.map((t) => (
                  <li key={t.href}>
                    <Link className="dc-chipbtn" to={t.href}>
                      {t.kind === "topic" ? `Topic: ${t.name}` : `${t.name} · ${t.topic}`}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </>
      )}
    </div>
  );
}
