import { Link } from "@/lib/router";
import { formatTotal } from "@/utils/format";
import { topicPagePath } from "@/seo/urls";
import { EmptyState, Section } from "./bits";
import { EventCard } from "./eventcard";
import { SearchAlert } from "./searchalert";
import Icon from "./icons";

/*
 * /search?q= (W9, Figma 340:37581 / 340:38303): one search across what the site can search — events and clubs
 * (the API's ?q=), the topics and interests whose names match, and, when the API sends them (the search extras,
 * docs/WEBSITE_PIXEL_LANE_B.md backend asks), speakers, the posts count, a spelling suggestion, a related topic and
 * what people are searching. Server-rendered; the box is a plain GET form. Every extra is optional: an older API
 * leaves its tab, line or section out.
 */

export const SEARCH_EVENTS = 3;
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

const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
const int = (v) => (Number.isInteger(v) && v >= 0 ? v : null);

/**
 * GET /discover/search?q= (backend ask; every field optional):
 * {suggestion, speakers: [{slug, name, headline}], speakers_total, posts_total, related_topic: {slug, name}, popular: [{label, q}]}
 */
export function parseSearchExtras(d) {
  if (!d || typeof d !== "object") return null;
  const speakers = (Array.isArray(d.speakers) ? d.speakers : [])
    .filter((s) => s && str(s.name))
    .map((s) => ({ name: str(s.name), headline: str(s.headline), href: str(s.slug) ? `/speakers/${encodeURIComponent(s.slug)}` : null }));
  const t = d.related_topic;
  return {
    suggestion: str(d.suggestion),
    speakers,
    speakersTotal: int(d.speakers_total) ?? speakers.length,
    postsTotal: int(d.posts_total) ?? 0,
    relatedTopic: t && str(t.name) && str(t.slug) ? { name: str(t.name), href: topicPagePath(t) } : null,
    popular: (Array.isArray(d.popular) ? d.popular : []).filter((p) => p && str(p.label)).map((p) => ({ label: str(p.label), q: str(p.q) || str(p.label) })).slice(0, 8),
  };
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

const searchHref = (q) => `/search?q=${encodeURIComponent(q)}`;

function Tab({ to, label, n, on = false }) {
  return (
    <li>
      {on ? (
        <span className="dc-chipbtn is-on" aria-current="true">
          <Icon name="check" size={16} />
          {label}
          <small>{n}</small>
        </span>
      ) : (
        <Link className="dc-chipbtn" to={to}>
          {label}
          <small>{n}</small>
        </Link>
      )}
    </li>
  );
}

/** Nothing matched (W9.2): a suggestion, what to try, an alert for the first word, and what people are searching. */
function NoResults({ q, extras }) {
  const words = q.split(/\s+/).filter(Boolean);
  const first = words[0];
  return (
    <>
      <h1 className="sr-title">{`No results for “${q}”`}</h1>
      {extras?.suggestion ? (
        <p className="sr-didyou">
          Did you mean <Link to={searchHref(extras.suggestion)}>{`${extras.suggestion}?`}</Link>
        </p>
      ) : null}
      <div className="sr-try">
        <h2>Try</h2>
        <ul>
          {words.length > 1 ? (
            <li>
              <Link to={searchHref(first)}>{`• Fewer words — “${first}”`}</Link>
            </li>
          ) : null}
          {extras?.relatedTopic ? (
            <li>
              <Link to={extras.relatedTopic.href}>{`• Browse ${extras.relatedTopic.name} events`}</Link>
            </li>
          ) : null}
          <li>
            <Link to={`/events?q=${encodeURIComponent(q)}`}>• Any city instead of near you</Link>
          </li>
        </ul>
      </div>
      <SearchAlert word={first} />
      {extras?.popular.length ? (
        <Section id="sr-popular" eyebrow="Popular now" title="People are searching">
          <ul className="sr-chips" aria-label="Popular searches">
            {extras.popular.map((p) => (
              <li key={p.label}>
                <Link className="dc-chipbtn" to={searchHref(p.q)}>
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}

/**
 * q        the words (trimmed), "" for none
 * events   parseEventsPage's result, or null when it couldn't be read
 * clubs    parseClubsPage's result, or null
 * topics   matchTopics' result
 * extras   parseSearchExtras' result, or null (an API without the search extras)
 */
export function SearchView({ q, events = null, clubs = null, topics = [], extras = null }) {
  const nEvents = events ? events.total : 0;
  const nClubs = clubs ? clubs.total : 0;
  const speakers = extras?.speakers || [];
  const nSpeakers = extras?.speakersTotal || 0;
  const nPosts = extras?.postsTotal || 0;
  const all = nEvents + nClubs + nSpeakers + topics.length + nPosts;
  const enc = encodeURIComponent(q);
  const more = [
    ...speakers.map((s) => ({ key: `s-${s.name}`, label: s.headline ? `${s.name} — ${s.headline}` : s.name, href: s.href })),
    ...topics.map((t) => ({ key: t.href, label: t.kind === "topic" ? `Topic: ${t.name}` : `${t.name} · ${t.topic}`, href: t.href })),
  ];
  return (
    <div className="dc-wrap sr" data-dark="">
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
      ) : all === 0 ? (
        <NoResults q={q} extras={extras} />
      ) : (
        <>
          <h1 className="sr-title">{`Results for “${q}”`}</h1>
          <ul className="sr-chips sr-tabs" aria-label="Results by kind">
            <Tab on label="All" n={all} />
            <Tab to={`/events?q=${enc}`} label="Events" n={formatTotal(nEvents, events?.capped)} />
            <Tab to={`/clubs?q=${enc}`} label="Clubs" n={formatTotal(nClubs, clubs?.capped)} />
            {nSpeakers ? <Tab to="#sr-more" label="Speakers" n={nSpeakers} /> : null}
            {topics.length ? <Tab to="#sr-more" label="Topics" n={topics.length} /> : null}
            {nPosts ? <Tab to={`/threads?q=${enc}`} label="Posts" n={nPosts} /> : null}
          </ul>

          {events?.items.length ? (
            <Section
              id="sr-events"
              className="sr-events"
              eyebrow="Events"
              title={`${formatTotal(nEvents, events.capped)} ${nEvents === 1 && !events.capped ? "event" : "events"}`}
              seeAll={`/events?q=${enc}`}
              seeAllLabel="All events"
            >
              <div className="sr-grid">
                {events.items.slice(0, SEARCH_EVENTS).map((e) => (
                  <EventCard key={e.id} event={e} headingLevel={3} phoneList />
                ))}
              </div>
            </Section>
          ) : null}

          {clubs?.items.length ? (
            <Section id="sr-clubs" eyebrow="Clubs" title={`${formatTotal(nClubs, clubs.capped)} ${nClubs === 1 && !clubs.capped ? "club" : "clubs"}`}>
              <ul className="sr-chips sr-chips--10" aria-label="Clubs">
                {clubs.items.slice(0, SEARCH_CLUBS).map((c) => (
                  <li key={c.slug || c.id}>
                    <Link className="dc-chipbtn" to={`/clubs/${encodeURIComponent(c.slug)}`}>
                      {c.location_name ? `${c.name} · ${c.location_name}` : c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {more.length ? (
            <Section id="sr-more" eyebrow={speakers.length ? (topics.length ? "Speakers & topics" : "Speakers") : "Topics"} title="More matches">
              <ul className="sr-chips sr-chips--10" aria-label={speakers.length ? "Speakers and topics" : "Topics and interests"}>
                {more.map((m) => (
                  <li key={m.key}>
                    {m.href ? (
                      <Link className="dc-chipbtn" to={m.href}>
                        {m.label}
                      </Link>
                    ) : (
                      <span className="dc-chipbtn">{m.label}</span>
                    )}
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
