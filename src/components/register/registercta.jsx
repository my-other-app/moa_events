"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { eventsApi } from "@/api/events";
import { useAuth } from "@/auth/context";
import { myRegistration } from "@/utils/register";
import { lastRequestNote, payButton, payLine, statusWord } from "@/utils/requests";
import { liveEntries, waitlistNumbers, waitlistTypes } from "@/utils/ticketing";
import { discoverApi } from "@/api/discover";
import { askToJoin } from "./eventtickets";
import { FinishPaymentButton } from "./finishpayment";
import { ticketQuery, useEventTicketing, useTicketLink } from "./tickets";

/**
 * The event page's register button (inside its server-rendered register
 * card), made personal once the browser knows who is reading. The page is
 * the same HTML for everyone, so the first paint is always the button the
 * server drew from the event's state (`state`: registerState's kind, label,
 * href and `also`). Then, signed in:
 *
 *   waiting for payment   Finish payment, right here (no form; past the
 *                         deadline too, until the event ends)
 *   registered            View your ticket (on a live event, the live room
 *                         stays first and the ticket is the second link)
 *
 * and, for anyone, from the event's tickets (docs/TICKETING.md):
 *
 *   sold out, with a waiting list   Join the waiting list (the page's
 *                                   tickets section opens its form)
 *   in line already                 You're on the waiting list
 *   a link naming a hidden type     Register keeps `?ticket_type=` (and the
 *                                   `ticket_key` its link carries)
 *
 * and, signed in, for an event that reviews registrations (registration
 * approval), the viewer's own open registration (`ticketing.viewer_request`):
 * "See your registration" (under review), or "Pay ₹…" / "Pay now"
 * (confirmed, not yet paid), to its page (or the claim page, when the API
 * says where). Once none is open, how their last one ended
 * (`ticketing.viewer_last_request`): declined, or the event ended or was
 * cancelled first, replaces "Register" with "See your registration" and why
 * (the club's note too); cancelled or expired keeps "Register", with a line
 * under it saying so. Such an event (`approval`, or its tickets say so) never
 * offers "Join the waiting list": people register, and the club reviews.
 *
 * GET /events/info/{id} is asked only for someone signed in; a cancelled or
 * ended event asks nothing. `eventName` and `clubName` are for those lines.
 */
export function RegisterGo({ eventId, state, approval = false, eventName = null, clubName = null }) {
  const auth = useAuth();
  const signedIn = auth.ready && auth.status === "signed-in";
  const ended = state.kind === "ended" || state.kind === "cancelled";
  const [mine, setMine] = useState(null);
  const [paidNow, setPaidNow] = useState(false);
  const [look, setLook] = useState(0);
  const who = signedIn ? auth.user?.email || "account" : "";
  const { type: linked, key: linkedKey } = useTicketLink();
  const { ticketing } = useEventTicketing(eventId, { enabled: state.kind === "open" || state.kind === "full", ticketType: linked, ticketKey: linkedKey });

  useEffect(() => {
    if (!who || ended) {
      setMine(null);
      return undefined;
    }
    let alive = true;
    Promise.resolve(eventsApi.fetchEvent(String(eventId)))
      .then((info) => alive && setMine(myRegistration(info)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [eventId, who, ended, look]);

  const ticketHref = mine?.ticketId ? `/tickets/${encodeURIComponent(mine.ticketId)}` : null;

  if (mine?.state === "unpaid") {
    return (
      <>
        <FinishPaymentButton
          eventId={eventId}
          registrationId={mine.registrationId}
          className="dc-btn ep-cta-btn"
          onPaid={() => {
            setPaidNow(true);
            setLook((n) => n + 1);
          }}
        />
        <p className="ep-cta-mine">Your registration is waiting for payment.</p>
      </>
    );
  }

  if (mine?.state === "registered" && ticketHref) {
    const line = paidNow ? "Payment received — you're in." : "You're registered.";
    if (state.kind === "live" && state.href) {
      return (
        <>
          <Link className="dc-btn ep-cta-btn" href={state.href}>
            {state.label}
          </Link>
          <Link className="ep-cta-also" href={ticketHref}>
            Your ticket
          </Link>
        </>
      );
    }
    return (
      <>
        <Link className="dc-btn ep-cta-btn" href={ticketHref}>
          View your ticket
        </Link>
        <p className="ep-cta-mine" role="status">
          {line}
        </p>
      </>
    );
  }

  // The club reviews registrations, and the viewer has registered already: where it stands.
  const asked = ticketing?.viewerRequest || null;
  if (asked) {
    const confirmed = asked.status === "approved";
    const href = confirmed && asked.pay?.claimToken ? `/claim/${encodeURIComponent(asked.pay.claimToken)}` : asked.path;
    return (
      <>
        {href ? (
          <Link className={`dc-btn ep-cta-btn${confirmed ? "" : " dc-btn--ghost"}`} href={href}>
            {confirmed ? payButton(asked.pay) : "See your registration"}
          </Link>
        ) : (
          <button type="button" className="dc-btn ep-cta-btn" disabled>
            {confirmed ? "Confirmed" : "Under review"}
          </button>
        )}
        <p className="ep-cta-mine" role="status">
          {confirmed ? `Your registration is confirmed. ${payLine(asked.pay)}` : "Your registration is under review."}
        </p>
      </>
    );
  }

  // None open, but one before: where registering again isn't possible, why, and its page instead of "Register".
  const last = ticketing?.viewerLastRequest || null;
  const earlier = lastRequestNote(last, { club: clubName ? { name: clubName } : null, eventName });
  if (earlier?.blocks) {
    return (
      <>
        {last.path ? (
          <Link className="dc-btn dc-btn--ghost ep-cta-btn" href={last.path}>
            See your registration
          </Link>
        ) : (
          <button type="button" className="dc-btn ep-cta-btn" disabled>
            {statusWord(last) || "Closed"}
          </button>
        )}
        <p className="ep-cta-mine" role="status">
          {`${earlier.title}. ${earlier.again || earlier.text}`}
        </p>
        {earlier.note ? (
          <p className="ep-cta-mine">
            {clubName || "The club"} said: {earlier.note}
          </p>
        ) : null}
      </>
    );
  }

  // Sold out (the page's state, or the tickets read just now): the waiting list, when there is one.
  const soldOut = state.kind === "full" || (state.kind === "open" && ticketing?.soldOut === true);
  if (soldOut && ticketing) {
    const inLine = liveEntries(ticketing.viewerWaitlist);
    if (inLine.length) {
      return (
        <>
          <a className="dc-btn dc-btn--ghost ep-cta-btn" href="#tickets">
            You&rsquo;re on the waiting list
          </a>
          <p className="ep-cta-mine" role="status">
            {inLine.some((e) => e.status === "offered") ? "A place is held for you: check your email." : "We'll email you if a place opens up."}
          </p>
        </>
      );
    }
    if (!approval && waitlistTypes(ticketing).length) {
      return (
        <>
          <a
            className="dc-btn ep-cta-btn"
            href="#tickets"
            onClick={(e) => {
              e.preventDefault();
              askToJoin(eventId);
            }}
          >
            <span className="ep-cta-long">Join the waitlist</span>
            <span className="ep-cta-short">Join waitlist</span>
          </a>
        </>
      );
    }
    if (state.kind === "open") {
      return (
        <button type="button" className="dc-btn ep-cta-btn" disabled>
          Sold out
        </button>
      );
    }
  }

  // A link naming a hidden ticket type: the form opens with it (and its key).
  // The ticket chosen in the card (W10.02, `state.typeId`) wins; its key only when it is the linked one.
  const pick = state.typeId ?? linked;
  const href = state.href && pick && state.kind === "open" ? `${state.href}?${ticketQuery(pick, { linked, key: linkedKey })}` : state.href;
  return (
    <>
      {!href && state.next ? (
        <ClubNext eventId={eventId} next={state.next} />
      ) : href ? (
        <Link className="dc-btn ep-cta-btn" href={href}>
          {state.label}
          {/* Figma's card button (owner, Q2 8 Dec): "Register — takes 30 seconds"; the phone's bar says "Register". */}
          {state.more ? <span className="ep-cta-more">{state.more}</span> : null}
        </Link>
      ) : (
        <button type="button" className="dc-btn ep-cta-btn" disabled>
          {state.label}
        </button>
      )}
      {state.also ? (
        <Link className="ep-cta-also" href={state.also.href}>
          {state.also.label}
        </Link>
      ) : null}
      {/* Cancelled, or expired unpaid: they may register again, and the button says it. */}
      {earlier && href ? (
        <p className="ep-cta-mine" role="status">
          {`${earlier.title}. ${earlier.text}`}
        </p>
      ) : null}
    </>
  );
}

/* ---------- the sold-out card (Figma W10.03; batch 5 10a) ---------- */

/** The event's waiting list as the card shows it: null until the tickets are read, or when there is none to join. */
function useWaitlist(eventId, approval) {
  const { ticketing } = useEventTicketing(eventId, { enabled: true });
  if (!ticketing || approval || !waitlistTypes(ticketing).length) return { ready: Boolean(ticketing), open: null };
  return { ready: true, open: { ...waitlistNumbers(ticketing), hours: ticketing.waitlist.offerHours } };
}

export function WaitlistTitle({ eventId, approval = false }) {
  const { ready, open } = useWaitlist(eventId, approval);
  return ready && !open ? "Every seat is taken" : "Join the waitlist";
}

export function WaitlistLine({ eventId, approval = false }) {
  const { ready, open } = useWaitlist(eventId, approval);
  if (ready && !open) return "Registration is full.";
  return `Spots open up when people cancel.${open?.next ? ` You’d be #${open.next}.` : ""}`;
}

export function WaitlistFoot({ eventId, approval = false }) {
  const { open } = useWaitlist(eventId, approval);
  return open ? <p className="ep-cta-foot">{`If a spot opens, we email you and hold it for ${open.hours} hours.`}</p> : null;
}

/** The phone bar's "38 on the waitlist" under "Sold out" (Figma W10.03 390). */
export function WaitlistBarLine({ eventId, approval = false }) {
  const { open } = useWaitlist(eventId, approval);
  return open?.waiting ? <p className="ep-cta-note ep-cta-note--bar">{`${open.waiting} on the waitlist`}</p> : null;
}

/** The hero's " · 38 on the waitlist", once the tickets say how many are in line. */
export function WaitlistCount({ eventId, approval = false }) {
  const { open } = useWaitlist(eventId, approval);
  return open?.waiting ? <span className="ep-fact-waiting">{` · ${open.waiting} on the waitlist`}</span> : null;
}

/* ---------- "Get told about the next one" / "Tell me the new date" (Figma W10.05 / W10.08; batch 5 10b) ---------- */

/**
 * One mail when the club publishes its next event: POST /event-alerts {kind: "club_next", event_id}. Signed in, the
 * account's address; signed out, the button opens a field for one, confirmed from the mail (double opt-in).
 */
export function ClubNext({ eventId, next }) {
  const auth = useAuth();
  const signedIn = auth.ready && auth.status === "signed-in";
  const [asking, setAsking] = useState(false);
  const [email, setEmail] = useState("");
  const [s, setS] = useState({ busy: false, done: null, error: null });
  const send = (e) => {
    e?.preventDefault();
    if (s.busy) return;
    if (!signedIn && !asking) {
      setAsking(true);
      return;
    }
    setS({ busy: true, done: null, error: null });
    discoverApi.eventAlert({ kind: "club_next", event_id: Number(eventId) || eventId, ...(signedIn ? {} : { email: email.trim() }) }).then(
      (r) => setS({ busy: false, done: r.status === "active" ? "active" : "confirm", error: null }),
      (err) => {
        const st = err?.response?.status;
        const error =
          st === 404 || st === 405
            ? "Alerts aren't available yet."
            : st === 422
              ? "Check the address, or you may have too many alerts already."
              : st === 429
                ? "Too many tries just now. Try again in a while."
                : "Couldn't set that up just now. Try again.";
        setS({ busy: false, done: null, error });
      }
    );
  };
  if (s.done) {
    return (
      <p className="ep-cta-mine ep-cta-done" role="status">
        {s.done === "active" ? next.done : "Check your email to confirm."}
      </p>
    );
  }
  return (
    <form className="ep-next" onSubmit={send}>
      {asking && !signedIn ? (
        <input
          className="dc-input ep-next-input"
          type="email"
          required
          autoFocus
          autoComplete="email"
          aria-label="Your email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      ) : null}
      {/* Desk and tablet: a ghost button with the long words; the phone's bar: Figma's short ones (lime, or ghost for "New date"). */}
      <button type="submit" className={`dc-btn dc-btn--ghost ep-cta-btn${next.ghost ? " is-ghost" : ""}`} disabled={s.busy}>
        {s.busy ? (
          "Saving…"
        ) : next.short ? (
          <>
            <span className="ep-cta-long">{next.label}</span>
            <span className="ep-cta-short">{next.short}</span>
          </>
        ) : (
          next.label
        )}
      </button>
      {s.error ? (
        <p className="ep-cta-mine ep-next-error" role="alert">
          {s.error}
        </p>
      ) : null}
    </form>
  );
}
