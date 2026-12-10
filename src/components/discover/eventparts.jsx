import { Link } from "@/lib/router";
import { formatCount, formatDay, formatPrice, formatTime, imageUrl } from "@/utils/format";
import { safeHref } from "@/utils/linkify";
import { appliedCount, peopleLine, registerState, seatsLeft } from "@/utils/eventpage";
import { CANCELLED_TITLE, cancelledLine } from "@/utils/cancelled";
import { approvalNote, nobodyGoingLine } from "@/utils/requests";
import { Img } from "./img";
import { LogoImg, PosterImg } from "./picture";
import { coverFields, initials } from "@/utils/cover";
import { clubPagePath, speakerPagePath } from "@/seo/urls";
import { Avatar } from "./bits";
import { EventCover } from "./cover";
import Icon from "./icons";
import { EpIcon, RichText } from "./eventbits";
import { TicketChoice } from "../register/ticketchoice";
import { RegisterGo, WaitlistBarLine, WaitlistFoot, WaitlistLine, WaitlistTitle } from "../register/registercta";

/*
 * The event page's parts. What is defined here has no state and renders on
 * the server (the page sends it as HTML, with no script). The parts that
 * react to the reader — the poster's fallback, Share, Add to calendar, the
 * section tabs, the live strip, "Read more" — are the client islands in
 * eventislands.jsx, re-exported here so callers import from one place; the
 * register button (Finish payment, or the ticket, for someone signed in) is
 * the registration flow's own, in register/registercta.jsx.
 */
export { About, CalendarButton, CardMenu, LiveAgenda, LiveStrips, SectionNav, ShareButton } from "./eventislands";
import { CopyLinkButton, LiveNowLine, OrganiserActions } from "./eventislands";
export { EpIcon, RichText } from "./eventbits";

/** A person's round photo over their initials: the initials show while it loads, or if it never does. */
export function Face({ name, src, size = 64 }) {
  return (
    <span className="ep-face" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>
      <span aria-hidden="true">{initials(name)}</span>
      <Img src={imageUrl(src, size > 72 ? "medium" : "thumbnail")} alt="" />
    </span>
  );
}

/** A titled block of the event page; `id` is what the section nav links to. */
export function EpSection({ id, title, children, className = "", aside = null, quiet = false }) {
  const headingId = `${id}-title`;
  return (
    <section id={id} className={`ep-section ${className}`} aria-labelledby={headingId}>
      {/* `quiet`: the name is for screen readers only (Figma draws the organiser card without one). */}
      <div className={`ep-section-head${quiet ? " ep-section-head--quiet" : ""}`}>
        <h2 className="ep-h2" id={headingId}>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/* ---------- the poster ---------- */

/**
 * The cover an event without a poster gets: the same drawn cover its card
 * shows, so the event looks the same on the card and on its page.
 */
export function Cover({ event }) {
  return <EventCover event={coverFields(event)} />;
}

/**
 * The poster: 4:5 beside the title on a desk, a band across the top of a
 * tablet or phone. Never cropped: a poster of another shape (or the band)
 * shows it whole, on a soft blurred copy of itself (PosterImg). The
 * original: the frame is up to about 740px wide on a tablet. Not lazy: it's
 * the first thing seen. A poster that fails to load gives way to the cover
 * (the one client part, in picture.jsx). Its state (Live now, Ended,
 * Cancelled) is a pill over the title.
 */
export function Poster({ event }) {
  const src = imageUrl(event.poster, "original");
  return (
    <div className="ep-poster">
      {src ? (
        <PosterImg src={src} alt={`Poster for ${event.name}`} loading="eager" fetchPriority="high" width="800" height="1000" fallback={<Cover event={event} />} />
      ) : (
        <Cover event={event} />
      )}
    </div>
  );
}

/* ---------- registration ---------- */

/** The small line over the register card's price, from the state of registration. */
const CARD_EYEBROW = {
  open: "Registration open",
  soon: "Registration opens soon",
  full: "Sold out",
  closed: "Registration closed",
  cancelled: "Cancelled",
  ended: "Event over",
};

/**
 * Figma's cards for an event that can't be registered for now (W10.03 sold out, W10.05 closed, W10.08 cancelled):
 * {title, line, foot, next}. `next`: the "tell me" button (POST /event-alerts kind club_next, batch 5 10b).
 * The sold-out card's title, "#N" and hold time come from the event's tickets, read in the browser.
 */
/** "about one event a month" from the organiser card's `events_per_month` (batch 5, item 6); null under one every two months. */
export function cadencePhrase(perMonth) {
  if (!(perMonth > 0)) return null;
  if (perMonth >= 1.5) return `about ${Math.round(perMonth)} events a month`;
  if (perMonth >= 0.75) return "about one event a month";
  if (perMonth >= 0.5) return "about one event every two months";
  return null;
}

/** "Jan": the month of the club's next event, for the phone bar's "Next one: Jan" (Figma W10.05 390). */
/** "22 Jan" (the phone bar's "Apply by 22 Jan", Figma W10.04 390). */
const dayMonth = (iso) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(d) : null;
};

/**
 * Figma W10.04 "Needs approval": while applications are open, the card says how the club picks — "The club picks 120
 * people from applications. You’ll hear by Mon 25 Jan.", then "• 3 short questions — about 2 minutes" and "• Apply
 * alone or as a team of up to 4" (Q34: `decide_by`, `questions_count`, `team_max`; each line only when sent), "Apply",
 * and "Applications close Fri 22 Jan, 23:59." The phone's bar: the price, "Apply by 22 Jan", "Apply".
 */
export function approvalPanel(event) {
  const hear = formatDay(event.decide_by);
  const picks = event.capacity ? `The club picks ${formatCount(event.capacity)} ${event.capacity === 1 ? "person" : "people"} from applications.` : "The club reviews every application.";
  const n = event.questions_count;
  const points = [
    n ? `${n} short ${n === 1 ? "question" : "questions"} — about ${Math.max(1, Math.ceil(n / 2))} ${Math.ceil(n / 2) > 1 ? "minutes" : "minute"}` : null,
    event.team_max ? `Apply alone or as a team of up to ${event.team_max}` : null,
  ].filter(Boolean);
  const closes = formatDay(event.reg_closes_at);
  return {
    eyebrow: "Applications open",
    title: "Apply to join",
    line: hear ? `${picks} You’ll hear by ${hear}.` : picks,
    points,
    label: "Apply",
    bar: { title: formatPrice(event.has_fee, event.fee), line: dayMonth(event.reg_closes_at) ? `Apply by ${dayMonth(event.reg_closes_at)}` : null },
    foot: closes ? <p className="ep-cta-foot">{`Applications close ${closes}, ${formatTime(event.reg_closes_at)}.`}</p> : null,
  };
}

const monthOf = (iso) => (iso ? new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : null);

function panelOf(kind, event, club = null, clubNextAt = null, live = null) {
  const id = String(event.id);
  if (kind === "live" && live) {
    // Figma W10.06: "You're here? / Live room", the room's three things, walk-ins until registration shuts. The phone's
    // bar: "Live now", what is on ("Hacking until 17:00"), "Live room".
    const until = event.registration_open && !event.is_online && event.reg_closes_at ? formatTime(event.reg_closes_at) : null;
    return {
      eyebrow: "You’re here?",
      title: "Live room",
      line: "Ask questions, vote in polls and see announcements.",
      bar: { title: "Live now", line: <LiveNowLine event={live.event} agenda={live.agenda} serverNow={live.serverNow} />, own: true },
      foot: until ? <p className="ep-cta-foot">{`Not registered? Walk-ins welcome at the desk until ${until}.`}</p> : null,
    };
  }
  if (kind === "open" && event.requires_approval === true) return approvalPanel(event);
  if (kind === "open" && event.is_online) {
    // Figma W10.09 Online: "Online / Free", how the join link arrives, "Register", the time zone and the reminder. The
    // phone's bar: the price, "Online · 17:30", "Register".
    return {
      eyebrow: "Online",
      title: formatPrice(event.has_fee, event.fee),
      line: "The join link is sent in your ticket and shown here 15 minutes before it starts.",
      bar: { title: formatPrice(event.has_fee, event.fee), line: formatTime(event.starts_at) ? `Online · ${formatTime(event.starts_at)}` : "Online" },
      foot: <p className="ep-cta-foot">Times shown in India Standard Time. We’ll remind you 1 hour before.</p>,
    };
  }
  if (kind === "full") {
    return {
      title: <WaitlistTitle eventId={id} approval={event.requires_approval === true} />,
      bar: { title: "Sold out", line: <WaitlistBarLine eventId={id} approval={event.requires_approval === true} />, own: true },
      line: <WaitlistLine eventId={id} approval={event.requires_approval === true} />,
      foot: <WaitlistFoot eventId={id} approval={event.requires_approval === true} />,
    };
  }
  if (kind === "closed") {
    const day = formatDay(event.reg_closes_at);
    return {
      title: day ? `Closed on ${day}` : "Registration closed",
      line: "Already registered? Your ticket is in your email and under My tickets.",
      // The phone's bar (Figma W10.05 390): "Closed", "Next one: Jan" when the club's next event is known, "Alert me".
      bar: { title: "Closed", line: clubNextAt ? `Next one: ${monthOf(clubNextAt)}` : null },
      next: { label: "Get told about the next one", short: "Alert me", done: "We'll email you when the club posts its next event." },
      foot: club?.name && cadencePhrase(club.events_per_month) ? <p className="ep-cta-foot">{`${club.name} runs ${cadencePhrase(club.events_per_month)}.`}</p> : null,
    };
  }
  if (kind === "cancelled") {
    return {
      title: "Want the new date?",
      line: "We’ll email you when the club reschedules.",
      // The phone's bar (Figma W10.08 390): "Cancelled", "Refunds sent" once refunds went out, a ghost "New date".
      bar: { title: "Cancelled", line: event.cancellation?.refunds === "sent" ? "Refunds sent" : null },
      next: { label: "Tell me the new date", short: "New date", ghost: true, done: "We'll email you when the club sets a new date." },
    };
  }
  return null;
}

/**
 * The price and the one button, from the event's state: a card under the
 * facts on a tablet or desk; a bar fixed to the bottom of a phone (the
 * price, a line, the button).
 */
export function RegisterCard({ event, club = null, menu = null, clubNextAt = null, live = null }) {
  const state = registerState(event);
  // The club reviews every registration (registration approval): said beside the button while registration is open.
  const left = seatsLeft(event);
  const applied = appliedCount(event) !== null;
  const taken = event.capacity && left !== null ? Math.min(event.capacity, Math.max(0, event.capacity - left)) : 0;
  const showMeter = event.capacity && (state.kind === "open" || state.kind === "full");
  const cancelled = state.kind === "cancelled";
  // Figma W10.03 / .05 / .06 / .08: a sold-out, closed, live or cancelled event's card says what to do next (a title, a
  // line, one button, a foot line) instead of the price. `live`: the agenda and the server's time (W10.06).
  const panel = panelOf(state.kind, event, club, clubNextAt, live);
  // While applications are open the card itself says the club picks (W10.04); the note stays for a live event's link.
  const approval = event.requires_approval === true && state.kind === "live" && Boolean(state.also);
  const eyebrow = panel?.eyebrow || state.eyebrow || CARD_EYEBROW[state.kind] || null;
  // Figma's line over the bar while registration is open: "86 of 475 spots left · closes Sat 19 Dec" (an urgent note keeps its own line).
  // The frame writes this one "Sat 19 Dec, 18:00" (a comma: the line already has a " · ").
  const closes = state.kind === "open" && event.reg_closes_at && formatDay(event.reg_closes_at) ? `${formatDay(event.reg_closes_at)}, ${formatTime(event.reg_closes_at)}` : null;
  const spotsLine =
    // Not where the club reviews each registration, nor before anyone has registered: those keep their own words.
    showMeter && !applied && event.requires_approval !== true && peopleLine(event) && state.kind === "open" && state.tone !== "warn" && left !== null && left > 0
      ? [`${formatCount(left)} of ${formatCount(event.capacity)} ${event.capacity === 1 ? "spot" : "spots"} left`, closes && `closes ${closes}`].filter(Boolean).join(" · ")
      : null;
  const note = spotsLine ? null : state.note;
  // Figma's open card (owner, Q2 8 Dec): "Register — takes 30 seconds" and the ticket line, where registering
  // gives a ticket straight away (not where the club reviews each registration first).
  const quick = state.kind === "open" && event.requires_approval !== true && !panel;
  const card = (
    <div className={`ep-cta ep-cta--${state.kind}${panel ? " ep-cta--panel" : ""}`} role="region" aria-label="Registration">
      {eyebrow ? <p className={`ep-cta-eyebrow${state.kind === "live" && !panel?.eyebrow ? " is-live" : ""}`}>{eyebrow}</p> : null}
      <div className="ep-cta-row">
        <div className="ep-cta-info">
          {panel ? (
            <>
              <p className="ep-cta-price ep-cta-title">
                {panel.bar ? (
                  <>
                    <span className="ep-cta-long">{panel.title}</span>
                    <span className="ep-cta-short">{panel.bar.title}</span>
                  </>
                ) : (
                  panel.title
                )}
              </p>
              <p className="ep-cta-note ep-cta-line">{panel.line}</p>
              {panel.points?.length ? (
                <ul className="ep-cta-points">
                  {panel.points.map((x) => (
                    <li key={x}>{`• ${x}`}</li>
                  ))}
                </ul>
              ) : null}
              {panel.bar?.own ? panel.bar.line : panel.bar?.line ? <p className="ep-cta-note ep-cta-note--bar">{panel.bar.line}</p> : null}
            </>
          ) : (
            <>
              <p className="ep-cta-price">{cancelled ? "Cancelled" : formatPrice(event.has_fee, event.fee)}</p>
              {note ? <p className={`ep-cta-note${state.tone === "warn" ? " is-warn" : ""}`}>{note}</p> : null}
            </>
          )}
          {/* The phone's bar has no meter: Figma's short line under the price instead. */}
          {spotsLine ? <p className="ep-cta-note ep-cta-note--bar">{`${formatCount(left)} ${left === 1 ? "spot" : "spots"} left`}</p> : null}
        </div>
        {showMeter && !panel ? (
          <div className={`ep-meter${applied ? " ep-meter--applied" : ""}`}>
            {/* Where the club reviews registrations it decides who gets in: how many applied, and no bar of seats. */}
            {applied ? null : (
              <span className="ep-meter-bar" role="img" aria-label={`${formatCount(taken)} of ${formatCount(event.capacity)} seats taken`}>
                <span style={{ width: `${Math.round((taken / event.capacity) * 100)}%` }} />
              </span>
            )}
            <span className="ep-meter-text">
              {spotsLine || (
                <>
                  {peopleLine(event) || nobodyGoingLine(event, club)}
                  {left !== null && left > 0 ? ` · ${formatCount(left)} ${left === 1 ? "seat" : "seats"} left` : ""}
                </>
              )}
            </span>
          </div>
        ) : null}
        {menu}
        <div className="ep-cta-go">
          {/* The button, the same for everyone in the HTML; signed in, it becomes Finish payment or the ticket (a client island). */}
          <RegisterGo
            eventId={String(event.id)}
            state={{
              kind: state.kind,
              label:
                state.kind === "live" && panel ? (
                  <>
                    <span className="ep-cta-long">Open live room</span>
                    <span className="ep-cta-short">Live room</span>
                  </>
                ) : (
                  panel?.label || state.label
                ),
              more: quick ? " — takes 30 seconds" : null,
              href: state.href || null,
              // At the venue, walk-ins register at the desk (the live card's foot); online, the link stays.
              also: state.also && !(state.kind === "live" && panel?.foot) ? { label: state.also.label, href: state.also.href } : null,
              next: panel?.next || null,
            }}
            approval={event.requires_approval === true}
            eventName={event.name || null}
            clubName={club?.name || null}
          />
        </div>
      </div>
      {quick ? <p className="ep-cta-ticket">You&rsquo;ll get a QR ticket by email and in the app.</p> : null}
      {approval ? (
        <p className="ep-cta-approval">
          <EpIcon name="check" size={14} />
          <span>{approvalNote(club)}</span>
        </p>
      ) : null}
      {panel?.foot || null}
      {cancelled && !panel ? <p className="ep-cta-refund">Anyone who paid online is being refunded in full.</p> : null}
    </div>
  );
  // Figma W10.02: an open event selling several tickets chooses one in the card (read in the browser; this card until then).
  return state.kind === "open" && state.href && !(panel && event.requires_approval === true) ? (
    <TicketChoice event={event} registerHref={state.href}>
      {card}
    </TicketChoice>
  ) : (
    card
  );
}

/**
 * A cancelled event, said in a band across the top of its page: that it is
 * off, the club's reason, and what happens to the money. The page stays up
 * (its link is in emails and on posters), but nothing on it can be
 * registered or paid.
 */
export function CancelledNotice({ event }) {
  if (event.status !== "cancelled") return null;
  const c = event.cancellation || {};
  return (
    <div className="ep-band ep-band--cancelled ep-cancelled" role="note" aria-label="This event was cancelled">
      <div className="ep-band-text">
        {/* Figma W10.08: "Cancelled by the club on Tue 15 Dec", the club's reason in quotes, and the refunds. */}
        <p className="ep-cancelled-title ep-band-title">{formatDay(c.cancelled_at) ? `Cancelled by the club on ${formatDay(c.cancelled_at)}` : CANCELLED_TITLE}</p>
        <p className="ep-cancelled-text">
          {c.reason ? `“${c.reason}” ` : null}
          {event.has_fee
            ? `Refunds${event.fee ? ` of ${formatPrice(true, event.fee)}` : ""} are on their way to everyone (3–5 working days).`
            : c.reason
              ? null
              : `${cancelledLine(c)}. Tickets for it are no longer valid.`}
        </p>
      </div>
    </div>
  );
}

/** An event that is over, said in a band across the top: the page stays up, with everything it had. */
export function EndedNotice({ when }) {
  return (
    <div className="ep-band ep-band--ended" role="note" aria-label="This event has ended">
      <div className="ep-band-text">
        <p className="ep-band-title">{when ? `This event has ended — ${when}` : "This event has ended"}</p>
      </div>
    </div>
  );
}

/* ---------- sections ---------- */

const hostIcon = (url) => {
  const host = (() => {
    try {
      return new URL(url).host.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  if (/(^|\.)linkedin\.com$/.test(host)) return ["linkedin", "LinkedIn"];
  if (/(^|\.)(x|twitter)\.com$/.test(host)) return ["x", "X"];
  if (/(^|\.)instagram\.com$/.test(host)) return ["instagram", "Instagram"];
  if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(host)) return ["youtube", "YouTube"];
  return ["globe", "their website"];
};

export function Speakers({ speakers }) {
  return (
    <EpSection id="speakers" title="Speakers">
      <ul className="ep-speakers">
        {speakers.map((s, i) => {
          const link = safeHref(s.link);
          const [icon, label] = link ? hostIcon(link) : [];
          return (
            <li key={s.id ?? `${s.name}-${i}`} className="ep-speaker">
              <Face name={s.name} src={s.photo} size={72} />
              <div className="ep-speaker-body">
                <div className="ep-speaker-head">
                  <div>
                    {/* With a profile (feature-register/speakers-contract.md), the name opens the speaker's own page. */}
                    <h3 className="ep-speaker-name">
                      {s.profile_slug ? (
                        <Link className="ep-speaker-link" to={speakerPagePath(s.profile_slug)}>
                          {s.name}
                        </Link>
                      ) : (
                        s.name
                      )}
                    </h3>
                    {s.designation ? <p className="ep-speaker-role">{s.designation}</p> : null}
                    {s.talk_title ? <p className="ep-speaker-talk">&ldquo;{s.talk_title}&rdquo;</p> : null}
                  </div>
                  {link && !link.startsWith("mailto:") ? (
                    <a className="ep-iconlink" href={link} target="_blank" rel="noopener noreferrer" aria-label={`${s.name} on ${label}`}>
                      <EpIcon name={icon === "globe" ? "link" : icon} size={17} />
                    </a>
                  ) : null}
                </div>
                {s.bio ? <p className="ep-speaker-bio">{s.bio}</p> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </EpSection>
  );
}

/**
 * The event's own sponsors, or its partners: square tiles, each with the
 * logo on white (LogoImg: a square one fills the tile, any other shape is
 * whole with room, never cropped; the initials while it loads or without
 * one), the name, and the label under it. A tile with a link opens it in a new tab;
 * a sponsor's is marked `sponsored`, as search engines ask of paid links.
 */
export function Backers({ kind, items }) {
  const sponsors = kind === "sponsor";
  const title = sponsors ? (items.length === 1 ? "Sponsor" : "Sponsors") : items.length === 1 ? "Partner" : "Partners";
  return (
    <EpSection id={sponsors ? "sponsors" : "partners"} title={title}>
      <ul className="ep-backers">
        {items.map((b, i) => {
          const href = b.link ? safeHref(b.link) : null;
          const body = (
            <>
              <span className="ep-backer-logo">
                <span aria-hidden="true">{initials(b.name)}</span>
                <LogoImg src={b.logo} alt="" />
              </span>
              <span className="ep-backer-name">{b.name}</span>
              {b.label ? <span className="ep-backer-label">{b.label}</span> : null}
            </>
          );
          return (
            <li key={b.id ?? `${b.name}-${i}`}>
              {href && href.startsWith("https:") ? (
                <a className="ep-backer ep-backer--link" href={href} target="_blank" rel={sponsors ? "sponsored noopener noreferrer" : "noopener noreferrer"} aria-label={`${b.name}${b.label ? `, ${b.label}` : ""} (opens in a new tab)`}>
                  {body}
                </a>
              ) : (
                <div className="ep-backer">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </EpSection>
  );
}

/**
 * Who organises it: a card for the club, then one for each club co-hosting
 * it, each with the way to the club's page (where it can be followed).
 */
export function Organisers({ hosts, club, anchor = null }) {
  // `anchor`: another tab's target held at this section's top (an online event's Venue tab, Figma W10.09).
  return (
    <EpSection id="organiser" title={hosts.length === 1 ? "Organiser" : "Organisers"} quiet aside={anchor ? <span id={anchor} /> : null}>
      <ul className="ep-orgs">
        {hosts.map((h, i) => {
          // In full, as Figma's card says it ("1,240 followers").
          const followers = i === 0 && club?.followers > 0 ? `${club.followers.toLocaleString("en-IN")} ${club.followers === 1 ? "follower" : "followers"}` : null;
          // "9 events" (batch 5 `club.events_count`, waits on deploy): public events run or coming.
          const events = i === 0 && club?.events_count > 0 ? `${club.events_count.toLocaleString("en-IN")} ${club.events_count === 1 ? "event" : "events"}` : null;
          const own = i === 0 && club;
          return (
            <li key={h.slug || h.id || i} className="ep-org">
              <Avatar name={h.name} src={h.logo} size={40} />
              <div className="ep-org-text">
                <p className="ep-org-name">
                  {h.slug ? (
                    <Link className="ep-org-namelink" to={clubPagePath(h)}>
                      {h.name}
                    </Link>
                  ) : (
                    h.name
                  )}
                </p>
                <p className="ep-org-meta">{[i === 0 ? "Organiser" : "Co-host", events, followers].filter(Boolean).join(" · ")}</p>
              </div>
              {/* Figma W10: the host's card has Follow and "Message the club"; a co-host's links to its page. */}
              {own ? (
                <OrganiserActions club={club} />
              ) : h.slug ? (
                <Link className="dc-btn dc-btn--ghost dc-btn--sm ep-org-go" to={clubPagePath(h)} aria-label={`About ${h.name}`}>
                  About the club
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </EpSection>
  );
}

const PERSON_LINKS = [
  ["instagram", "Instagram", "instagram"],
  ["linkedin", "LinkedIn", "linkedin"],
  ["x", "X", "x"],
  ["website", "their website", "globe"],
];

export function Team({ team, source, club }) {
  const title = source === "event" ? "Organising team" : `Hosted by ${club?.name || "the club"}`;
  return (
    <EpSection
      id="team"
      title={title}
      aside={
        source === "club" && club?.slug ? (
          <Link className="dc-seeall" to={`/clubs/${encodeURIComponent(club.slug)}`}>
            About the club <Icon name="arrowRight" size={16} />
          </Link>
        ) : null
      }
    >
      <ul className="ep-team">
        {team.map((p, i) => {
          const links = PERSON_LINKS.map(([k, label, icon]) => [k, label, icon, safeHref(p.links?.[k])]).filter(([, , , url]) => url && !url.startsWith("mailto:"));
          return (
            <li key={`${p.name}-${i}`} className="ep-person">
              <Face name={p.name} src={p.photo} size={64} />
              <div className="ep-person-body">
                <p className="ep-person-name">{p.name}</p>
                {p.role ? <p className="ep-person-role">{p.role}</p> : null}
                {links.length ? (
                  <p className="ep-person-links">
                    {links.map(([k, label, icon, url]) => (
                      <a key={k} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on ${label}`}>
                        <Icon name={icon} size={15} />
                      </a>
                    ))}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </EpSection>
  );
}

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function Prizes({ amount }) {
  return (
    <EpSection id="prizes" title="Prizes">
      <div className="ep-prize">
        <span className="ep-prize-icon">
          <EpIcon name="trophy" size={28} />
        </span>
        <div>
          <p className="ep-prize-amount">₹{rupees.format(amount)}</p>
          <p className="ep-prize-label">in prizes to be won</p>
        </div>
      </div>
    </EpSection>
  );
}

/** Where to go: a map and directions for a venue, the ticket for an online event. */
export function Venue({ event }) {
  if (event.is_online) {
    // Figma W10.09 draws no section for an online event (the facts and the card say how to join); the Venue tab lands
    // on the organiser card (Organisers `anchor`).
    return null;
  }
  const hasPoint = event.lat !== null && event.lng !== null;
  const directions =
    safeHref(event.location_link) ||
    (hasPoint
      ? `https://www.google.com/maps/dir/?api=1&destination=${event.lat},${event.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location_name || "")}`);
  // Figma's Map Placeholder: a static map tile that links to directions (the pin, or the venue's name when there's no pin).
  const where = hasPoint ? `${event.lat},${event.lng}` : event.location_name ? encodeURIComponent(event.location_name) : null;
  return (
    <EpSection id="venue" title="Venue">
      {where ? (
        <div className="ep-map">
          <iframe title={`Map of ${event.location_name || "the venue"}`} src={`https://www.google.com/maps?q=${where}&z=15&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" tabIndex={-1} />
          <a className="ep-map-go" href={directions} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${event.location_name || "the venue"}`} />
        </div>
      ) : null}
      {/* Figma W10: the full address and the getting-there note under the map (batch 5, waits on deploy); an older API
          sends neither, and the venue's name stands there as before. */}
      <p className="ep-venue-line">
        {[event.venue_address || event.location_name || "Venue to be announced", event.venue_notes].filter(Boolean).join(" · ")}
      </p>
    </EpSection>
  );
}

export function Contact({ contact }) {
  const tel = contact.phone ? contact.phone.replace(/[^\d+]/g, "") : "";
  return (
    <EpSection id="contact" title="Questions?">
      <div className="ep-contact">
        <p className="ep-contact-lede">{contact.name ? `Reach ${contact.name}, who is organising this event.` : "Reach the organisers directly."}</p>
        <div className="ep-contact-links">
          {contact.email ? (
            <a className="ep-contact-link" href={`mailto:${contact.email}`}>
              <Icon name="mail" size={18} />
              <span>{contact.email}</span>
            </a>
          ) : null}
          {tel ? (
            <a className="ep-contact-link" href={`tel:${tel}`}>
              <Icon name="phone" size={18} />
              <span>{contact.phone}</span>
            </a>
          ) : null}
        </div>
      </div>
    </EpSection>
  );
}

/**
 * "Share this event": the attendees' share row (X, LinkedIn, Facebook,
 * WhatsApp, Copy link), each with the club's words and its own tracking
 * link (src/utils/share.js; read on the server with the page,
 * src/server/share.js). Each opens the platform's own share page in a new
 * tab; Copy link copies that link. Nothing at all without a row (an API
 * without it, or a cancelled event).
 */
export function ShareRow({ row }) {
  if (!row || !row.length) return null;
  return (
    <section className="ep-share" aria-labelledby="ep-share-title">
      <h2 id="ep-share-title" className="ep-share-title">
        Share this event
      </h2>
      <ul className="ep-share-list">
        {row.map((r) => (
          <li key={r.platform}>
            {r.platform === "copy" ? (
              <CopyLinkButton url={r.url} />
            ) : (
              <a className="ep-sharebtn" href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${r.label} (opens in a new tab)`} data-platform={r.platform}>
                <Icon name={r.platform} size={17} />
                <span>{r.label}</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The event's FAQ (batch 5 `faq`, waits on deploy): each question opens its answer. Figma W10 draws the FAQ tab; no
 * frame draws the section itself, so it follows the page's other quiet sections (EpSection) and its rows (the agenda's
 * rule between rows).
 */
export function Faq({ items }) {
  return (
    <EpSection id="faq" title="FAQ">
      <div className="ep-faq">
        {items.map((f) => (
          <details key={f.id} className="ep-faq-item">
            <summary className="ep-faq-q">
              <span>{f.question}</span>
              <Icon name="chevronDown" size={16} />
            </summary>
            <RichText text={f.answer} className="ep-faq-a" />
          </details>
        ))}
      </div>
    </EpSection>
  );
}
