import apiClient from "./client";
import { firstOfMonth, lastOfMonth } from "@/utils/days";
import {
  calendarQuery,
  clubsQuery,
  eventsQuery,
  parseCalendar,
  parseClubEventsPage,
  parseClubPage,
  parseClubsPage,
  parseComment,
  parseEventPage,
  parseEventsPage,
  parseHome,
  parseSitemap,
  parseThread,
  parseThreadsPage,
  parseTopics,
  parseWhere,
  nextPage,
  threadsQuery,
  PAGE_SIZE,
} from "./parse";

/**
 * The public discovery API, from the browser: events and clubs near you, a
 * club's page, the clubs' posts. Everything here is readable without an
 * account, so no request carries the token a registration may have left
 * behind. One post is read as the signed-in person, when there is one, so
 * it can say whether they liked it and how they voted; and its comments,
 * so they come as that person may see them (without anyone they blocked).
 *
 * The shapes (filters, queries, parsers) are in ./parse.js and re-exported
 * here; the server reads the same API through src/server/discover.js.
 */
export * from "./parse";

const list = (v, fn) => (Array.isArray(v) ? v.map(fn).filter(Boolean) : []);
const coords = (where) =>
  where && Number.isFinite(where.lat) && Number.isFinite(where.lng) ? { lat: where.lat, lng: where.lng } : {};

/* ---------- the calls ---------- */

const get = (url, params) => apiClient.get(url, { params, skipAuth: true }).then((r) => r.data);

/** A public read that says whether the signed-in person liked or voted: their token goes along, never a guest's. */
const getAsReader = (url) => apiClient.get(url, { userOnly: true }).then((r) => r.data);

/** An error the pages can tell apart: `notFound` when the API said 404. */
const tag = (error) => {
  const e = error instanceof Error ? error : new Error("Request failed");
  e.notFound = error?.response?.status === 404;
  throw e;
};

/*
 * One event is asked for by slug or by id, often twice in a row: an old
 * /{id} link looks it up to redirect, then the page it lands on shows it;
 * "Register" needs its id a moment later. The answer is kept for a minute
 * under every name it goes by, and a request already on its way is shared.
 */
const EVENT_TTL = 60 * 1000;
const events = new Map();

/** Forgets every event looked up so far (for tests, and a retry after an error). */
export function forgetEvents() {
  events.clear();
}

function lookUpEvent(ref, { fresh = false } = {}) {
  const key = String(ref);
  const hit = events.get(key);
  if (!fresh && hit && Date.now() - hit.at < EVENT_TTL) return hit.promise;
  const promise = get(`/api/v1/discover/events/${encodeURIComponent(key)}`).then((d) => {
    const parsed = parseEventPage(d);
    if (!parsed) {
      const e = new Error("No such event");
      e.notFound = true;
      throw e;
    }
    return parsed;
  }, tag);
  const entry = { at: Date.now(), promise };
  events.set(key, entry);
  promise.then(
    (p) => {
      for (const k of [p.event.slug, p.event.id]) if (k !== null && k !== undefined) events.set(String(k), entry);
    },
    () => {
      if (events.get(key) === entry) events.delete(key);
    }
  );
  return promise;
}

export const discoverApi = {
  locate: () => get("/api/v1/discover/locate").then(parseWhere, tag),

  home: (where = null) => get("/api/v1/discover/home", coords(where)).then(parseHome, tag),

  events: (filters, where, paging) => get("/api/v1/discover/events", eventsQuery(filters, where, paging)).then(parseEventsPage, tag),

  /**
   * Every event on in a month, for the calendar: pages of `pageSize` until
   * all are in or `maxPages` were asked for. Rejects only when the first
   * page does; a later page that fails is left out (and, with cursors, the
   * pages after it). An API with cursors is followed page by page; one
   * without is asked for the rest at once, by offset.
   */
  monthEvents: async (filters, where, month, { pageSize = 48, maxPages = 4 } = {}) => {
    const f = { ...filters, when: "", from: firstOfMonth(month), to: lastOfMonth(month), sort: "" };
    const first = await discoverApi.events(f, where, { offset: 0, limit: pageSize });
    let rest = [];
    if (first.cursored) {
      let at = first;
      while (at?.cursor && rest.length < maxPages - 1) {
        at = await discoverApi.events(f, where, { after: at.cursor, limit: pageSize }).catch(() => null);
        if (at) rest.push(at);
      }
    } else {
      const pages = Math.min(maxPages, Math.ceil(first.total / pageSize));
      const offsets = Array.from({ length: Math.max(0, pages - 1) }, (_, i) => (i + 1) * pageSize).filter((o) => nextPage(first, o));
      rest = await Promise.all(offsets.map((offset) => discoverApi.events(f, where, { offset, limit: pageSize }).catch(() => null)));
    }
    const seen = new Set();
    const items = [first, ...rest]
      .flatMap((p) => p?.items || [])
      .filter((e) => (seen.has(e.id) ? false : seen.add(e.id)));
    return { ...first, items };
  },

  /** How many events each day of `month` has, with the list's filters. */
  /**
   * Batch 5 (waits on deploy): the reader's own lines on an event page ("14 from your college", following the club).
   * An older API answers 404/405: read as nothing, so the page simply has no such line.
   */
  viewer: (ref) =>
    getAsReader(`/api/v1/discover/events/${encodeURIComponent(ref)}/viewer`).then(
      (d) => {
        const o = d && typeof d === "object" ? d : {};
        const c = o.from_your_college && typeof o.from_your_college === "object" ? o.from_your_college : null;
        const count = c && Number.isFinite(Number(c.count)) ? Math.max(0, Math.floor(Number(c.count))) : 0;
        return {
          signed_in: o.signed_in === true,
          from_your_college: count > 0 ? { count, org_name: typeof c.org_name === "string" ? c.org_name : null } : null,
          following_club: typeof o.following_club === "boolean" ? o.following_club : null,
        };
      },
      () => ({ signed_in: false, from_your_college: null, following_club: null })
    ),
  /**
   * Batch 5 (waits on deploy): "Email me new events like this" (`kind: "search"`, the current filters) and "Tell me about
   * the next one" / "Tell me the new date" (`kind: "club_next"`). Answers {status: "active" | "confirm_sent"}.
   */
  eventAlert: (body) => apiClient.post("/api/v1/event-alerts", body, { userOnly: true }).then((r) => r.data || {}),
  calendar: (filters, where, month) => get("/api/v1/discover/calendar", calendarQuery(filters, where, month)).then(parseCalendar, tag),

  clubs: (filters, where, paging) => get("/api/v1/discover/clubs", clubsQuery(filters, where, paging)).then(parseClubsPage, tag),

  club: (slug) =>
    get(`/api/v1/discover/clubs/${encodeURIComponent(slug)}`).then((d) => {
      const parsed = parseClubPage(d);
      if (!parsed) {
        const e = new Error("No such club");
        e.notFound = true;
        throw e;
      }
      return parsed;
    }, tag),

  /** A club's past or upcoming events beyond the few its page carries; rejects with `notFound` where the API has no such list. */
  clubEvents: (slug, { when = "past", offset = 0, limit = PAGE_SIZE } = {}) =>
    get(`/api/v1/discover/clubs/${encodeURIComponent(slug)}/events`, { when: when === "upcoming" ? "upcoming" : "past", offset, limit: Math.min(48, limit) }).then(
      parseClubEventsPage,
      tag
    ),

  threads: (paging = {}) => get("/api/v1/discover/threads", threadsQuery(paging)).then(parseThreadsPage, tag),

  thread: (id) =>
    getAsReader(`/api/v1/threads/${encodeURIComponent(id)}`).then((d) => {
      const t = parseThread(d);
      if (!t) {
        const e = new Error("No such post");
        e.notFound = true;
        throw e;
      }
      return t;
    }, tag),

  comments: (id) => get(`/api/v1/threads/${encodeURIComponent(id)}/comments`).then((d) => list(d, parseComment), tag),

  /** The same comments, read as the signed-in person: fresher than the page's HTML, and without anyone they blocked. */
  readerComments: (id) => getAsReader(`/api/v1/threads/${encodeURIComponent(id)}/comments`).then((d) => list(d, parseComment), tag),

  /** One public event's page by slug or numeric id; rejects with `notFound` when it isn't public. */
  event: (ref, options) => lookUpEvent(ref, options),

  /** Every public event and club, for the sitemap. */
  sitemap: () => get("/api/v1/discover/sitemap").then(parseSitemap, tag),
  /** Every topic with a page, for the header's Events menu; [] when the API has none. */
  topics: () => get("/api/v1/interests/topics").then(parseTopics, tag),
};
