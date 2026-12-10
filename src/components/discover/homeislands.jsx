"use client";

/**
 * The home page's client islands. The page itself is the same for everyone
 * and statically regenerated (homepage.jsx); these are the parts about the
 * one reading it: where they are (the pill in the search), the events near
 * them, the clubs near them and further off, and the search box. Near is
 * within NEAR_KM (50 km), as the API reckons it.
 *
 * <NearYou> asks /api/near once the page is in the browser: with the point
 * the visitor shared ("Use my location", kept in this browser), else with
 * nothing, and the server places them by Vercel's guess from their
 * connection. Sharing or forgetting a location asks again.
 */
import { createContext, useContext, useEffect, useId, useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { cityEventsPath } from "@/seo/cities";
import { nearParam, parseClub, parseEvent, parseWhere } from "@/api/parse";
import { NEAR_KM, splitClubs } from "@/utils/home";
import { locateBrowser, useWhere } from "@/utils/where";
import { Section } from "./bits";
import { ClubCard } from "./clubcard";
import { EventRail } from "./eventcard";
import { LocationPill } from "./locationpill";
import Icon from "./icons";

const RAIL = 8;
const NearContext = createContext(null);

const list = (v, fn) => (Array.isArray(v) ? v.map(fn).filter(Boolean) : []);

/** The address /api/near is asked at: with the shared point, or bare for a guess. */
export const nearUrl = (point) => (point ? `/api/near?lat=${encodeURIComponent(point.lat)}&lng=${encodeURIComponent(point.lng)}` : "/api/near");

/** {status: "loading" | "ready" | "error", where, near, clubs, more} for the visitor, and their stored point. */
export function NearYou({ children }) {
  const [stored, setStored] = useWhere();
  const [state, setState] = useState({ status: "loading", where: null, near: [], clubs: [], more: [] });
  const lat = stored?.lat ?? null;
  const lng = stored?.lng ?? null;
  const known = stored !== undefined;

  useEffect(() => {
    // While the page hydrates, the stored point isn't read yet: wait for it rather than ask twice.
    if (!known) return undefined;
    let alive = true;
    setState((s) => ({ ...s, status: "loading" }));
    fetch(nearUrl(lat !== null ? { lat, lng } : null), { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`near: ${r.status}`))))
      .then(
        (d) =>
          alive &&
          setState({ status: "ready", where: parseWhere(d?.where), near: list(d?.near, parseEvent), clubs: list(d?.clubs, parseClub), more: list(d?.clubs_more, parseClub) }),
        () => alive && setState({ status: "error", where: null, near: [], clubs: [], more: [] })
      );
    return () => {
      alive = false;
    };
  }, [known, lat, lng]);

  return <NearContext.Provider value={{ ...state, stored, setStored }}>{children}</NearContext.Provider>;
}

const useNear = () => useContext(NearContext);

const placed = (where) => Boolean(where && where.lat !== null && where.lng !== null && where.source !== "none");

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** On now, or starting within the next seven days. */
const thisWeek = (e, now) => {
  if (e.status === "live") return true;
  const t = Date.parse(e.starts_at || "");
  return Number.isFinite(t) && t >= now - 12 * 60 * 60 * 1000 && t <= now + WEEK_MS;
};

/** A row on a desk: what is near this week, topped up to three with the next ones near, in the API's order. */
const ROW = 3;
export function nearThisWeek(events, now) {
  const week = events.filter((e) => thisWeek(e, now));
  if (!week.length) return [];
  const keep = new Set(week);
  for (const e of events) {
    if (keep.size >= ROW) break;
    if (e.status !== "ended") keep.add(e);
  }
  return events.filter((e) => keep.has(e));
}

/**
 * "This week" (Figma W1.1): once the visitor is placed and something near them starts in the next
 * seven days, "This week near you · Happening near Thiruvananthapuram" (a short week is topped up to a
 * row with the next ones near, as the frame's Sat 9 Jan card); until then (and when nothing near is on
 * this week), the server's week across India. One section either way, so nothing jumps.
 */
export function ThisWeek({ events }) {
  const near = useNear();
  const local = near.status === "ready" && placed(near.where) ? nearThisWeek(near.near, Date.now()) : [];
  if (local.length) {
    const city = near.where.city;
    return (
      <Section id="this-week" className="hm-band hm-band--subtle" eyebrow="This week near you" title={`Happening near ${city || "you"}`} sub="Free and paid events in the next 7 days" seeAll={`/events?sort=distance&near=${encodeURIComponent(nearParam(near.where))}`} seeAllLabel="See all events">
        <EventRail events={local} limit={RAIL} />
      </Section>
    );
  }
  if (!events.length) return null;
  return (
    <Section id="this-week" className="hm-band hm-band--subtle" eyebrow="This week" title="Happening this week" sub="Free and paid events in the next 7 days" seeAll="/events?when=this_week" seeAllLabel="See all events">
      <EventRail events={events} />
    </Section>
  );
}

const sameCity = (a, b) => Boolean(a && b) && a.trim().toLowerCase() === b.trim().toLowerCase();

/** The hero's chips (Figma W1.1): up to four cities with five or more events coming up, then the quieter ones. */
export function heroCities(cities, own = null) {
  const pool = (cities || []).filter((s) => s.events > 0 && !sameCity(s.city.name, own));
  return [...pool.filter((s) => s.events >= 5), ...pool.filter((s) => s.events < 5)].slice(0, 4);
}

/**
 * Under the hero's search: "Near me" (on, with a tick, once the visitor is placed; it opens what is
 * nearest. Off, it asks the browser where they are), a few cities other than their own, and Online.
 */
export function HeroChips({ cities }) {
  const near = useNear();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const on = near.status === "ready" && placed(near.where);
  const shown = heroCities(cities, on ? near.where.city : null);

  const nearMe = async () => {
    if (on) {
      navigate(`/events?sort=distance&near=${encodeURIComponent(nearParam(near.where))}`);
      return;
    }
    setBusy(true);
    try {
      near.setStored(await locateBrowser());
    } catch {
      // Refused or failed: stay as we are; "Change" in the search explains.
    } finally {
      setBusy(false);
    }
  };

  return (
    <nav className="hm-herocities" aria-label="Events by city">
      <ul>
        <li>
          <button type="button" className={`hm-chip hm-chip--sm${on ? " is-on" : ""}`} aria-pressed={on} onClick={nearMe} disabled={busy}>
            {on ? <Icon name="check" size={16} /> : null}
            {busy ? "Finding you…" : "Near me"}
          </button>
        </li>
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

/**
 * The clubs: the most followed (the server's, for everyone) until the
 * visitor is placed. Then "Clubs near …" holds only those within NEAR_KM,
 * and the nearest further away follow under "Further afield", with their
 * distances. With none near, the most followed stay, and nothing further
 * off is offered as near.
 */
export function NearClubs({ clubs }) {
  const near = useNear();
  const { near: local, further } = near.status === "ready" && placed(near.where) ? splitClubs(near.clubs, near.more) : { near: [], further: [] };
  const where = near.where?.city || "you";
  const shown = local.length ? local : clubs;
  return (
    <>
      {shown.length ? (
        <Section id="clubs" className="hm-band" eyebrow="Clubs" title={local.length ? `Clubs near ${where}` : "Popular clubs"} sub="Follow a club to hear about its next event first — by email or in the app" seeAll="/clubs" seeAllLabel="Browse clubs">
          <ClubRail clubs={shown} />
        </Section>
      ) : null}
      {local.length && further.length ? (
        <Section id="clubs-further" className="hm-band" title="Further afield" sub={`Clubs more than ${NEAR_KM} km from ${where}, nearest first`}>
          <ClubRail clubs={further} />
        </Section>
      ) : null}
    </>
  );
}

function ClubRail({ clubs }) {
  return (
    <div className="dc-rail dc-rail--cards dc-rail--clip dc-rail--wrap">
      {clubs.slice(0, RAIL).map((c) => (
        <ClubCard key={c.slug || c.id} club={c} />
      ))}
    </div>
  );
}

/** The hero's search: what (words) and where (the visitor's place, changeable). */
export function HeroSearch() {
  const near = useNear();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const searchId = useId();

  const search = (e) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/events?q=${encodeURIComponent(term)}` : "/events");
  };

  return (
    <form className="dc-hero2-search" role="search" onSubmit={search}>
      <div className="dc-hero2-field dc-hero2-what">
        <Icon name="search" size={20} />
        <label className="dc-sr" htmlFor={searchId}>
          Search events
        </label>
        <input id={searchId} type="search" placeholder="Search events or topics" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" autoComplete="off" />
      </div>
      <div className="dc-hero2-field dc-hero2-where">
        <LocationPill className="dc-where--bare" plain where={near.where} stored={near.stored} onChange={near.setStored} />
      </div>
      <button type="submit" className="dc-btn dc-hero2-go">
        <Icon name="search" size={18} />
        <span>Search</span>
      </button>
    </form>
  );
}
