import { Link } from "@/lib/router";
import { appliedCount, eventUrl, peopleLine, registerState, scheduleLines, seatsLeft, summary } from "@/utils/eventpage";
import { EventTickets } from "../register/eventtickets";
import { WaitlistCount } from "../register/registercta";
import { GoingCard, GoingChips } from "../register/going";
import { EventQuests } from "../quests/questcard";
import PlayEntry from "../games/entry";
import { formatCount, formatDate, formatCardPrice, formatPrice, formatWhen, plural, showsHighDemand, statusPill } from "@/utils/format";
import { hostNames, hostsOf } from "@/utils/hosts";
import { confirmsEachPlace } from "@/utils/requests";
import { topicPagePath } from "@/seo/urls";
import { Agenda } from "./agenda";
import { Avatar } from "./bits";
import { EventCard } from "./eventcard";
import { HostFaces, HostLinks } from "./hosts";
import {
  About,
  Backers,
  CardMenu,
  CancelledNotice,
  Contact,
  EndedNotice,
  Faq,
  EpIcon,
  EpSection,
  LiveAgenda,
  LiveStrips,
  Organisers,
  Poster,
  Prizes,
  RegisterCard,
  RichText,
  SectionNav,
  ShareRow,
  Speakers,
  Team,
  Venue,
} from "./eventparts";
import Icon from "./icons";
import { FromYourCollege, YourTime } from "./eventislands";
import { topicTone } from "./topicbits";

/** "Google Meet": the platform an online event runs on (Q36 `online_platform`, else its link's host when public). */
const PLATFORMS = [
  [/(^|\.)meet\.google\.com$/, "Google Meet"],
  [/(^|\.)zoom\.us$/, "Zoom"],
  [/(^|\.)teams\.(microsoft|live)\.com$/, "Teams"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
];
function onlinePlatform(event) {
  if (event.online_platform) return event.online_platform;
  try {
    const host = new URL(event.location_link || "").host.replace(/^www\./, "");
    return PLATFORMS.find(([re]) => re.test(host))?.[1] || null;
  } catch {
    return null;
  }
}

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** What "Add to calendar" needs, and no more (the button works its links out in the browser). */
const calendarEvent = (e) => ({
  id: e.id,
  slug: e.slug,
  name: e.name,
  starts_at: e.starts_at,
  ends_at: e.ends_at,
  duration_hours: e.duration_hours,
  is_online: e.is_online,
  location_name: e.location_name,
  about: summary(e.about, 600),
});

/**
 * "Hosted by A and B" (or "A, B and C"): every host's logo, overlapping,
 * the host's first, then the names, each a link to its club's page.
 */
function HostsRow({ hosts, club }) {
  // Figma W10.11: the host's face, "GDG Cloud Trivandrum + IEEE CET", then the host's tag (Verified, or its followers).
  return (
    <div className="ep-club ep-hosts">
      <Avatar name={hosts[0].name} src={hosts[0].logo} size={24} />
      <p className="ep-club-text">
        <span className="ep-club-by">Hosted by</span>{" "}
        <span className="ep-club-name ep-hosts-names">
          {hosts.map((h, i) => (
            <span key={h.slug || h.id || i}>
              {i ? <span className="ep-hosts-plus">{" + "}</span> : null}
              {h.slug ? <Link to={`/clubs/${encodeURIComponent(h.slug)}`}>{h.name}</Link> : h.name}
            </span>
          ))}
        </span>
        <ClubTag club={club} />
      </p>
    </div>
  );
}

/** Beside the club's name: Verified, or else how many follow it (Figma W10.11's Tag: "1,240 followers"). */
function ClubTag({ club }) {
  if (club?.verified) return <Verified />;
  if (!(club?.followers > 0)) return null;
  return <span className="ep-club-meta ep-verified ep-followers">{`${club.followers.toLocaleString("en-IN")} ${club.followers === 1 ? "follower" : "followers"}`}</span>;
}

/** Who runs it: the club, as one link to its page; with co-hosts, every host (HostsRow). */
function ClubRow({ club, cohosts }) {
  const hosts = hostsOf(club, cohosts);
  if (hosts.length > 1) return <HostsRow hosts={hosts} club={club} />;
  const inner = (
    <>
      <Avatar name={club.name} src={club.logo} size={24} />
      <span className="ep-club-text">
        <span className="ep-club-by">Hosted by</span>
        <span className="ep-club-name">{club.name}</span>
        <ClubTag club={club} />
      </span>
    </>
  );
  return club.slug ? (
    <Link className="ep-club" to={`/clubs/${encodeURIComponent(club.slug)}`}>
      {inner}
    </Link>
  ) : (
    <div className="ep-club">{inner}</div>
  );
}

/** Events › its first topic (the trail its BreadcrumbList gives, src/seo/structured.js) › This event. */
/** Figma's Verified tag beside the club (batch 5 `club.verified`, set by the platform's admins; waits on deploy). */
const Verified = () => <span className="ep-club-meta ep-verified">Verified</span>;

function Crumbs({ topics, city, online = false }) {
  // Figma W10: Events › {city} › This event. The city (batch 5, waits on deploy) links to its page only when the site
  // has one (`known`); an older API sends none, and the event's first topic stands there as before. An online event
  // (W10.09): Events › Online › This event.
  const topic = city || online ? null : topics[0] || null;
  return (
    <nav className="ep-crumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link to="/events">Events</Link>
          <Icon name="chevronRight" size={14} />
        </li>
        {city ? (
          <li>
            {city.known ? <Link to={`/events/in/${encodeURIComponent(city.slug)}`}>{city.name}</Link> : <span>{city.name}</span>}
            <Icon name="chevronRight" size={14} />
          </li>
        ) : null}
        {online && !city ? (
          <li>
            <Link to="/events?type=online">Online</Link>
            <Icon name="chevronRight" size={14} />
          </li>
        ) : null}
        {topic ? (
          <li>
            <Link to={topicPagePath(topic)}>{topic.name}</Link>
            <Icon name="chevronRight" size={14} />
          </li>
        ) : null}
        <li aria-current="page">This event</li>
      </ol>
    </nav>
  );
}

const Dot = () => (
  <span className="ep-fact-dot" aria-hidden="true">
    {" · "}
  </span>
);

/**
 * The facts, a line each: when (the day, then the time in IST), where (with
 * the way to the map, or how an online event is joined), and the price with
 * who is going and the seats left.
 */
function Facts({ event, club, venueLink, viewerPreview = null, demand = false }) {
  const lines = scheduleLines(event);
  // A cancelled event has no seats to speak of; one that reviews registrations shows none either (seatsLeft).
  const left = event.status === "cancelled" ? null : seatsLeft(event);
  // Nobody yet at an event that reviews registrations: "{Club} reviews every registration".
  const confirms = event.requires_approval === true && event.status !== "ended" ? confirmsEachPlace(club) : null;
  const cancelled = event.status === "cancelled";
  // Figma W10.04: while applications are open, "Free · applications reviewed by the club" (the card says how many it picks).
  const applying = event.requires_approval === true && registerState(event).kind === "open";
  // How many applied (`applied_count`) stays in front of it when the API sends it.
  const applied = applying && appliedCount(event) ? peopleLine(event) : null;
  const people = cancelled ? "" : applying ? [applied, "applications reviewed by the club"].filter(Boolean).join(" · ") : peopleLine(event) || confirms || "";
  // Kept by the owner beside Figma's line (Q13, 9 Dec), after the reader's "N from your college".
  const seats = !cancelled && !applying && left !== null && left > 0 ? `${formatCount(left)} ${left === 1 ? "seat" : "seats"} left` : "";
  const checkedIn = event.status === "live" && Number.isFinite(event.checked_in) ? event.checked_in : null;
  return (
    <ul className="ep-facts">
      {lines ? (
        <li className="ep-fact">
          <time className="ep-fact-main" dateTime={event.starts_at}>
            {cancelled ? `Was: ${lines.day}` : lines.day}
          </time>
          <Dot />
          <span className="ep-fact-sub">{lines.time}</span>
          {/* Figma W10.09: an online event says the time is the reader's own ("(your time)"), or gives theirs. */}
          {event.is_online && !cancelled ? <YourTime startsAt={event.starts_at} endsAt={event.ends_at} /> : null}
          {/* Batch 5 (10c): a published event moved by the club keeps its first date, said beside the new one. */}
          {event.rescheduled?.from && !cancelled ? (
            <>
              <Dot />
              <span className="ep-fact-sub ep-fact-moved">{`Moved from ${formatWhen(event.rescheduled.from)}`}</span>
            </>
          ) : null}
        </li>
      ) : null}
      <li className="ep-fact">
        <span className="ep-fact-main">{event.is_online ? "Online" : event.location_name || "Venue to be announced"}</span>
        {event.is_online ? (
          <>
            <Dot />
            <span className="ep-fact-sub">{`${onlinePlatform(event) || "Join"} link in your ticket`}</span>
          </>
        ) : venueLink && !cancelled ? (
          <>
            <Dot />
            <a className="ep-fact-sub ep-fact-link" href="#venue">
              Directions
            </a>
          </>
        ) : null}
      </li>
      {/* Figma W10.06: while it is on, how many are in ("288 checked in"; `checked_in`, waits on the backend). */}
      {checkedIn !== null ? (
        <li className="ep-fact">
          <span className="ep-fact-main">{`${formatCount(checkedIn)} checked in`}</span>
        </li>
      ) : (
        <li className="ep-fact">
          {/* Figma W10.08: "Paid ₹99 · refunds sent" once the refunds went out. */}
          <span className="ep-fact-main">{cancelled && event.has_fee ? `Paid ${formatPrice(true, event.fee)}` : formatCardPrice(event)}</span>
          {cancelled && event.cancellation?.refunds === "sent" ? <span className="ep-fact-sub">{" · refunds sent"}</span> : null}
          {people || seats || !cancelled ? (
            <span className="ep-fact-sub">
              {people ? ` · ${people}` : ""}
              {cancelled ? null : <FromYourCollege eventRef={event.slug || String(event.id)} preview={viewerPreview} />}
              {/* Figma W10.11: the club's "High demand" closes the line ("Free · 389 going · High demand"). */}
              {demand && !cancelled ? " · High demand" : ""}
              {seats ? <span className="ep-fact-seats">{` · ${seats}`}</span> : null}
              {registerState(event).kind === "full" ? <WaitlistCount eventId={String(event.id)} approval={event.requires_approval === true} /> : null}
            </span>
          ) : null}
        </li>
      )}
    </ul>
  );
}

/**
 * The pills over the title, as Figma's W10 frames: live first ("● Live"); then the type; then the state of
 * registration — while it's open "Online" for an online event and Free, "🔥 Paid" or "🔥 Apply" (the club reviews
 * each registration); otherwise "● Sold out", "Registration closed" or "● Cancelled" in its place — the club's
 * tags, its topics, the prize.
 */
function Chips({ event, prize, topics }) {
  const kind = registerState(event).kind;
  const pill = statusPill(event);
  const cancelled = kind === "cancelled";
  const open = kind === "open" || kind === "soon";
  const STATE = {
    live: { label: "Live", tone: "live" },
    full: { label: "Sold out", tone: "soldout" },
    closed: { label: "Registration closed", tone: "muted" },
    cancelled: { label: "Cancelled", tone: "cancelled" },
    ended: pill && pill.tone !== "free" ? pill : null,
  };
  // An open event can still carry "Closing soon" (warn): said beside the price, as before.
  const state = STATE[kind] || (pill && pill.tone === "warn" ? pill : null);
  const stateChip = state ? <span className={`ep-chip ep-chip--state dc-pill dc-pill--${state.tone}`}>{state.label}</span> : null;
  const apply = event.requires_approval === true;
  const span = spanHours(event);
  return (
    <p className="ep-chips">
      {kind === "live" || kind === "cancelled" ? stateChip : null}
      {event.category ? <span className="ep-chip ep-chip--cat">{event.category.name}</span> : null}
      {open && event.is_online ? <span className="ep-chip ep-chip--cat">Online</span> : null}
      {open ? (
        apply || event.has_fee ? (
          <span className="ep-chip ep-chip--paid">
            <EpIcon name="flame" size={14} />
            {apply ? "Apply" : "Paid"}
          </span>
        ) : (
          <span className="ep-chip ep-chip--free">Free</span>
        )
      ) : null}
      {kind !== "live" && !cancelled ? stateChip : null}
      {/* Figma W10.04: an event over more than one day says how long it runs ("48 hours"). */}
      {span && !cancelled ? <span className="ep-chip ep-chip--cat">{`${span} hours`}</span> : null}
      {/* Its interests ("Beginners welcome"): quiet pills beside the type, as in Figma W10. */}
      {event.interests.map((t) => (
        <span key={t} className="ep-chip ep-chip--cat ep-chip--interest">
          {t}
        </span>
      ))}
      {topics.map((t) => (
        <Link key={t.slug} className="ep-chip ep-chip--topic" to={topicPagePath(t)}>
          {t.name}
        </Link>
      ))}
      {/* The total in prizes, where the event doesn't list them by place (Figma W10.11 draws no chip beside its list). */}
      {prize && !event.prizes ? (
        <a className="ep-chip ep-chip--prize" href="#prizes">
          <EpIcon name="trophy" size={14} />₹{rupees.format(prize)} in prizes
        </a>
      ) : null}
    </p>
  );
}

/** The hours a multi-day event runs (whole hours only), else null: the "48 hours" pill. */
function spanHours(event) {
  const start = Date.parse(event.starts_at);
  const end = Date.parse(event.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  // The club's own length when sent (a "48 hours" hackathon), else the span from start to end.
  const hours = event.duration_hours > 0 ? event.duration_hours : (end - start) / 3600000;
  const day = (t) => new Date(t + 5.5 * 3600000).toISOString().slice(0, 10);
  return hours >= 24 && Number.isInteger(hours) && day(start) !== day(end) ? hours : null;
}

/** A row of event cards under its section head: an eyebrow, the title, See all. */
function Rail({ id, eyebrow, title, seeAll, events }) {
  const headingId = `${id}-title`;
  return (
    <section id={id} className="ep-railsec" aria-labelledby={headingId}>
      <div className="ep-railsec-head">
        <div className="ep-railsec-text">
          <p className="ep-railsec-eyebrow">{eyebrow}</p>
          <h2 className="ep-railsec-title" id={headingId}>
            {title}
          </h2>
        </div>
        {seeAll ? (
          <Link className="dc-seeall" to={seeAll} aria-label={`See all: ${title}`}>
            See all <Icon name="arrowRight" size={16} />
          </Link>
        ) : null}
      </div>
      <div className="dc-rail ep-rail">
        {events.slice(0, 3).map((e) => (
          <EventCard key={e.id} event={e} phoneList />
        ))}
      </div>
    </section>
  );
}

/**
 * An event, laid out as the website redesign's event page (Figma W10): a
 * band for what is happening to it (on now, ended, cancelled); the poster
 * beside the title, the facts, the register card and the section tabs; the
 * sections that have something, one under another; the organisers; then
 * more to go to. `page` is GET /discover/events/{ref} as parseEventPage
 * reads it; `shareRow`, the attendees' share row (src/server/share.js), or
 * null for none. No state of its own: the server renders it whole (the page
 * at src/app/events/[slug]/page.jsx), and only the islands
 * (eventislands.jsx) run in the browser.
 */
export function EventView({ page, shareRow = null, viewerPreview = null }) {
  const { event, club, speakers, agenda, team, team_source: teamSource, more_from_club: more, similar } = page;
  // The event's own sponsors and partners; an older API sends neither.
  const sponsors = page.sponsors || [];
  const partners = page.partners || [];
  // The clubs co-hosting it with its club; an older API sends none.
  const cohosts = page.cohosts || [];
  const url = eventUrl(event);
  const prize = event.has_prize && event.prize_amount > 0 ? event.prize_amount : null;
  const hasVenue = event.is_online || Boolean(event.location_name) || (event.lat !== null && event.lng !== null);
  const contact = event.contact.email || event.contact.phone ? event.contact : null;
  const showTeam = team.length > 0 && teamSource !== "none";
  const hasAbout = Boolean(event.about);
  const topics = event.topics || [];
  const hosts = club ? hostsOf(club, cohosts) : [];
  const faq = page.faq || [];

  // Figma W10.11's tabs: About, Agenda, Speakers, Prizes, Sponsors (and partners), Venue, Guidelines, Contact, Organiser
  // (the FAQ before Contact, as W10.01); the organising team sits under the organiser, with no tab of its own.
  const sections = [
    hasAbout && ["about", "About"],
    agenda.items.length > 0 && ["agenda", "Agenda"],
    speakers.length > 0 && ["speakers", "Speakers"],
    prize && ["prizes", "Prizes"],
    (sponsors.length > 0 || partners.length > 0) && ["sponsors", sponsors.length ? (sponsors.length === 1 ? "Sponsor" : "Sponsors") : partners.length === 1 ? "Partner" : "Partners"],
    hasVenue && ["venue", "Venue"],
    event.guidelines && ["guidelines", "Guidelines"],
    faq.length > 0 && ["faq", "FAQ"],
    contact && ["contact", "Contact"],
    hosts.length > 0 && ["organiser", "Organiser"],
  ]
    .filter(Boolean)
    .map(([id, label]) => ({ id, label }))
    // Every public event has an organiser, so it alone never earns a tab
    // bar: the organiser tab joins only when there are two other sections.
    .filter((s, _, all) => s.id !== "organiser" || all.length > 2);

  const cancelled = event.status === "cancelled";
  const ended = event.status === "ended";
  const regState = registerState(event);
  const menu = (
    <CardMenu title={event.name} text={club ? `${event.name} — ${hostNames(hosts)}` : event.name} url={url} event={cancelled ? null : calendarEvent(event)} />
  );
  // The club's next event still to come (its other events, or one of the similar ones it runs): "Next one: Jan".
  const clubNextAt =
    [...(more || []), ...(similar || [])]
      .filter((e) => e && e.id !== event.id && e.starts_at && (!club || !e.club || e.club.id === club.id) && Date.parse(e.starts_at) > Date.parse(event.starts_at))
      .map((e) => e.starts_at)
      .sort()[0] || null;
  // An event on now (Figma W10.06): the band, the agenda's "Now" and the phone bar follow the time, from the server's.
  const serverNow = event.status === "live" ? Date.now() : null;
  const liveEvent = { id: event.id, slug: event.slug, status: event.status, starts_at: event.starts_at, ends_at: event.ends_at, duration_hours: event.duration_hours };
  const live = serverNow !== null ? { event: liveEvent, agenda, serverNow } : null;
  // The club's "High demand" label (no numbers), while the event is still to come or on.
  const demand = showsHighDemand(event);

  return (
    <article className={`ep ep--${regState.kind}`} aria-labelledby="ep-title" data-dark="">
      <div className="ep-bands">
        <CancelledNotice event={event} />
        {ended ? <EndedNotice when={formatDate(event.ends_at || event.starts_at)} /> : null}
        {cancelled ? null : <LiveStrips event={liveEvent} agenda={live ? agenda : null} serverNow={serverNow} />}
      </div>

      <div className="dc-wrap ep-layout">
        <Poster event={event} />
        <div className="ep-bandmenu">{menu}</div>

        <header className="ep-intro">
          <Crumbs topics={topics} city={event.city || null} online={event.is_online} />
          {/* Figma W10.10: holding a ticket, "You're going" and the type (read in the browser; these pills until then). */}
          <GoingChips eventId={String(event.id)} kind={regState.kind} category={event.category?.name || null}>
            <Chips event={event} prize={prize} topics={topics} />
          </GoingChips>
          {club ? <ClubRow club={club} cohosts={cohosts} /> : null}
          <h1 id="ep-title" className="ep-title">
            {event.name}
          </h1>
          <Facts event={event} club={club} venueLink={hasVenue && !event.is_online} viewerPreview={viewerPreview} demand={demand} />
          {/* Share and Add to calendar sit in the register card's menu (owner, Q4 8 Dec); on a phone, on the poster's corner. */}
          {/* Figma W10.10: holding a ticket, the card becomes the ticket (its QR, its options, Open ticket). */}
          <GoingCard
            eventId={String(event.id)}
            kind={regState.kind}
            event={calendarEvent(event)}
            url={url}
            when={formatWhen(event.starts_at)}
            entry={event.entry_point || null}
          >
            <RegisterCard event={event} club={club} menu={menu} clubNextAt={clubNextAt} live={live} />
          </GoingCard>

          {/* Its ticket types and waiting list, read in the browser (nothing for a single ticket with no line). */}
          <EventTickets
            eventId={String(event.id)}
            kind={regState.kind}
            registerHref={regState.kind === "open" ? regState.href || null : regState.kind === "live" ? regState.also?.href || null : null}
            approval={event.requires_approval === true}
          />
        </header>

        <SectionNav items={sections} />

        <div className="ep-body">
          {/* The event's quest, read in the browser: the guest's own with a ticket, else what it is (nothing when there's none). */}
          {cancelled ? null : <EventQuests event={{ id: event.id, slug: event.slug || null, status: event.status }} clubSlug={club?.slug || null} canRegister={regState.kind === "open"} />}

          {/* Games (their own section, not part of the quest): "Play <name>" for a checked-in guest when a game is on. */}
          {cancelled ? null : <PlayEntry eventId={String(event.id)} eventRef={event.slug || String(event.id)} />}

          {/* Figma W10.08: a cancelled event's page keeps its organiser and the similar events; the rest is gone. */}
          {hasAbout && !cancelled ? (
            <EpSection id="about" title="About">
              <About text={event.about} />
            </EpSection>
          ) : null}

          {agenda.items.length && live ? <LiveAgenda agenda={agenda} event={liveEvent} serverNow={serverNow} /> : null}
          {agenda.items.length && !live && !cancelled ? <Agenda agenda={agenda} /> : null}
          {speakers.length && !cancelled ? <Speakers speakers={speakers} /> : null}
          {prize && !cancelled ? <Prizes amount={prize} prizes={event.prizes || null} /> : null}
          {(sponsors.length || partners.length) && !cancelled ? <Backers sponsors={sponsors} partners={partners} /> : null}
          {hasVenue && !cancelled ? <Venue event={event} /> : null}

          {event.guidelines && !cancelled ? (
            <EpSection id="guidelines" title="Guidelines">
              <RichText text={event.guidelines} className="ep-guidelines" />
            </EpSection>
          ) : null}

          {faq.length && !cancelled ? <Faq items={faq} /> : null}
          {hosts.length ? <Organisers hosts={hosts} club={club} anchor={event.is_online && !cancelled ? "venue" : null} /> : null}
          {showTeam ? <Team team={team} source={teamSource} club={club} /> : null}
          {contact ? <Contact contact={contact} role={event.contact_role || null} /> : null}
          {cancelled ? null : <ShareRow row={shareRow} />}
        </div>
      </div>

      {more.length || similar.length ? (
        <div className="dc-wrap ep-more">
          {more.length ? (
            <Rail
              id="more"
              eyebrow={ended || cancelled ? "What's next" : "From the same club"}
              title={`More from ${club?.name || "this club"}`}
              seeAll={club?.slug ? `/clubs/${encodeURIComponent(club.slug)}` : null}
              events={more}
            />
          ) : null}
          {similar.length ? (
            <Rail
              id="similar"
              eyebrow="More like this"
              title="Similar events"
              seeAll={event.category ? `/events?category=${encodeURIComponent(event.category.id)}` : "/events"}
              events={similar}
            />
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
