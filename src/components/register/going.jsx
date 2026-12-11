"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { eventsApi } from "@/api/events";
import { useAuth } from "@/auth/context";
import { myRegistration } from "@/utils/register";
import { CalendarButton } from "../discover/eventislands";

/* ---------- the reader's own registration, read once per page ---------- */

// GET /events/info/{id} for whoever is signed in, shared by the card, the pills and the button: the parts that mount
// together share one request (kept only while it runs, so a later visit reads it afresh).
const reads = new Map();
const listeners = new Set();

function readMine(key, eventId) {
  if (!reads.has(key)) {
    const p = Promise.resolve(eventsApi.fetchEvent(String(eventId)))
      .then((info) => myRegistration(info))
      .catch(() => null);
    reads.set(key, p);
    p.finally(() => reads.get(key) === p && reads.delete(key));
  }
  return reads.get(key);
}

/**
 * The signed-in reader's registration for this event (myRegistration's shape), or null: signed out, not read yet,
 * or `enabled` false. `look` > 0 reads it again (after paying) and tells the page's other readers.
 */
export function useMine(eventId, { enabled = true, look = 0 } = {}) {
  const auth = useAuth();
  const signedIn = auth.ready && auth.status === "signed-in";
  const who = signedIn ? auth.user?.email || "account" : "";
  const key = who && enabled ? `${who}|${eventId}` : "";
  const [mine, setMine] = useState(null);
  useEffect(() => {
    if (!key) return undefined;
    const hear = (k, m) => k === key && setMine(m);
    listeners.add(hear);
    return () => listeners.delete(hear);
  }, [key]);
  useEffect(() => {
    if (!key) {
      setMine(null);
      return undefined;
    }
    let alive = true;
    readMine(key, eventId).then((m) => {
      if (!alive) return;
      setMine(m);
      // Read again after paying: the card and the pills hear it too.
      if (look > 0) listeners.forEach((f) => f(key, m));
    });
    return () => {
      alive = false;
    };
  }, [key, eventId, look]);
  return mine;
}

/** Holding a ticket for an event still to come: the page becomes "You're going" (Figma W10.10). */
const UPCOMING = new Set(["open", "full", "closed", "soon"]);
export function goingTicket(mine, kind) {
  if (!mine || !UPCOMING.has(kind) || !mine.ticketId) return null;
  return mine.state === "registered" || mine.state === "unknown" ? mine.ticketId : null;
}

/* ---------- Figma W10.10: the page of someone holding a ticket ---------- */

/** The pills over the title: "You're going", then the event's type (the server's own pills until then). */
export function GoingChips({ eventId, kind, category = null, children }) {
  const ticket = goingTicket(useMine(eventId, { enabled: UPCOMING.has(kind) }), kind);
  if (!ticket) return children;
  return (
    <p className="ep-chips">
      <span className="ep-chip ep-chip--free ep-chip--going">You&rsquo;re going</span>
      {category ? <span className="ep-chip ep-chip--cat">{category}</span> : null}
    </p>
  );
}

/** Where the QR is shown at the door: the event's `entry_point` ("Gate 2"), else the entrance. */
const entryOf = (entry) => (typeof entry === "string" && entry.trim() ? entry.trim() : "the entrance");

/**
 * The register card, once the reader holds a ticket (Figma W10.10): the ticket's number, where to show it, its QR
 * (what the door scans), Add to calendar / Bring a friend / Transfer / Cancel, and Open ticket. On a phone the bar:
 * "You're going", the day and time, Open ticket. `children` is the card the server drew, shown until then.
 */
export function GoingCard({ eventId, kind, event, url, when = "", entry = null, children }) {
  const mine = useMine(eventId, { enabled: UPCOMING.has(kind) });
  const ticket = goingTicket(mine, kind);
  if (!ticket) return children;
  // The door (BATCH25 `entry_point`): the event page's, else the one /events/info sends.
  const door = entry || mine?.entryPoint || null;
  const id = encodeURIComponent(ticket);
  const path = `/tickets/${id}`;
  return (
    <div className="ep-cta ep-cta--going" role="region" aria-label="Your ticket">
      <p className="ep-cta-eyebrow">You&rsquo;re going</p>
      <div className="ep-cta-row">
        <div className="ep-cta-info">
          <p className="ep-cta-price ep-going-title">
            <span className="ep-cta-long">{`Ticket #${ticket}`}</span>
            <span className="ep-cta-short">You&rsquo;re going</span>
          </p>
          {when ? <p className="ep-cta-note ep-cta-note--bar">{when}</p> : null}
          <p className="ep-cta-note ep-going-note">{`Show the QR at ${entryOf(door)}. It works offline once opened.`}</p>
          <Link className="ep-going-qr" href={path} aria-label={`Open ticket ${ticket}`}>
            <QRCodeSVG value={ticket} size={96} level="M" includeMargin={false} bgColor="#ffffff" fgColor="#15181a" />
          </Link>
          <div className="ep-going-acts">
            <CalendarButton event={event} url={url} />
            <Link className="ep-action" href={`/posters/${id}`}>
              Bring a friend
            </Link>
            <Link className="ep-action" href={`${path}/transfer`}>
              Transfer
            </Link>
            <Link className="ep-action" href={`${path}/cancel`}>
              Cancel
            </Link>
          </div>
        </div>
        <div className="ep-cta-go">
          <Link className="dc-btn ep-cta-btn" href={path}>
            Open ticket
          </Link>
        </div>
      </div>
      <p className="ep-going-sub">Need to change something? Your ticket page has every option.</p>
    </div>
  );
}
