import Link from "next/link";
import { cityBySlug, cityEventsPath } from "@/seo/cities";
import Icon from "./icons";

/*
 * The site's system pages (Figma W0.4): a big grey code, a Bebas title, a
 * line, then what to do next. Inside the site's frame (SitePage), with a
 * [data-dark] root so they follow the theme.
 */
export function SystemPage({ code, title, text, role, children }) {
  return (
    <div className="dc-wrap sy" data-dark="">
      <div className="sy-body" role={role}>
        <p className="sy-code" aria-hidden="true">
          {code}
        </p>
        <h1 className="sy-title">{title}</h1>
        <p className="sy-text">{text}</p>
        {children}
      </div>
    </div>
  );
}

const KOCHI = cityBySlug("kochi");

/** W0.4a: no page here. A search that works without script (GET /events?q=), a few ways in, then Find events and Go home. */
export function NotFoundBody() {
  return (
    <SystemPage code="404" title="This page isn't here" text="The link may be old, or the event was renamed. Try searching — or start from one of these.">
      <form className="sy-search" role="search" action="/events" method="get">
        <Icon name="search" size={18} />
        <label className="dc-sr" htmlFor="sy-q">
          Search events
        </label>
        <input id="sy-q" name="q" type="search" placeholder="Search events" autoComplete="off" />
      </form>
      <ul className="sy-chips" aria-label="Places to start">
        {KOCHI ? (
          <li>
            <Link href={cityEventsPath(KOCHI)}>Events in {KOCHI.name}</Link>
          </li>
        ) : null}
        <li>
          <Link href="/clubs">Clubs</Link>
        </li>
        <li>
          <Link href="/help">Help</Link>
        </li>
      </ul>
      <div className="sy-actions">
        <Link href="/events" className="sy-btn sy-btn--go">
          Find events
        </Link>
        <Link href="/" className="sy-btn">
          Go home
        </Link>
      </div>
    </SystemPage>
  );
}
