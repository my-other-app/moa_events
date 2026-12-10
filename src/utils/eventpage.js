import { SITE_URL } from "@/config";
import { cancelledLine } from "./cancelled";
import { TZ, formatCount, formatDate, formatTime, formatWhen } from "./format";

/**
 * What the event page works out from the event: its addresses, when it
 * runs in words, and what the register button can do right now. Every
 * time is India time, the way the clubs set them.
 */

const valid = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** The event's name in addresses: its slug, or its id while it has none. */
export const eventRef = (event) => (event?.slug ? event.slug : event?.id !== null && event?.id !== undefined ? String(event.id) : "");

/** "/events/hack-night-04", or a page under it: "/events/hack-night-04/register". */
export const eventPath = (event, sub = "") => `/events/${encodeURIComponent(eventRef(event))}${sub ? `/${sub}` : ""}`;

/** The canonical address, the one to share: always on the site's own domain. */
export const eventUrl = (event) => (event?.slug || !event?.url ? `${SITE_URL}${eventPath(event)}` : event.url);

/** When it ends: the end it was given, or the start plus its length; null when neither is known. */
export function eventEnd(event) {
  const start = valid(event?.starts_at);
  const end = valid(event?.ends_at);
  if (end && (!start || end > start)) return end;
  const hours = Number(event?.duration_hours);
  if (start && Number.isFinite(hours) && hours > 0) return new Date(start.getTime() + hours * 3600 * 1000);
  return null;
}

const fmt = (options) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...options });
const tileFmt = fmt({ month: "short", day: "numeric" });
const shortFmt = fmt({ weekday: "short", day: "numeric", month: "short" });
const dateOnlyFmt = fmt({ day: "numeric", month: "short" });
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const yearFmt = fmt({ year: "numeric" });

const part = (parts, type) => parts.find((p) => p.type === type)?.value || "";

/** The calendar tile beside the date: {month: "OCT", day: "18"}; null without a date. */
export function dateTile(iso) {
  const d = valid(iso);
  if (!d) return null;
  const p = tileFmt.formatToParts(d);
  return { month: part(p, "month").replace(".", "").slice(0, 3).toUpperCase(), day: part(p, "day") };
}

const shortDay = (d) => {
  const p = shortFmt.formatToParts(d);
  return `${part(p, "weekday")} ${part(p, "day")} ${part(p, "month")}`;
};

/**
 * The when line beside the calendar tile, in the frames' format (owner, Q8):
 *   Sun 20 Dec 2026 · 09:00–18:00 IST
 * or, over more than a day:
 *   Sat 18 Oct – Sun 19 Oct · Starts 09:00 · ends 18:00 IST
 */
export function scheduleLines(event) {
  const start = valid(event?.starts_at);
  if (!start) return null;
  const end = eventEnd(event);
  if (end && dayKeyFmt.format(end) !== dayKeyFmt.format(start)) {
    // Figma W10.04: "Sat 30 Jan – Sun 31 Jan 2027 · starts 09:00 IST"; a night over midnight keeps its end time.
    return { day: `${shortDay(start)} – ${shortDay(end)} ${yearFmt.format(end)}`, time: end - start < 86400000 ? `starts ${formatTime(start.toISOString())} · ends ${formatTime(end.toISOString())} IST` : `starts ${formatTime(start.toISOString())} IST` };
  }
  const time = end ? `${formatTime(start.toISOString())}–${formatTime(end.toISOString())} IST` : `${formatTime(start.toISOString())} IST`;
  // Figma W10.06: a one-day event that is on now is "Today · 09:00–18:00 IST".
  if (event.status === "live") return { day: "Today", time };
  return { day: `${shortDay(start)} ${yearFmt.format(start)}`, time };
}

/**
 * What is on now from the agenda (Figma W10.06, "Hacking until 17:00"): the last row that has started, with the time
 * it runs until (its end, else the next row's start, else the event's end). Null outside the event.
 */
export function agendaNow(items, event, now = Date.now()) {
  const start = valid(event?.starts_at);
  const end = eventEnd(event);
  if (!start || now < start.getTime() || (end && now >= end.getTime())) return null;
  const rows = (items || []).filter((i) => valid(i.starts_at)).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  let on = null;
  for (const i of rows) if (Date.parse(i.starts_at) <= now) on = i;
  if (!on) return null;
  const later = rows.find((i) => Date.parse(i.starts_at) > Date.parse(on.starts_at));
  const until = valid(on.ends_at) || (later ? valid(later.starts_at) : null) || end;
  if (until && now >= until.getTime()) return null;
  return { item: on, until: until ? formatTime(until.toISOString()) : null };
}

/** "Hacking until 17:00", or null. */
export function agendaNowLine(on) {
  if (!on) return null;
  return on.until ? `${on.item.title} until ${on.until}` : on.item.title;
}

/** "Sat 18 Oct · 18:00", with the year when it isn't this one. */
export function whenLine(iso, now = new Date()) {
  const d = valid(iso);
  if (!d) return "";
  const year = yearFmt.format(d);
  return year === yearFmt.format(now) ? formatWhen(iso) : `${formatWhen(iso)} · ${year}`;
}

/** "18 Oct". */
export const shortDate = (iso) => {
  const d = valid(iso);
  return d ? dateOnlyFmt.format(d) : "";
};

/**
 * On an event that reviews registrations, how many applied: every
 * registration ever made for it, whatever became of it, so it never drops
 * (`applied_count`, from newer APIs). Null on any other event, and from an
 * older API: the event then reads exactly as before ("34 going", seats left).
 */
export const appliedCount = (event) => (event?.requires_approval === true && Number.isInteger(event.applied_count) ? event.applied_count : null);

/**
 * How many people, for a card, the facts and the seat meter: "108 applied"
 * on an event that reviews registrations, else "34 going"; null when nobody
 * has yet.
 */
export function peopleLine(event) {
  const applied = appliedCount(event);
  const n = applied ?? Math.max(0, Number(event?.going) || 0);
  if (n <= 0) return null;
  return `${formatCount(n)} ${applied !== null ? "applied" : "going"}`;
}

/**
 * Seats still free, when the event has a limit; null when it doesn't (or
 * nobody said), and on an event that reviews registrations: the club decides
 * who gets in, so its page and cards say how many applied, never what is left.
 */
export function seatsLeft(event) {
  if (!event?.capacity || appliedCount(event) !== null) return null;
  if (event.seats_left !== null && event.seats_left !== undefined) return Math.max(0, event.seats_left);
  return Math.max(0, event.capacity - (event.going || 0));
}

const LOW_SEATS = 10;

/**
 * What the register button says and does, from the event's status and
 * whether registration is open. Exactly one of these:
 *
 *   open    "Register"                       → the form (the same word when the
 *                                            club reviews every registration)
 *   soon    "Registration opens 18 Oct"      (disabled)
 *   closed  "Registration closed"            (disabled)
 *   full    "Event full"                     (disabled)
 *   live    "Join the live room", headed "Happening now"
 *   ended   "This event has ended"           (disabled)
 *   cancelled  "Event cancelled"             (disabled; the club called it off)
 *
 * `note` is the line under the price; `tone: "warn"` when it is urgent.
 */
export function registerState(event, now = Date.now()) {
  const register = eventPath(event, "register");
  // An event that reviews registrations (registration approval) says "Register" too: people register, the club reviews.
  const go = "Register";
  const left = seatsLeft(event);
  if (event.status === "cancelled") {
    return { kind: "cancelled", label: "Event cancelled", note: cancelledLine(event.cancellation) };
  }
  if (event.status === "ended") {
    const when = formatDate(event.ends_at || event.starts_at);
    return { kind: "ended", label: "This event has ended", note: when ? `Ended ${when}` : null };
  }
  if (event.status === "live") {
    return {
      kind: "live",
      label: "Join the live room",
      href: eventPath(event, "live"),
      eyebrow: "Happening now",
      note: "Polls, questions and the quiz are in the live room.",
      also: event.registration_open ? { label: go, href: register } : null,
    };
  }
  if (event.status === "full" || (left === 0 && event.registration_open)) {
    return { kind: "full", label: "Event full", note: event.capacity ? `All ${event.capacity} seats are taken.` : "Every seat is taken." };
  }
  if (event.registration_open) {
    const closes = formatWhen(event.reg_closes_at);
    if (left !== null && left <= LOW_SEATS) {
      return { kind: "open", label: go, href: register, note: `Only ${left} ${left === 1 ? "seat" : "seats"} left`, tone: "warn" };
    }
    if (event.status === "closing_soon") {
      return { kind: "open", label: go, href: register, note: closes ? `Closing soon · closes ${closes}` : "Registration closes soon", tone: "warn" };
    }
    return { kind: "open", label: go, href: register, note: closes ? `Registration closes ${closes}` : null };
  }
  const opens = valid(event.reg_opens_at);
  if (opens && opens.getTime() > now) {
    return { kind: "soon", label: `Registration opens ${shortDate(event.reg_opens_at)}`, note: `Opens ${formatWhen(event.reg_opens_at)} IST` };
  }
  return { kind: "closed", label: "Registration closed", note: "Registration has closed." };
}

/** A short plain-text description for tags and previews: the first lines of the about, on one line. */
export function summary(text, max = 155) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:!?-]+$/, "")}…`;
}
