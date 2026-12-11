"use client";

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { eventUrl } from "@/utils/eventpage";
import { calendarLinks } from "@/utils/calendar";
import { rupees } from "@/utils/register";
import { WalletButton } from "../ticketwallet";
import { usePosterOffer } from "../poster/offer";
import { Summary } from "./summary";

const AppPrompt = lazy(() => import("../discover/dialog").then((m) => ({ default: m.AppPrompt })));

/** Where the QR is shown at the door: the event's `entry_point` ("Gate 2", backend ask), else the entrance. */
export const entryOf = (event) => {
  const e = typeof event?.entry_point === "string" ? event.entry_point.trim() : "";
  return e || "the entrance";
};

/**
 * After the registration (and the payment, when there was one), as Figma
 * W11.5 draws it: "Registered", "You're going!", where the ticket lives and
 * where to show it, the ticket's card (the QR the door scans; a tap opens the
 * full ticket), Add to Google Calendar / Apple Wallet / Get the app, and
 * "Bring a friend" when the event offers "I'm going" posters to this ticket
 * (friends who sign up from it are credited, when the poster says referrals
 * are on: owner Q52).
 */
export default function Success({ event, club, ticket }) {
  const heading = useRef(null);
  const [app, setApp] = useState({ loaded: false, open: false });
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const url = eventUrl(event);
  const cal = useMemo(() => calendarLinks(event, url), [event, url]);
  const ticketPath = `/tickets/${encodeURIComponent(ticket.ticket_id)}`;
  const poster = usePosterOffer(ticket.ticket_id);
  const paid = ticket.paid && ticket.amount > 0;
  const cost = paid ? rupees(ticket.amount) : event.has_fee ? null : "Free";
  const price = ticket.ticket_type && cost ? `${ticket.ticket_type} · ${cost}` : cost;

  return (
    <div className="rg-layout rg-done">
      <Summary event={event} club={club} price={price} />
      <div className="rg-main rg-done-main">
        <p className="rg-done-kicker">Registered</p>
        <h1 className="rg-h1 rg-done-title" ref={heading} tabIndex={-1}>
          You&rsquo;re going!
        </h1>
        <p className="rg-lede rg-done-lede">
          {paid ? <>Your payment of {rupees(ticket.amount)} went through. </> : null}
          {ticket.covered && ticket.code ? <>Your code {ticket.code} covered the ticket. </> : null}
          Your ticket is in your email
          {ticket.account ? " and under My tickets" : ""}. Show the QR at {entryOf(event)}.
        </p>

        <section className="rg-pass" aria-label="Your ticket">
          <Link className="rg-pass-link" href={ticketPath} aria-label={`Open ticket ${ticket.ticket_id}`}>
            <span className="rg-pass-qr">
              <QRCodeSVG value={String(ticket.ticket_id)} size={96} level="H" marginSize={0} title={`QR code for ticket ${ticket.ticket_id}`} />
            </span>
            <span className="rg-pass-text">
              <span className="rg-pass-name">
                Ticket #{ticket.ticket_id}
                {ticket.name ? <> · {ticket.name}</> : null}
              </span>
              {ticket.ticket_type ? <span className="rg-pass-hint">{ticket.ticket_type}</span> : null}
              <span className="rg-pass-hint">Works offline once opened.</span>
            </span>
          </Link>
        </section>

        <div className="rg-done-row">
          {cal ? (
            <a className="ep-action" href={cal.google} target="_blank" rel="noopener noreferrer">
              Add to Google Calendar
            </a>
          ) : null}
          {ticket.account ? <WalletButton ticketid={ticket.ticket_id} label="Add to Apple Wallet" /> : null}
          <button type="button" className="ep-action" onClick={() => setApp({ loaded: true, open: true })}>
            Get the app
          </button>
        </div>

        {poster ? (
          <div className="rg-friend">
            <p className="rg-friend-title">Bring a friend</p>
            <p className="rg-friend-text">
              Share your &ldquo;{poster.phrase || "I’m going"}&rdquo; poster
              {poster.referral ? <> &mdash; friends who sign up from it get credited to you.</> : <> with your friends.</>}
            </p>
            <Link className="rg-friend-go" href={`/posters/${encodeURIComponent(ticket.ticket_id)}`}>
              {poster.made ? "My poster" : "Make my poster"}
            </Link>
          </div>
        ) : null}
      </div>
      {app.loaded ? (
        <Suspense fallback={null}>
          <AppPrompt open={app.open} onClose={() => setApp({ loaded: true, open: false })} />
        </Suspense>
      ) : null}
    </div>
  );
}
