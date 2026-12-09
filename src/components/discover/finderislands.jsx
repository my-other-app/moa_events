"use client";

/**
 * The find pages' client islands (/events, /clubs, and "Load more" on
 * /threads). The pages are rendered on the server for their address — the
 * heading, the chips, the count and the first page of results are in the
 * HTML — and every filter lives in that address. These islands change it:
 * the search box, the place, the filter bar and its sheet, the dates, the
 * view and the order, and they add later pages to the list.
 *
 * <Finder> holds what they share: the page's filters, a way to move to new
 * ones (a navigation, so the server renders the new list), whether one is
 * under way (the list dims meanwhile), and which sheet is open.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Link, useNavigate } from "@/lib/router";
import {
  ANYWHERE,
  CLUB_SORT_OPTIONS,
  PAGE_SIZE,
  PRICE_OPTIONS,
  RADIUS_OPTIONS,
  TYPE_OPTIONS,
  WHEN_OPTIONS,
  discoverApi,
  filtersToSearch,
  nearParam,
  nearPoint,
  nextPage,
} from "@/api/discover";
import { activeClubFilters, activeEventFilters } from "@/seo/listings";
import { monthCount } from "@/utils/eventcalendar";
import { istDay, monthOf, monthWord } from "@/utils/days";
import { formatCount, formatTotal } from "@/utils/format";
import { saveWhere, clearWhere, useWhere } from "@/utils/where";
import { ClubCard } from "./clubcard";
import { EventCard } from "./eventcard";
import { ThreadCard } from "./threadcard";
import { CalendarView } from "./calendarview";
import { DatePicker, DatePopover, DateSheet } from "./datepicker";
import { FilterSelect, FilterSheet, FinderSearch, LoadMore, SortSelect, ViewToggle } from "./finder";
import { LocationPill } from "./locationpill";
import { useAuth } from "@/auth/context";
import Icon from "./icons";

const RADIUS_SELECT = [["", "Any distance"], ...RADIUS_OPTIONS.map((r) => [String(r), `Within ${r} km`])];

/**
 * The Topic select, when the page knows topics (`topics`: [[slug, name]]):
 * picking one starts over on its interests.
 */
function TopicSelect({ topics, value, update }) {
  if (!topics?.length) return null;
  return <FilterSelect label="Topic" value={value || ""} options={[["", "Any topic"], ...topics]} onChange={(v) => update({ topic: v, interest: "" })} />;
}

const FinderContext = createContext(null);
const useFinder = () => useContext(FinderContext);

const hrefOf = (path, params) => {
  const search = filtersToSearch(params).toString();
  return search ? `${path}?${search}` : path;
};

/**
 * The page's filters and how to change them.
 *   path      "/events" | "/clubs"
 *   filters   the filters the server rendered, tidied (src/seo/listings.js)
 *   keep      what stays across filter changes but isn't a filter (the calendar's view and month)
 */
export function Finder({ path, filters, keep = null, children }) {
  const navigate = useNavigate();
  const [pending, start] = useTransition();
  const [sheet, setSheet] = useState(false);
  const [picker, setPicker] = useState(null); // "popover" on a wide screen, "sheet" on a phone
  const [monthTotal, setMonthTotal] = useState(null); // the calendar's count, once its month is in
  const kept = useMemo(() => keep || {}, [keep]);

  const go = useCallback((href, { replace = false } = {}) => start(() => navigate(href, { replace })), [navigate]);
  const hrefFor = useCallback((patch) => hrefOf(path, { ...filters, ...patch, ...kept }), [path, filters, kept]);
  const update = useCallback((patch, options) => go(hrefFor(patch), options), [go, hrefFor]);
  const value = { path, filters, keep: kept, go, hrefFor, update, pending, sheet, setSheet, picker, setPicker, monthTotal, setMonthTotal };
  return <FinderContext.Provider value={value}>{children}</FinderContext.Provider>;
}

/** The results, dimmed while new ones are on their way. */
export function Results({ children }) {
  const { pending } = useFinder();
  return (
    <div className={pending ? "dc-results is-pending" : "dc-results"} aria-busy={pending || undefined}>
      {children}
    </div>
  );
}

/** A link to the list with other filters (a category chip): a real link for crawlers, a quiet navigation for people. */
export function FilterLink({ href, className, current = false, children }) {
  const { go } = useFinder();
  return (
    <Link
      to={href}
      className={className}
      aria-current={current ? "true" : undefined}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(href);
      }}
    >
      {children}
    </Link>
  );
}

/** The search box: new words, the same filters. */
export function FinderSearchBox({ label, placeholder }) {
  const { filters, update } = useFinder();
  return <FinderSearch key={filters.q} initial={filters.q} label={label} placeholder={placeholder} onSearch={(q) => update({ q })} />;
}

/**
 * Where the list is about: the address's ?near=, or everywhere. Sharing a
 * location keeps it in this browser and puts it in the address; a location
 * kept from before is put in the address on arrival (the server then
 * renders the list near it), with the order by distance the address asked
 * for (`sortAsked`). `where` is the API's word for the place.
 */
/** `pill={false}`: only the arrival step (a kept place into the address), for a page whose pill is in its sheet. */
export function FinderPlace({ where, sortAsked = "", pill = true }) {
  const { filters, update } = useFinder();
  const [stored] = useWhere();
  const here = nearPoint(filters.near);
  const anywhere = { near: "", radius_km: null, sort: filters.sort === "distance" || filters.sort === "nearby" ? "" : filters.sort };

  useEffect(() => {
    if (!stored || filters.near) return;
    // An order by distance in the link ("Events near you") was dropped for want of a place: it comes back with one.
    update({ near: nearParam(stored), ...(sortAsked === "distance" || sortAsked === "nearby" ? { sort: sortAsked } : {}) }, { replace: true });
    // Once the stored point is read (after hydration), and again if it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stored?.lat, stored?.lng]);

  const change = (point) => {
    if (point) {
      saveWhere(point);
      update({ near: nearParam(point) });
    } else {
      clearWhere();
      update(anywhere);
    }
  };

  if (!pill) return null;
  return <LocationPill where={here ? where : null} stored={stored} onChange={change} onAnywhere={here ? () => update(anywhere) : null} />;
}

/** "Filters (2)" / "Sort · 1 on": opens the sheet on a phone. The words come from the server. */
export function SheetButton({ children }) {
  const { setSheet } = useFinder();
  return (
    <button type="button" className="dc-btn dc-btn--ghost dc-btn--sm dc-filters-toggle" aria-haspopup="dialog" onClick={() => setSheet(true)}>
      {children}
    </button>
  );
}

/**
 * The events' filter bar (when, type, price, distance; "Clear filters"),
 * the same controls in a sheet on a phone, and the date picker. `count` is
 * the list's size, for the sheet's button (`capped`: 1,000+); `dates` the
 * picked days in words; `calendar` hides "when" (the month picks it);
 * `topics` the Topic select's options ([[slug, name]]; none: no select)
 * and `topic` the picked one's slug.
 */
/**
 * `bar={false}` (Figma W2.1, owner Q14): no filter bar on the page; the controls are in the "More filters" sheet, with
 * `sheetExtra` (the place, the calendar) above them.
 */
export function EventFilters({ count = null, capped = false, dates = "", calendar = false, topics = [], topic = "", bar = true, sheetExtra = null }) {
  const { filters, update, sheet, setSheet, picker, setPicker } = useFinder();
  const knowsWhere = Boolean(filters.near);
  const where = nearPoint(filters.near) || ANYWHERE;
  const active = activeEventFilters(filters, calendar);
  const clearAll = () => update({ when: "", from: "", to: "", type: "", price: "", category: "", topic: "", interest: "", radius_km: null });
  const applyDates = (from, to) => {
    setPicker(null);
    update({ when: "", from, to });
  };

  const picking = <DatePicker key={`${filters.from}|${filters.to}`} filters={filters} where={where} from={filters.from} to={filters.to} onApply={applyDates} />;

  const whenControl = (inSheet) => {
    const options = [...WHEN_OPTIONS, ...(dates ? [["dates", dates]] : []), ["pick", "Pick dates…"]];
    return (
      <div className="dc-when">
        <FilterSelect
          label="When"
          value={dates ? "dates" : filters.when}
          options={options}
          onChange={(v) => {
            if (v === "pick") {
              if (inSheet) setSheet(false);
              setPicker(inSheet ? "sheet" : "popover");
            } else if (v !== "dates") {
              update({ when: v, from: "", to: "" });
            }
          }}
        />
        {inSheet ? null : (
          <DatePopover open={picker === "popover"} onClose={() => setPicker(null)}>
            {picking}
          </DatePopover>
        )}
      </div>
    );
  };

  const controls = (inSheet) => (
    <>
      {calendar ? null : whenControl(inSheet)}
      <TopicSelect topics={topics} value={topic} update={update} />
      <FilterSelect label="Type" value={filters.type} options={TYPE_OPTIONS} onChange={(v) => update({ type: v })} />
      <FilterSelect label="Price" value={filters.price} options={PRICE_OPTIONS} onChange={(v) => update({ price: v })} />
      {knowsWhere ? (
        <FilterSelect
          label="Distance"
          value={filters.radius_km ? String(filters.radius_km) : ""}
          options={RADIUS_SELECT}
          onChange={(v) => update({ radius_km: v ? Number(v) : null })}
        />
      ) : null}
    </>
  );

  return (
    <>
      {bar ? (
        <div className="dc-filterbar" role="group" aria-label="Filters">
          {controls(false)}
          {active ? (
            <button type="button" className="dc-filterbar-clear" onClick={clearAll}>
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}
      <FilterSheet
        open={sheet}
        onClose={() => setSheet(false)}
        onClear={active ? clearAll : null}
        doneLabel={count === null ? "Show results" : `Show ${formatTotal(count, capped)} ${count === 1 && !capped ? "event" : "events"}`}
      >
        {sheetExtra}
        {controls(true)}
      </FilterSheet>
      <DateSheet open={picker === "sheet"} onClose={() => setPicker(null)}>
        {picking}
      </DateSheet>
    </>
  );
}

/** The clubs' filter bar (order, topic and distance) and its sheet; `topics` and `topic` as for EventFilters. */
export function ClubFilters({ count = null, capped = false, topics = [], topic = "" }) {
  const { filters, update, sheet, setSheet } = useFinder();
  const knowsWhere = Boolean(filters.near);
  const active = activeClubFilters(filters);
  const clearAll = () => update({ topic: "", interest: "", radius_km: null });
  const sorts = knowsWhere ? CLUB_SORT_OPTIONS : CLUB_SORT_OPTIONS.map(([v, l]) => (v === "nearby" ? [v, "Nearby · set your location first", true] : [v, l]));
  const controls = (
    <>
      <FilterSelect label="Sort by" value={filters.sort || "popular"} defaultValue="popular" options={sorts} onChange={(v) => update({ sort: v === "popular" ? "" : v })} />
      <TopicSelect topics={topics} value={topic} update={update} />
      {knowsWhere ? (
        <FilterSelect
          label="Distance"
          value={filters.radius_km ? String(filters.radius_km) : ""}
          options={RADIUS_SELECT}
          onChange={(v) => update({ radius_km: v ? Number(v) : null })}
        />
      ) : null}
    </>
  );
  return (
    <>
      <div className="dc-filterbar" role="group" aria-label="Filters">
        {controls}
        {active ? (
          <button type="button" className="dc-filterbar-clear" onClick={clearAll}>
            Clear filters
          </button>
        ) : null}
      </div>
      <FilterSheet
        open={sheet}
        onClose={() => setSheet(false)}
        onClear={active ? clearAll : null}
        doneLabel={count === null ? "Show results" : `Show ${formatTotal(count, capped)} ${count === 1 && !capped ? "club" : "clubs"}`}
      >
        {controls}
      </FilterSheet>
    </>
  );
}

/** The picked days as a chip that takes them off. */
export function DateChip({ dates }) {
  const { update } = useFinder();
  return (
    <button type="button" className="dc-chipbtn is-on dc-datechip" onClick={() => update({ from: "", to: "" })} aria-label={`Remove dates: ${dates}`}>
      <Icon name="calendar" size={14} />
      {dates}
      <Icon name="close" size={14} />
    </button>
  );
}

/** The calendar's count in the result line: "12 events in October", once the month is in. */
export function MonthCount({ month, radiusKm = null }) {
  const { monthTotal } = useFinder();
  if (monthTotal === null) return "Finding this month's events…";
  return (
    <>
      <strong>{formatCount(monthTotal)}</strong> {monthTotal === 1 ? "event" : "events"} in {monthWord(month)}
      {radiusKm ? ` within ${radiusKm} km` : ""}
    </>
  );
}

/**
 * List or calendar, and the order. `sortOptions` are [value, label,
 * disabled?] (from eventSortOptions); `hint` explains a switched-off one.
 */
export function EventTools({ calendar, sortOptions, hint = "", toggle = true }) {
  const { filters, path, go, update } = useFinder();
  const setView = (next) => {
    if (next === (calendar ? "calendar" : "list")) return;
    go(hrefOf(path, { ...filters, ...(next === "calendar" ? { view: "calendar" } : {}) }));
  };
  return (
    <div className="dc-resulttools">
      {toggle ? <ViewToggle view={calendar ? "calendar" : "list"} onChange={setView} /> : null}
      {calendar ? null : <SortSelect value={filters.sort || "date"} options={sortOptions} onChange={(v) => update({ sort: v === "date" ? "" : v })} hint={hint} icon={toggle} />}
    </div>
  );
}

/** List or calendar, in the "More filters" sheet (Figma W2.1 draws no toggle on the page, owner Q14). */
export function EventViewToggle({ calendar }) {
  const { filters, path, go } = useFinder();
  return (
    <ViewToggle
      view={calendar ? "calendar" : "list"}
      onChange={(next) => {
        if (next === (calendar ? "calendar" : "list")) return;
        go(hrefOf(path, { ...filters, ...(next === "calendar" ? { view: "calendar" } : {}) }));
      }}
    />
  );
}

/* ---------- more results ---------- */

const keyOf = (item) => item?.id ?? item?.slug;

/**
 * The list's later pages, a page at a time, added to the end of the grid
 * the server rendered (its cards are `children`, their ids `ids`).
 *   kind      "events" | "clubs" | "threads"
 *   total     how many the server said there are
 *   capped    the API stopped counting at `total` (1,000+): pages go on
 *             until one comes back short
 * The browser reads the API itself for these (as "Show more" on a club's
 * page does). A list about nowhere shows no distances, like the server's.
 * `headingLevel`: the cards' headings, as the server's cards have them.
 *
 * Paging: `first` is the server's page ({cursored, cursor}); a later page is
 * asked for after the last one's cursor when the API gives cursors, else by
 * offset, never past MAX_OFFSET (the API refuses that): there the list
 * stops, and says how to see the rest.
 */
/** `moreLabel` ("Load {n} more") / `bare`: Figma W2.1's button with no count beside it (the line over the grid has it). */
export function MoreResults({ kind, ids, total, capped = false, first = null, noun, className = "dc-grid dc-grid--4", headingLevel = 2, moreLabel = null, bare = false, between = null, children }) {
  const finder = useFinder();
  const filters = finder?.filters || {};
  const point = nearPoint(filters.near);
  // The posts' list has no offset limit; events and clubs stop at MAX_OFFSET without cursors.
  const max = kind === "threads" ? Infinity : undefined;
  const start = nextPage(first, ids.length, max);
  // A first page with a null cursor is the whole list.
  const [s, setS] = useState(() => ({ items: [], total: start ? total : ids.length, capped: start ? capped : false, busy: false, error: false, stopped: !start && !first?.cursored }));
  const next = useRef(start);
  const count = useRef(ids.length);
  const seen = useRef(new Set(ids.map(String)));

  const load = (from) => {
    const paging = { ...from, limit: PAGE_SIZE };
    if (kind === "threads") return discoverApi.threads(paging);
    if (kind === "clubs") return discoverApi.clubs(filters, point || ANYWHERE, paging);
    return discoverApi.events(filters, point || ANYWHERE, paging);
  };

  const loadMore = () => {
    if (!next.current) return;
    setS((x) => ({ ...x, busy: true, error: false }));
    load(next.current).then(
      (page) => {
        count.current += page.items.length;
        next.current = nextPage(page, count.current, max);
        const stopped = !next.current && !page.cursored;
        const fresh = page.items.filter((i) => !seen.current.has(String(keyOf(i))));
        fresh.forEach((i) => seen.current.add(String(keyOf(i))));
        const items = point ? fresh : fresh.map((i) => (i.distance_km === null || i.distance_km === undefined ? i : { ...i, distance_km: null }));
        setS((x) => {
          const all = [...x.items, ...items];
          const shown = ids.length + all.length;
          // An empty page is the end, whatever the total said; so is a null cursor; past a capped total, so is a short one.
          const end = !page.items.length || (page.cursored ? !page.cursor : (page.capped || x.capped) && page.items.length < PAGE_SIZE);
          if (end) return { items: all, busy: false, error: false, total: shown, capped: false, stopped: false };
          // More, but not by offset: as deep as an API without cursors goes.
          if (stopped && (page.capped || shown < page.total)) return { items: all, busy: false, error: false, total: shown, capped: false, stopped: true };
          return { items: all, busy: false, error: false, total: Math.max(page.total, page.capped ? 0 : shown), capped: page.capped, stopped: false };
        });
      },
      () => setS((x) => ({ ...x, busy: false, error: true }))
    );
  };

  const shown = ids.length + s.items.length;
  return (
    <>
      <div className={className}>
        {children}
        {s.items.map((item) =>
          kind === "threads" ? (
            <ThreadCard key={keyOf(item)} thread={item} headingLevel={headingLevel} />
          ) : kind === "clubs" ? (
            <ClubCard key={keyOf(item)} club={item} headingLevel={headingLevel} />
          ) : (
            <EventCard key={keyOf(item)} event={item} headingLevel={headingLevel} phoneList />
          )
        )}
      </div>
      {between}
      <LoadMore
        shown={shown}
        total={s.total}
        capped={s.capped}
        stopped={s.stopped}
        busy={s.busy}
        error={s.error}
        onMore={loadMore}
        noun={noun}
        bare={bare}
        label={moreLabel ? moreLabel.replace("{n}", String(s.total === null || s.capped ? PAGE_SIZE : Math.min(PAGE_SIZE, s.total - shown))) : undefined}
      />
    </>
  );
}

/* ---------- the calendar ---------- */

/**
 * The month as a calendar (?view=calendar&month=YYYY-MM): the month's
 * events are read in the browser, a few pages at most; picking a day goes
 * back to the list for that day.
 */
export function EventsCalendar({ month: monthParam = "" }) {
  const { filters, path, go, setMonthTotal } = useFinder();
  const today = istDay();
  const month = monthParam || monthOf(filters.from || today);
  const where = nearPoint(filters.near) || ANYWHERE;
  const [state, setState] = useState({ status: "loading", items: [], total: 0 });
  const [attempt, setAttempt] = useState(0);
  const key = `${JSON.stringify(filters)}|${month}|${attempt}`;

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, status: "loading" }));
    setMonthTotal(null);
    discoverApi.monthEvents(filters, where, month).then(
      (page) => {
        if (!alive) return;
        setState({ status: "ready", items: page.items, total: page.total });
        setMonthTotal(monthCount(page.items, page.total, month));
      },
      () => alive && setState({ status: "error", items: [], total: 0 })
    );
    return () => {
      alive = false;
    };
    // The key is the filters, the month and the attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const showMonth = (m) => go(hrefOf(path, { ...filters, view: "calendar", month: m }));
  const showDay = (day) => {
    go(hrefOf(path, { ...filters, when: "", from: day, to: day }));
    try {
      window.scrollTo(0, 0);
    } catch {
      /* not in a browser */
    }
  };

  return <CalendarView filters={filters} where={where} month={month} items={state.items} status={state.status} onMonth={showMonth} onDay={showDay} onRetry={() => setAttempt((a) => a + 1)} />;
}

/* ---------- "Get these by email" (Figma W2.1, owner Q14; batch 5 POST /event-alerts, waits on deploy) ---------- */

const ALERT_FILTERS = ["q", "category", "topic", "interest", "type", "price"];

/**
 * The email alert under the list: the current search's filters (and the place, when the list is about one) as an
 * alert. Signed in, the account's address is used; signed out, the person types one and confirms it from the mail
 * (double opt-in). An older API (404/405) says alerts aren't here yet.
 */
export function EventAlert({ city = null, label = "" }) {
  const { filters } = useFinder();
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const [email, setEmail] = useState("");
  const [s, setS] = useState({ busy: false, done: null, error: null });
  const point = nearPoint(filters.near);
  const submit = (e) => {
    e.preventDefault();
    if (s.busy) return;
    const f = Object.fromEntries(ALERT_FILTERS.filter((k) => filters[k]).map((k) => [k, filters[k]]));
    if (point) Object.assign(f, { lat: point.lat, lng: point.lng, ...(filters.radius_km ? { radius_km: filters.radius_km } : {}) });
    setS({ busy: true, done: null, error: null });
    discoverApi.eventAlert({ kind: "search", filters: f, ...(label ? { label } : {}), ...(signedIn ? {} : { email: email.trim() }) }).then(
      (r) => setS({ busy: false, done: r.status === "active" ? "active" : "confirm", error: null }),
      (err) => {
        const st = err?.response?.status;
        const error =
          st === 404 || st === 405
            ? "Email alerts aren't available yet."
            : st === 422
              ? "Check the address, or you may have too many alerts already."
              : st === 429
                ? "Too many tries just now. Try again in a while."
                : "Couldn't set up the alert just now. Try again.";
        setS({ busy: false, done: null, error });
      }
    );
  };
  return (
    <section className="ev-alert" aria-labelledby="ev-alert-title">
      <div className="ev-alert-text">
        <h2 id="ev-alert-title">Get these by email</h2>
        <p>{`New events ${city ? `near ${city}` : "like these"}, once a week. Unsubscribe in one tap.`}</p>
      </div>
      {s.done ? (
        <p className="ev-alert-done" role="status">
          {s.done === "active" ? "Done. We'll email you new events like these." : "Check your email to confirm the alert."}
        </p>
      ) : (
        <form className="ev-alert-form" onSubmit={submit}>
          {signedIn ? null : (
            <input
              className="ev-alert-input"
              type="email"
              required
              autoComplete="email"
              aria-label="Your email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
          <button type="submit" className="dc-btn dc-btn--accent ev-alert-go" disabled={s.busy}>
            {s.busy ? "Saving…" : "Alert me"}
          </button>
          {s.error ? (
            <p className="ev-alert-error" role="alert">
              {s.error}
            </p>
          ) : null}
        </form>
      )}
    </section>
  );
}
