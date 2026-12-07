"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { eventPath, eventUrl } from "@/utils/eventpage";
import { rupees } from "@/utils/register";
import { StoreButtons } from "../discover/bits";
import { CalendarButton, ShareButton } from "../discover/eventparts";
import Icon from "../discover/icons";
import { usePosterOffer } from "../poster/offer";
import { Summary } from "./summary";

/**
 * After the registration (and the payment, when there was one), as the
 * redesign draws it (Figma W11.5): the event's card beside, "Registered",
 * the ticket right here — the same QR the door scans, and the full ticket a tap away —
 * the calendar and sharing, and where the ticket lives from now on: in the
 * account, for someone who registered signed in; otherwise their email, and
 * the app once they sign in to it.
 */
export default function Success({ event, club, ticket }) {
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const url = eventUrl(event);
  const first = String(ticket.name || "")
    .trim()
    .split(/\s+/)[0];
  const ticketPath = `/tickets/${encodeURIComponent(ticket.ticket_id)}`;
  // "Bring a friend" (Figma W11.5): only when the event offers "I'm going" posters to this ticket.
  const poster = usePosterOffer(ticket.ticket_id);

  return (
    <div className="rg-layout rg-done">
      <Summary event={event} club={club} />
      <div className="rg-main rg-done-main">
        <p className="rg-done-kicker">Registered</p>
        <h1 className="rg-done-title" ref={heading} tabIndex={-1}>
          <span>You&rsquo;re in</span>
        </h1>
        <p className="rg-done-lede">
          {first ? `${first}, your` : "Your"} spot at <strong>{event.name}</strong> is confirmed
          {ticket.paid && ticket.amount > 0 ? <> and your payment of {rupees(ticket.amount)} went through</> : null}.
          {ticket.covered && ticket.code ? <> Your code {ticket.code} covered the ticket, so there was nothing to pay.</> : null}
        </p>

        <section className="rg-ticket" aria-label="Your ticket">
          <div className="rg-ticket-qr">
            <QRCodeSVG value={String(ticket.ticket_id)} size={96} level="H" marginSize={0} title={`QR code for ticket ${ticket.ticket_id}`} />
          </div>
          <div className="rg-ticket-code">
            <p className="rg-ticket-line">
              Ticket <strong className="rg-ticket-number">{ticket.ticket_id}</strong>
              {ticket.name ? <> · {ticket.name}</> : null}
            </p>
            {ticket.ticket_type ? <p className="rg-ticket-type">{ticket.ticket_type}</p> : null}
            <p className="rg-ticket-hint">Show this QR at the entrance.</p>
            <Link className="rg-ticket-open" href={ticketPath}>
              View ticket
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        </section>

        <div className="rg-done-actions">
          <CalendarButton event={event} url={url} />
          <ShareButton title={event.name} text={`I'm going to ${event.name}${club?.name ? ` by ${club.name}` : ""}. Join me?`} url={url} />
        </div>

        {poster ? (
          <div className="rg-friend">
            <p className="rg-friend-title">Bring a friend</p>
            <p className="rg-friend-text">Share your &ldquo;{poster.phrase || "I'm going"}&rdquo; poster with your friends.</p>
            <Link className="rg-friend-go" href={`/posters/${encodeURIComponent(ticket.ticket_id)}`}>
              {poster.made ? "Your poster" : "Make my poster"}
            </Link>
          </div>
        ) : null}

        {ticket.account ? (
          <div className="rg-done-app ac-inapp">
            <span className="rg-done-app-icon" aria-hidden="true">
              <Icon name="phone" size={20} />
            </span>
            <div>
              <p className="rg-done-app-title">It&rsquo;s in your MyOtherApp app</p>
              <p className="rg-done-app-text">
                This ticket is saved to your account, <strong className="rg-done-email">{ticket.account}</strong>: open it in the app on your phone, or in My
                tickets here. A copy is in your email too.
              </p>
              <div className="ac-inapp-links">
                <Link className="dc-btn dc-btn--sm" href="/me/tickets">
                  My tickets
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="rg-done-app">
            <span className="rg-done-app-icon" aria-hidden="true">
              <Icon name="mail" size={20} />
            </span>
            <div>
              <p className="rg-done-app-title">Your ticket is also in your email.</p>
              <p className="rg-done-app-text">
                Sign in to the MyOtherApp app with <strong className="rg-done-email">{ticket.email}</strong> to keep all your tickets in one place.
              </p>
              <StoreButtons />
            </div>
          </div>
        )}

        <p className="rg-done-more">
          <Link href={eventPath(event)}>Back to the event</Link>
          <span aria-hidden="true">·</span>
          <Link href="/events">Find more events</Link>
        </p>
      </div>
    </div>
  );
}
