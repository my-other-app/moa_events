import { Link } from "@/lib/router";
import { eventSortOptions, filtersToSearch } from "@/api/parse";
import { activeEventFilters } from "@/seo/listings";
import { istDay, rangeLabel } from "@/utils/days";
import { formatCount, formatTotal } from "@/utils/format";
import { EmptyState } from "./bits";
import { EventCard } from "./eventcard";
import {
  DateChip,
  EventAlert,
  EventFilters,
  EventTools,
  EventViewToggle,
  EventsCalendar,
  FilterLink,
  Finder,
  FinderPlace,
  FinderSearchBox,
  MonthCount,
  MoreResults,
  Results,
  SheetButton,
} from "./finderislands";
import Icon from "./icons";
import { Crumbs } from "./chrome";

/** The category chips, as links: each a page of its own (src/seo/listings.js keeps one alone in search results). */
/** Figma W2.1's one chip row continues with the types (Hackathons, Workshops, Meetups): no "All", no counts. */
function CategoryChips({ categories, filters, hrefFor }) {
  return categories.map((c, i) => {
    const on = filters.category === String(c.id);
    return (
      <FilterLink key={`cat-${c.id}`} className={`dc-chipbtn${on ? " is-on" : ""}${i ? " ev-chip-more" : ""}`} href={hrefFor({ category: on ? "" : String(c.id) })} current={on}>
        {on ? <Icon name="check" size={14} /> : null}
        {c.name}
      </FilterLink>
    );
  });
}

// The last field: also on a phone. Figma's phone (W2.1 390) shows only This weekend, Free, Online and the first type;
// the rest are in "Filters" there (a chip that is on always shows).
const QUICK = [
  ["when", "today", "Today", false],
  ["when", "this_weekend", "This weekend", true],
  ["when", "this_week", "This week", false],
  ["when", "this_month", "This month", false],
  ["price", "free", "Free", true],
  ["price", "paid", "Paid", false],
  ["type", "online", "Online", true],
];

function QuickChips({ filters, hrefFor, calendar, children = null }) {
  const shown = calendar ? QUICK.filter(([k]) => k !== "when") : QUICK;
  return (
    <div className="dc-chiprow dc-quick ev-chips" role="group" aria-label="Quick filters">
      {shown.map(([k, v, label, phone]) => {
        const on = filters[k] === v;
        const patch = { [k]: on ? "" : v, ...(k === "when" ? { from: "", to: "" } : {}) };
        return (
          <FilterLink key={`${k}-${v}`} className={`dc-chipbtn${on ? " is-on" : ""}${phone ? "" : " ev-chip-more"}`} href={hrefFor(patch)} current={on}>
            {on ? <Icon name="check" size={14} /> : null}
            {label}
          </FilterLink>
        );
      })}
      {children}
    </div>
  );
}

/**
 * Figma W2.1's numbered pager ("1 2 3 … 11"), as links (?page=N) so every page has an address; the server reads that
 * page (batch 5 `page`, offset on an older API). `pages_capped`: the last number reads "42+".
 */
function Pager({ page, hrefFor }) {
  const { page_no: at, pages, pages_capped: capped } = page;
  if (pages <= 1) return null;
  const nums = [...new Set([1, 2, 3, at - 1, at, at + 1, pages])].filter((x) => x >= 1 && x <= pages).sort((a, b) => a - b);
  const out = [];
  nums.forEach((x, i) => {
    if (i && x - nums[i - 1] > 1) out.push(<li key={`gap-${x}`} className="ev-pager-gap" aria-hidden="true">…</li>);
    const label = x === pages && capped ? `${x}+` : String(x);
    out.push(
      <li key={x}>
        {x === at ? (
          <span className="ev-pager-n is-on" aria-current="page">
            {label}
          </span>
        ) : (
          <Link className="ev-pager-n" to={hrefFor(x === 1 ? {} : { page: String(x) })} aria-label={`Page ${label}`}>
            {label}
          </Link>
        )}
      </li>
    );
  });
  return (
    <nav className="ev-pager" aria-label="Pages">
      <ol>{out}</ol>
    </nav>
  );
}

function InterestChips({ topic, interest, hrefFor }) {
  if (!topic?.interests?.length) return null;
  return (
    <div className="dc-chiprow" role="group" aria-label={`Interests in ${topic.name}`}>
      <FilterLink className={`dc-chipbtn${interest ? "" : " is-on"}`} href={hrefFor({ topic: topic.slug, interest: "" })} current={!interest}>
        {`All ${topic.name}`}
      </FilterLink>
      {topic.interests.map((i) => {
        const on = Boolean(interest) && String(interest.id) === String(i.id);
        return (
          <FilterLink key={i.id} className={`dc-chipbtn${on ? " is-on" : ""}`} href={hrefFor({ topic: topic.slug, interest: on ? "" : String(i.id) })} current={on}>
            {i.name}
            {i.upcoming_events !== null && i.upcoming_events !== undefined ? <small>{formatCount(i.upcoming_events)}</small> : null}
          </FilterLink>
        );
      })}
    </div>
  );
}

/**
 * Find events. Every filter lives in the address (q, when or from/to,
 * type, price, category, topic, interest, sort, radius_km, near), so a search can be shared
 * or bookmarked and the back button undoes a filter; `view=calendar` shows
 * the month instead of the list (`month=YYYY-MM` picks which).
 *
 * No state of its own: the server renders it for the address
 * (src/app/events/page.jsx) with the first page of results. The islands
 * (finderislands.jsx) change the address, and add later pages.
 *
 *   state     eventsPageState(params): {filters, near, calendar, month}
 *   page      the first page (parseEventsPage, images stable): {items, total, where, categories}
 *   heading   the <h1> (eventsHead)
 *   topics    topicChoice(): the Topic filter's options, the picked topic and interest (none: no filter)
 */
export function EventsView({ state, page, heading, topics = null }) {
  const { filters, near, calendar, month } = state;
  const keep = calendar ? { view: "calendar", month } : null;
  const hrefFor = (patch) => {
    const { page: pageNo = "", ...rest } = patch;
    const params = filtersToSearch({ ...filters, ...rest, ...(keep || {}) });
    if (pageNo) params.set("page", pageNo);
    const search = params.toString();
    return search ? `/events?${search}` : "/events";
  };
  const dates = filters.from ? rangeLabel(filters.from, filters.to, istDay()) : "";
  const active = activeEventFilters(filters, calendar);
  const categories =
    filters.category && !page.categories.some((c) => String(c.id) === filters.category)
      ? [...page.categories, { id: filters.category, name: "Chosen category", upcoming: null }]
      : page.categories;
  const region = page.where?.region || null;
  const city = page.where?.city || null;
  // Figma W2.1: the plain list, about the reader's area, is "Upcoming events near you".
  const title = heading === "Upcoming events" && region ? "Upcoming events near you" : heading;
  const lede = `${formatTotal(page.total, page.capped)} ${page.total === 1 && !page.capped ? "event" : "events"}${region ? ` in ${region} and online` : ""} · updated every hour`;
  const from = page.offset + 1;
  const to = Math.min(page.offset + Math.max(page.items.length, page.limit), page.total);
  const listed = !calendar && page.items.length > 0;

  let results;
  if (calendar) {
    results = <EventsCalendar month={month} />;
  } else if (!page.items.length) {
    results = (
      <EmptyState
        title="No events match"
        message={active || filters.q ? "Try another day, a wider distance or fewer filters." : "Nothing is listed here yet. Clubs add new events all the time."}
      >
        {active || filters.q ? (
          <Link className="dc-btn" to="/events">
            Clear search and filters
          </Link>
        ) : (
          <Link className="dc-btn" to="/clubs">
            Browse clubs
          </Link>
        )}
      </EmptyState>
    );
  } else {
    results = (
      <MoreResults
        key={hrefFor({})}
        kind="events"
        ids={page.items.map((e) => e.id)}
        total={page.total}
        capped={page.capped}
        first={{ cursored: page.cursored, cursor: page.cursor }}
        noun="events"
        moreLabel="Load {n} more"
        bare
        between={<EventAlert city={city} label={title} />}
      >
        {page.items.map((e) => (
          <EventCard key={e.id} event={e} headingLevel={2} phoneList />
        ))}
      </MoreResults>
    );
  }

  return (
    <Finder path="/events" filters={filters} keep={keep}>
      <div className="dc-wrap ev" data-dark="">
        <Crumbs trail={heading === "Upcoming events" ? [["Home", "/"], ["Events", null]] : [["Home", "/"], ["Events", "/events"], [heading, null]]} />
        {/* Figma W2.1 (owner Q14, 9 Dec): the title, a lede, the search with "More filters", one chip row, "Showing 1–12 of
            124" with the order, the list, the email alert, "Load 12 more" and the numbered pager. The place, the other
            filters and the calendar are in the "More filters" sheet. */}
        <header className="dc-findhead ev-head">
          <h1>{title}</h1>
          <p className="ev-lede">{lede}</p>
          <div className="ev-searchrow">
            <FinderSearchBox label="Search events" placeholder="Search events, clubs or topics" />
            <SheetButton>
              {/* Figma: "More filters" on a desk, "Filters" on a tablet. */}
              <span className="ev-more-word">More</span> filters{active ? ` (${active})` : ""}
            </SheetButton>
          </div>
        </header>

        {/* The pill is in the sheet; this one only brings a place kept in this browser into the address on arrival. */}
        <FinderPlace where={page.where} sortAsked={state.sortAsked} pill={false} />
        <EventFilters
          bar={false}
          sheetExtra={
            <div className="ev-sheet-extra">
              <FinderPlace where={page.where} sortAsked={state.sortAsked} />
              <EventViewToggle calendar={calendar} />
            </div>
          }
          count={calendar ? null : page.total}
          capped={page.capped}
          dates={dates}
          calendar={calendar}
          topics={topics?.options.map((t) => [t.slug, t.name])}
          topic={topics?.current?.slug || topics?.topicSlug || filters.topic}
        />

        <QuickChips filters={filters} hrefFor={hrefFor} calendar={calendar}>
          <CategoryChips categories={categories} filters={filters} hrefFor={hrefFor} />
        </QuickChips>

        <InterestChips topic={topics?.current} interest={topics?.interest} hrefFor={hrefFor} />

        <div className="dc-resultline ev-resultline">
          <div className="dc-resultline-main">
            <span aria-live="polite">
              {calendar ? (
                <MonthCount month={month || (filters.from || istDay()).slice(0, 7)} radiusKm={filters.radius_km} />
              ) : page.items.length ? (
                `Showing ${formatCount(from)}–${formatCount(to)} of ${formatTotal(page.total, page.capped)}`
              ) : (
                "No events"
              )}
            </span>
            {dates && !calendar ? <DateChip dates={dates} /> : null}
          </div>
          <EventTools
            calendar={calendar}
            toggle={false}
            sortOptions={eventSortOptions({ q: filters.q, knowsWhere: Boolean(near) })}
            hint={near ? "" : "To sort by distance, set your location in “More filters”."}
          />
        </div>

        <Results>{results}</Results>
        {listed ? <Pager page={page} hrefFor={hrefFor} /> : null}
      </div>
    </Finder>
  );
}
