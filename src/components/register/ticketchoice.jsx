"use client";

import { useState } from "react";
import Link from "next/link";
import { onSale, typePrice } from "@/utils/ticketing";
import { RegisterGo } from "./registercta";
import { ticketQuery, useEventTicketing, useTicketLink } from "./tickets";

/**
 * Figma W10.02 "Paid, ticket types" (Register Card, kind Tickets): an open event
 * that sells several tickets chooses one in the register card itself —
 *
 *   TICKETS / From ₹299
 *   ( ) Student · ₹299          College ID at the door · 12 left
 *   ( ) Professional · ₹799     Lunch and swag included
 *   Have a code? Add it at checkout
 *   [ Get tickets — ₹299 ]
 *   Price includes taxes. Pay by UPI or card through Razorpay. Free cancellation until 2 Jan — refund policy.
 *
 * and the phone's bar says "From ₹299", "12 student tickets left", "Get tickets".
 * The tickets are read in the browser (GET /events/{id}/ticket-types, shared with
 * the page's other islands); until they arrive, or when there is one ticket, or
 * none of several is on sale, the card the server drew (`children`) stays.
 * Choosing opens the form with that ticket (`?ticket_type=`); signed in, the
 * button is the reader's own (their ticket, finish payment…), as on any card.
 */

/** "12 left" on a ticket's row, and in the phone's bar: only when few are left. */
export const FEW_LEFT = 20;

const DAY = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
/** "2 Jan". */
const shortDay = (iso) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? DAY.format(d) : null;
};

/** The line under a ticket's name: its description, and "N left" when few are. */
export function choiceLine(t) {
  if (!onSale(t)) {
    const why = t.status === "sold_out" || t.available === 0 ? "Sold out" : t.status === "not_started" ? "Not on sale yet" : "Sales ended";
    return [t.description, why].filter(Boolean).join(" · ");
  }
  const few = t.available !== null && t.available <= FEW_LEFT ? `${t.available} left` : null;
  return [t.description, few].filter(Boolean).join(" · ") || null;
}

/** The card's last line, for a paid event: how paying works and until when a ticket can be given back. */
export function paidFoot(event) {
  if (!event?.paid_self_cancel) return "Price includes taxes. Pay by UPI or card through Razorpay.";
  const until = shortDay(event.paid_self_cancel_until);
  return `Price includes taxes. Pay by UPI or card through Razorpay. Free cancellation ${until ? `until ${until}` : "until the event starts"} — `;
}

export function TicketChoice({ event, registerHref, children }) {
  const eventId = String(event.id);
  const { type: linked, key } = useTicketLink();
  const { ticketing } = useEventTicketing(eventId, { ticketType: linked, ticketKey: key });
  const [picked, setPicked] = useState(null);
  const types = ticketing?.types || [];
  const selling = types.filter(onSale);
  if (types.length < 2 || !selling.length) return children;

  const chosen = selling.find((t) => t.id === picked) || selling.find((t) => t.id === linked) || selling[0];
  const prices = types.map((t) => (t.isFree ? 0 : t.price));
  const lowest = types.find((t) => (t.isFree ? 0 : t.price) === Math.min(...prices));
  const title = Math.min(...prices) === Math.max(...prices) ? typePrice(lowest) : `From ${typePrice(lowest)}`;
  const paid = types.some((t) => !t.isFree);
  const few = chosen.available !== null && chosen.available <= FEW_LEFT ? `${chosen.available} ${chosen.name.toLowerCase()} ${chosen.available === 1 ? "ticket" : "tickets"} left` : null;
  const foot = paid ? paidFoot(event) : null;
  const toForm = `${registerHref}?${ticketQuery(chosen.id, { linked, key })}`;

  return (
    <div className="ep-cta ep-cta--open ep-cta--tickets" role="region" aria-label="Tickets">
      <p className="ep-cta-eyebrow">Tickets</p>
      <div className="ep-cta-row">
        <div className="ep-cta-info">
          <p className="ep-cta-price">{title}</p>
          {few ? <p className="ep-cta-note ep-cta-note--bar">{few}</p> : null}
        </div>
        <fieldset className="ep-tc" aria-label="Choose a ticket">
          {types.map((t) => {
            const can = onSale(t);
            const on = can && t.id === chosen.id;
            const line = choiceLine(t);
            return (
              <label key={t.id} className={`ep-tc-row${on ? " is-on" : ""}${can ? "" : " is-off"}`}>
                <input type="radio" name={`ticket-${eventId}`} value={t.id} checked={on} disabled={!can} onChange={() => setPicked(t.id)} />
                <span className="ep-tc-mark" aria-hidden="true" />
                <span className="ep-tc-text">
                  <span className="ep-tc-name">{`${t.name} · ${typePrice(t)}`}</span>
                  {line ? <span className="ep-tc-line">{line}</span> : null}
                </span>
              </label>
            );
          })}
        </fieldset>
        {paid ? (
          <Link className="ep-tc-code" href={toForm}>
            Have a code? Add it at checkout
          </Link>
        ) : null}
        <div className="ep-cta-go">
          <RegisterGo
            eventId={eventId}
            state={{
              kind: "open",
              label: (
                <>
                  <span className="ep-cta-long">{`Get tickets — ${typePrice(chosen)}`}</span>
                  <span className="ep-cta-short">Get tickets</span>
                </>
              ),
              href: registerHref,
              typeId: chosen.id,
              also: null,
              next: null,
            }}
            approval={event.requires_approval === true}
            eventName={event.name || null}
          />
        </div>
      </div>
      {foot ? (
        <p className="ep-cta-foot ep-tc-foot">
          {foot}
          {event.paid_self_cancel ? <Link href="/refund-policy">refund policy</Link> : null}
          {event.paid_self_cancel ? "." : null}
        </p>
      ) : null}
    </div>
  );
}
