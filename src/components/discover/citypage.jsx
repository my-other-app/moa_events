import { Link } from "@/lib/router";
import { cityClubsPath, cityEventsPath, CITIES_PATH } from "@/seo/cities";
import { cityClubsHead, cityClubsIntro, cityEventsHead, cityEventsIntro, cityFinderPath, CITIES_DESCRIPTION, CITIES_TITLE } from "@/seo/citypages";
import { EmptyState, Section } from "./bits";
import { ClubCard } from "./clubcard";
import { EventCard } from "./eventcard";
import Icon from "./icons";
import { TopicChips } from "./topicbits";

/*
 * The city landing pages ("Events in Kochi", "Clubs in Kochi", the
 * /events/in hub) and the "Browse by city" links. Server-rendered views
 * with no state of their own: the cards are the site's (client components,
 * as on every list), the classes the topic and find pages' (no new styles).
 * Their words and structured data come from src/seo/citypages.js.
 */

/** Visible breadcrumbs, as the page's BreadcrumbList says them: [[name, path or null for here]]. */
export function Crumbs({ trail }) {
  return (
    <nav className="dc-crumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map(([name, to]) =>
          to ? (
            <li key={name}>
              <Link to={to}>{name}</Link>
            </li>
          ) : (
            <li key={name} aria-current="page">
              {name}
            </li>
          )
        )}
      </ol>
    </nav>
  );
}

/**
 * Cities as links, with how many upcoming events each has. `summaries` are
 * getCitySummaries()'s, already narrowed to those worth a link.
 */
export function CityChips({ summaries, label = "Cities", to = cityEventsPath }) {
  if (!summaries?.length) return null;
  return (
    <ul className="dc-chiprow dc-chiprow--wrap" aria-label={label}>
      {summaries.map((s) => (
        <li key={s.city.slug}>
          <Link className="dc-chipbtn" to={to(s.city)}>
            {s.city.name}
            {s.events ? <small>{s.moreEvents ? `${s.events}+` : s.events}</small> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** "Browse by city": a section of city links, for the find page and the city pages. */
export function CityLinks({ summaries, title = "Browse by city", sub = "Hackathons, workshops and meetups near you", id = "by-city" }) {
  if (!summaries?.length) return null;
  return (
    <div className="dc-wrap">
      <Section id={id} title={title} sub={sub} seeAll={CITIES_PATH}>
        <CityChips summaries={summaries} />
      </Section>
    </div>
  );
}

/**
 * /events/in/{city}.
 *   events    the city's upcoming events (parsed, stable), soonest first
 *   more      the API had more than it sent (the count says "60+")
 *   clubs     the city's clubs (cards, stable), most followed first; the first few show
 *   topics    every topic (for "Browse by topic"), or []
 *   others    the other cities worth a link (summaries)
 */
const CLUBS_SHOWN = 4;

/** The design's numbers under the heading (W3.3): upcoming events and the clubs running them. */
function CityStats({ events, more, hosts }) {
  if (!events) return null;
  return (
    <dl className="tp-stats">
      <div>
        <dt>upcoming</dt>
        <dd>{more ? `${events}+` : events}</dd>
      </div>
      {hosts ? (
        <div>
          <dt>{hosts === 1 ? "club" : "clubs"}</dt>
          <dd>{hosts}</dd>
        </div>
      ) : null}
    </dl>
  );
}

/** "All", the busiest kinds among the city's events, Free and This weekend: each opens the finder around the city. */
function CityChipsRow({ city, events }) {
  const kinds = new Map();
  for (const e of events) if (e.category?.id != null && e.category?.name) kinds.set(String(e.category.id), { name: e.category.name, n: (kinds.get(String(e.category.id))?.n || 0) + 1 });
  const top = [...kinds.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 3);
  const base = cityFinderPath(city);
  return (
    <ul className="dc-chiprow tp-citychips" aria-label={`Filter events in ${city.name}`}>
      <li>
        <span className="dc-chipbtn is-on" aria-current="true">
          <Icon name="check" size={14} />
          All
        </span>
      </li>
      {top.map(([id, k]) => (
        <li key={id}>
          <Link className="dc-chipbtn" to={`${base}&category=${encodeURIComponent(id)}`}>
            {k.name}
          </Link>
        </li>
      ))}
      <li>
        <Link className="dc-chipbtn" to={`${base}&price=free`}>
          Free
        </Link>
      </li>
      <li>
        <Link className="dc-chipbtn" to={`${base}&when=this_weekend`}>
          This weekend
        </Link>
      </li>
    </ul>
  );
}

export function CityEventsView({ city, events, more = false, clubs = [], topics = [], others = [] }) {
  const { heading } = cityEventsHead(city);
  const hosts = new Set(events.map((e) => e.club?.slug || e.club?.id).filter(Boolean)).size;
  return (
    <div className="dc-wrap tp" data-dark="">
      <Crumbs trail={[["Home", "/"], ["Events", "/events"], [`Events in ${city.name}`, null]]} />
      <header className="dc-findhead tp-head">
        <h1>{heading}</h1>
        <p className="tp-lede">{cityEventsIntro(city, { count: events.length, more, clubs: hosts })}</p>
        <CityStats events={events.length} more={more} hosts={hosts} />
      </header>
      {events.length ? <CityChipsRow city={city} events={events} /> : null}

      <section className="tp-section" aria-labelledby="city-events-title">
        <div className="dc-resultline">
          <h2 id="city-events-title" className="tp-h2">
            {`Upcoming events in ${city.name}`}
          </h2>
          {events.length ? (
            <Link className="dc-seeall" to={cityFinderPath(city)}>
              {more ? "See them all" : "Filter by day, price and type"} <Icon name="arrowRight" size={16} />
            </Link>
          ) : null}
        </div>
        {events.length ? (
          <div className="dc-grid">
            {events.map((e) => (
              <EventCard key={e.id} event={e} headingLevel={3} />
            ))}
          </div>
        ) : (
          <EmptyState title={`No upcoming events in ${city.name} right now`} message="Clubs add new events all the time. See everything that's on, or join one online.">
            <Link className="dc-btn" to="/events">
              Browse all events
            </Link>
            <Link className="dc-btn dc-btn--ghost" to="/events?type=online">
              Online events
            </Link>
          </EmptyState>
        )}
      </section>

      {clubs.length ? (
        <Section id="city-clubs" eyebrow={`Clubs in ${city.name}`} title="Clubs that run events here" sub="Follow them to hear about their next event first" seeAll={cityClubsPath(city)}>
          <div className="dc-grid dc-grid--4">
            {clubs.slice(0, CLUBS_SHOWN).map((c) => (
              <ClubCard key={c.slug || c.id} club={c} headingLevel={3} />
            ))}
          </div>
        </Section>
      ) : null}

      {topics.length ? (
        <Section id="city-topics" eyebrow="Topics" title="Browse by topic" seeAll="/topics">
          <TopicChips topics={topics} className="tp-chips tp-chips--wide" />
        </Section>
      ) : null}

      {others.length ? (
        <Section id="other-cities" eyebrow="Nearby" title="Events in other cities" seeAll={CITIES_PATH}>
          <CityChips summaries={others} label="Other cities" />
        </Section>
      ) : null}
    </div>
  );
}

/** /clubs/in/{city}. */
export function CityClubsView({ city, clubs, more = false, others = [] }) {
  const { heading } = cityClubsHead(city);
  return (
    <div className="dc-wrap tp" data-dark="">
      <Crumbs trail={[["Home", "/"], ["Clubs", "/clubs"], [heading, null]]} />
      <header className="dc-findhead tp-head">
        <h1>{heading}</h1>
        <p className="tp-lede">{cityClubsIntro(city, { count: clubs.length, more })}</p>
      </header>
      <section className="tp-section" aria-labelledby="city-clubs-title">
        <div className="dc-resultline">
          <h2 id="city-clubs-title" className="tp-h2">
            {`Clubs in and around ${city.name}`}
          </h2>
          <Link className="dc-seeall" to={cityEventsPath(city)}>
            {`Events in ${city.name}`} <Icon name="arrowRight" size={16} />
          </Link>
        </div>
        {clubs.length ? (
          <div className="dc-grid dc-grid--4">
            {clubs.map((c) => (
              <ClubCard key={c.slug || c.id} club={c} headingLevel={3} />
            ))}
          </div>
        ) : (
          <EmptyState title={`No clubs in ${city.name} yet`} message="Browse the clubs on MyOtherApp, or bring yours.">
            <Link className="dc-btn" to="/clubs">
              Browse clubs
            </Link>
            <Link className="dc-btn dc-btn--ghost" to="/for-clubs">
              For clubs
            </Link>
          </EmptyState>
        )}
      </section>
      {others.length ? (
        <Section id="other-cities" eyebrow="Nearby" title="Clubs in other cities" seeAll={CITIES_PATH}>
          <CityChips summaries={others} label="Other cities" to={cityClubsPath} />
        </Section>
      ) : null}
    </div>
  );
}

/** /events/in: the cities with upcoming events, Kerala's first. `groups` are cityGroups()'s. */
export function CitiesView({ groups }) {
  // The design groups by state (W3.1), Kerala's first as the summaries come.
  const rows = groups.flatMap(([, r]) => r);
  const states = [];
  for (const r of rows) {
    const g = states.find(([name]) => name === r.city.state);
    if (g) g[1].push(r);
    else states.push([r.city.state, [r]]);
  }
  return (
    <div className="dc-wrap tp" data-dark="">
      <Crumbs trail={[["Home", "/"], ["Events", "/events"], ["All cities", null]]} />
      <header className="dc-findhead tp-head">
        <h1>{CITIES_TITLE}</h1>
        <p className="tp-lede">
          {rows.length
            ? `Every city with an upcoming event has its own page. ${rows.length} ${rows.length === 1 ? "city" : "cities"} across ${states.length} ${states.length === 1 ? "state" : "states"}.`
            : CITIES_DESCRIPTION}
        </p>
      </header>
      {states.length ? (
        states.map(([name, list]) => (
          <section key={name} className="tp-state" aria-labelledby={`cities-${name.toLowerCase().replace(/\W+/g, "-")}`}>
            <h2 className="tp-h2" id={`cities-${name.toLowerCase().replace(/\W+/g, "-")}`}>
              {name}
            </h2>
            <ul className="tp-citygrid" aria-label={`Cities in ${name}`}>
              {list.map((r) => (
                <li key={r.city.slug}>
                  <Link className="tp-citytile" to={cityEventsPath(r.city)}>
                    <span className="tp-citytile-text">
                      <span className="tp-citytile-name">{r.city.name}</span>
                      {r.city.also.length ? <span className="tp-citytile-also">{r.city.also.slice(0, 2).join(", ")}</span> : null}
                    </span>
                    <span className="tp-citytile-n">{r.moreEvents ? `${r.events}+` : r.events} upcoming</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <EmptyState title="No city has upcoming events right now" message="Clubs add new events all the time. See everything that's on, or join one online.">
          <Link className="dc-btn" to="/events">
            Browse all events
          </Link>
          <Link className="dc-btn dc-btn--ghost" to="/events?type=online">
            Online events
          </Link>
        </EmptyState>
      )}
      {states.length ? <p className="tp-note">Cities show here once they have an upcoming event.</p> : null}
    </div>
  );
}
