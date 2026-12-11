/**
 * An online event's join link for its ticket holder (backend batch 17 §8):
 *
 *   GET /api/v1/events/tickets/{ticket}/join   signed in as the holder, or `?s=` (the ticket link's signature)
 *   → {online: false} | {online: true, platform, opens_at, ends_at, status, join_url}
 *
 * `status`: open (join_url is the link, from 15 minutes before the start to the end), not_yet, ended,
 * no_link (the club set none), unavailable (revoked, removed, unpaid, or the event cancelled). The same object
 * comes as `online_join` on GET /events/tickets/{ticket} for the signed-in holder. Pure.
 */

export const JOIN_STATUSES = new Set(["open", "not_yet", "ended", "no_link", "unavailable"]);

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
const iso = (v) => {
  const s = str(v);
  return s && Number.isFinite(Date.parse(s)) ? s : null;
};

/** Only a web address a person can open: https (or http), never javascript: or anything else. */
export function safeJoinUrl(v) {
  const s = str(v);
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** The answer as the page reads it, or null when it isn't one (or the event isn't online). */
export function parseOnlineJoin(d) {
  const o = obj(d);
  if (!o || o.online !== true) return null;
  const status = JOIN_STATUSES.has(o.status) ? o.status : "unavailable";
  const url = status === "open" ? safeJoinUrl(o.join_url) : null;
  return {
    platform: str(o.platform),
    opensAt: iso(o.opens_at),
    endsAt: iso(o.ends_at),
    // An "open" answer without a usable link reads as the club having set none.
    status: status === "open" && !url ? "no_link" : status,
    joinUrl: url,
  };
}

/** The ticket link's signature (`?s=`), when the address carries one that looks like one. */
export function signatureOf(search) {
  try {
    const s = new URLSearchParams(search || "").get("s");
    return s && /^[A-Za-z0-9._~-]{8,600}$/.test(s) ? s : null;
  } catch {
    return null;
  }
}
