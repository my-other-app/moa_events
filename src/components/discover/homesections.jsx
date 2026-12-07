import { Link } from "@/lib/router";
import { CLUBS_URL } from "@/config";
import { formatCount } from "@/utils/format";
import { signupUrl } from "@/utils/pricing";
import { CITIES_PATH, cityEventsPath } from "@/seo/cities";
import Icon from "./icons";

/*
 * The home page's own sections (W1.1): the eyebrowed section head, what do
 * you feel like doing (the categories), the cities, how it works, the band
 * for clubs and the questions. All server-rendered, all the same for
 * everyone; each one with nothing real to show is left out.
 */

/** Eyebrow, Bebas title, a line under it, and "See all →" on the right. */
export function HomeHead({ id, eyebrow, title, sub, more, moreLabel = "See all" }) {
  return (
    <div className="hm-head">
      <div>
        {eyebrow ? <p className="hm-eyebrow">{eyebrow}</p> : null}
        <h2 id={id}>{title}</h2>
        {sub ? <p className="hm-sub">{sub}</p> : null}
      </div>
      {more ? (
        <Link className="hm-more" to={more} aria-label={`${moreLabel}: ${title}`}>
          {moreLabel} <Icon name="arrowRight" size={14} />
        </Link>
      ) : null}
    </div>
  );
}

/** A band across the page; `tone` "subtle" is the pale grey one. */
export function HomeBand({ id, tone = "", label, children }) {
  return (
    <section id={id} className={`hm-band${tone ? ` hm-band--${tone}` : ""}`} aria-labelledby={label}>
      {children}
    </section>
  );
}

/** "What do you feel like doing?": every category with something coming up, busiest first. */
export function BrowseTypes({ categories }) {
  const shown = [...(categories || [])].sort((a, b) => b.upcoming - a.upcoming);
  if (!shown.length) return null;
  return (
    <HomeBand id="by-type" label="by-type-title">
      <HomeHead id="by-type-title" eyebrow="Browse by type" title="What do you feel like doing?" />
      <nav aria-label="Browse by category">
        <ul className="hm-chips">
          {shown.map((c) => (
            <li key={c.id}>
              <Link className="hm-chip" to={`/events?category=${encodeURIComponent(c.id)}`}>
                {c.name}
                {c.upcoming > 0 ? <small>{formatCount(c.upcoming)}</small> : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </HomeBand>
  );
}

const upcomingCount = (s) => (s.moreEvents ? `${s.events}+` : `${s.events}`);

/** The few cities in the hero, under the search: the busiest ones, then Online. */
export function HeroCities({ cities }) {
  const shown = (cities || []).filter((s) => s.events > 0).slice(0, 4);
  if (!shown.length) return null;
  return (
    <nav className="hm-herocities" aria-label="Events by city">
      <ul>
        {shown.map((s) => (
          <li key={s.city.slug}>
            <Link className="hm-chip hm-chip--sm" to={cityEventsPath(s.city)}>
              {s.city.name}
            </Link>
          </li>
        ))}
        <li>
          <Link className="hm-chip hm-chip--sm" to="/events?type=online">
            Online
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/** "Find events in your city": a tile per city with something coming up, up to six. */
export function CityTiles({ cities }) {
  const shown = (cities || []).filter((s) => s.events > 0).slice(0, 6);
  if (!shown.length) return null;
  return (
    <HomeBand id="cities" tone="subtle" label="cities-title">
      <HomeHead id="cities-title" eyebrow="Events by city" title="Find events in your city" sub="Every city with an upcoming event has its own page" more={CITIES_PATH} moreLabel="All cities" />
      <ul className="hm-cities">
        {shown.map((s) => (
          <li key={s.city.slug}>
            <Link className="hm-city" to={cityEventsPath(s.city)}>
              <span className="hm-city-text">
                <span className="hm-city-name">{s.city.name}</span>
                <span className="hm-city-detail">
                  {s.city.state} · {upcomingCount(s)} upcoming
                </span>
              </span>
              <Icon name="arrowRight" size={16} />
            </Link>
          </li>
        ))}
      </ul>
    </HomeBand>
  );
}

const STEPS = [
  ["Find an event", "Search by city, topic or type — or follow clubs you like."],
  ["Register in one tap", "Sign in once and your details fill in for you. Paid tickets go through UPI or card."],
  ["Show your QR", "Your ticket's QR gets you in at the door. Certificates arrive after, when the club gives them."],
];

export function HowItWorks() {
  return (
    <HomeBand id="how" label="how-title">
      <HomeHead id="how-title" eyebrow="How it works" title="From finding to showing up" />
      <ol className="hm-steps">
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <span className="hm-step-n" aria-hidden="true">
              {i + 1}
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </HomeBand>
  );
}

/** The ink band for organisers: start a club, or see the prices. */
export function ForOrganisers() {
  return (
    <section className="hm-org" aria-labelledby="hm-org-title">
      <div className="hm-org-inner">
        <div>
          <p className="hm-eyebrow">For clubs</p>
          <h2 id="hm-org-title">Run your club&rsquo;s events here</h2>
          <p>Sign-ups, tickets, check-in, certificates and a report when it&rsquo;s over. Pro free for 14 days.</p>
        </div>
        <div className="hm-org-actions">
          <a className="hm-btn" href={signupUrl(CLUBS_URL, "pro", "monthly")}>
            Start a club
          </a>
          <Link className="hm-btn" to="/pricing">
            See pricing
          </Link>
        </div>
      </div>
    </section>
  );
}

export const HOME_FAQ = [
  ["Is MyOtherApp free for students?", "Yes. Browsing and registering is free. Some events sell paid tickets — you see the price before you register."],
  ["How do I find hackathons near me?", "Pick Hackathons under “What do you feel like doing?”, or open your city’s page. Change the place in the search bar to see what’s close to you."],
  ["Do I need the app?", "No. You can find events, register and open your ticket here on the web. The app keeps your tickets together and tells you when the clubs you follow announce something."],
  ["How do clubs list an event?", "A club signs up on the clubs dashboard, creates the event and publishes it. It shows up here and in the app straight away."],
];

/** "Good to know": the questions, each opening in place, the first one open. */
export function HomeFaq() {
  return (
    <HomeBand id="faq" label="faq-title">
      <HomeHead id="faq-title" eyebrow="Questions" title="Good to know" />
      <div className="hm-faq">
        {HOME_FAQ.map(([q, a], i) => (
          <details key={q} open={i === 0}>
            <summary>
              {q}
              <Icon name="chevronDown" size={18} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </HomeBand>
  );
}
