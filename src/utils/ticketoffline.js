/**
 * The ticket kept on this device so it opens with no network (owner, 11 Dec: the "Works offline" pill is made
 * true). Only the holder's own tickets the page has loaded, only what the drawn ticket shows (the QR is the
 * ticket's id), in this browser's storage; dropped two days after the event, and all of it on sign-out
 * (auth/session.js clearSession), with the service worker's page cache (public/ticket-sw.js).
 */

const PREFIX = "moa.ticket.offline.";
export const OFFLINE_CACHE = "moa-tickets-v1";
const KEEP_AFTER_MS = 2 * 24 * 3600 * 1000;

const store = () => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o && o[k] !== undefined).map((k) => [k, o[k]]));

/** What the drawn ticket needs, and nothing more. */
export function offlineCopy(t) {
  if (!t || typeof t !== "object" || !t.ticket_id) return null;
  return {
    ...pick(t, ["ticket_id", "is_paid", "actual_amount", "paid_amount", "ticket_label", "ticket_type_name", "ticket_revoked"]),
    user: { full_name: t.user?.full_name || null },
    event: pick(t.event, ["id", "name", "slug", "event_datetime", "duration", "is_online", "location_name", "location_link", "has_fee", "status"]),
  };
}

function over(copy, now) {
  const start = Date.parse(copy?.event?.event_datetime || "");
  if (!Number.isFinite(start)) return false;
  const hours = Number(copy.event.duration) > 0 ? Number(copy.event.duration) : 24;
  return start + hours * 3600 * 1000 + KEEP_AFTER_MS < now;
}

export function saveOfflineTicket(ticketid, ticket, now = Date.now()) {
  const s = store();
  const copy = offlineCopy(ticket);
  if (!s || !copy || String(copy.ticket_id) !== String(ticketid) || copy.ticket_revoked) return;
  try {
    s.setItem(PREFIX + ticketid, JSON.stringify({ saved_at: now, ticket: copy }));
  } catch {
    /* storage full or refused: the page still works online */
  }
  pruneOfflineTickets(now);
}

export function loadOfflineTicket(ticketid, now = Date.now()) {
  const s = store();
  if (!s) return null;
  try {
    const kept = JSON.parse(s.getItem(PREFIX + ticketid) || "null");
    if (!kept?.ticket || String(kept.ticket.ticket_id) !== String(ticketid) || over(kept.ticket, now)) return null;
    return kept;
  } catch {
    return null;
  }
}

export function pruneOfflineTickets(now = Date.now()) {
  const s = store();
  if (!s) return;
  try {
    for (let i = s.length - 1; i >= 0; i -= 1) {
      const k = s.key(i);
      if (!k?.startsWith(PREFIX)) continue;
      let kept = null;
      try {
        kept = JSON.parse(s.getItem(k) || "null");
      } catch {
        /* unreadable: dropped */
      }
      if (!kept?.ticket || over(kept.ticket, now)) s.removeItem(k);
    }
  } catch {
    /* storage unreadable */
  }
}

/** Sign-out: every kept ticket, and the offline page cache. */
export function clearOfflineTickets() {
  const s = store();
  if (s) {
    try {
      for (let i = s.length - 1; i >= 0; i -= 1) {
        const k = s.key(i);
        if (k?.startsWith(PREFIX)) s.removeItem(k);
      }
    } catch {
      /* storage unreadable */
    }
  }
  try {
    if (typeof caches !== "undefined") caches.delete(OFFLINE_CACHE).catch(() => {});
  } catch {
    /* no Cache API */
  }
}

/** The ticket pages' service worker, in a production build only (dev's hot reload must never be cached). */
export function registerTicketWorker() {
  // A dev server registers it only when asked (NEXT_PUBLIC_TICKET_SW=1: the offline check in e2e/tools/offline.mjs).
  if (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_TICKET_SW !== "1") return;
  try {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/ticket-sw.js", { scope: "/tickets/" }).catch(() => {});
  } catch {
    /* not supported */
  }
}
