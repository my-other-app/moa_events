"use client";

import { useId, useState } from "react";
import { eventPath, scheduleLines, seatsLeft, whenLine } from "@/utils/eventpage";
import { imageUrl } from "@/utils/format";
import { sizeFor } from "@/utils/pictures";
import { PosterImg } from "../discover/picture";
import { rupees } from "@/utils/register";
import { EventCover } from "../discover/cover";
import { EpIcon } from "../discover/eventparts";
import Icon from "../discover/icons";

/**
 * What you are signing up for, beside the form: the event, when and where,
 * and what it adds up to. A sticky card on a desk; on a phone, a compact card
 * over the form whose order summary opens on a tap.
 */

/** The poster, small and whole (92px at most: styles/register.css); the drawn cover when there is none (or it fails). */
export function Thumb({ event, className = "" }) {
  const size = sizeFor("poster", 92);
  const src = imageUrl(event.poster, size) || imageUrl(event.poster_thumb, size);
  return (
    <span className={`rg-thumb ${className}`}>
      <PosterImg src={src} alt="" loading="eager" fallback={<EventCover event={event} />} small />
    </span>
  );
}

/** A line's amount: "₹250", "Free", "−₹50" for a discount, "Paid" when it isn't known. */
const money = (n) => (n === null || n === undefined ? "Paid" : n > 0 ? rupees(n) : n < 0 ? `−${rupees(-n)}` : "Free");

/** `onRemoveCode`: a small "Remove" beside the code's line (owner Q46: Figma W11.3 draws the code only as a line). */
export function Lines({ lines, total, onRemoveCode = null }) {
  return (
    <div className="rg-lines">
      <ul>
        {lines.map((l) => (
          <li key={l.id} className={l.amount < 0 ? "is-discount" : undefined}>
            <span className="rg-line-label">
              {l.id === "discount" && onRemoveCode ? (
                <span className="rg-line-code">
                  {l.label}
                  <button type="button" className="rg-line-remove" onClick={onRemoveCode} aria-label={`Remove ${l.label}`}>
                    Remove
                  </button>
                </span>
              ) : (
                l.label
              )}
              {l.sub ? <span className="rg-line-sub">{l.sub}</span> : null}
            </span>
            <span className="rg-line-amount">{money(l.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="rg-total">
        <span>Total (incl. GST)</span>
        <strong>{total === null ? "—" : total > 0 ? rupees(total) : "Free"}</strong>
      </p>
    </div>
  );
}

/**
 * `place`: false when the event's venue isn't known here (a request's page:
 * the API's request doesn't carry it), so nothing is said of it rather than
 * "Venue to be announced".
 */
export function Summary({ event, club, lines = null, total = null, picked = false, place = true, ask = true, onRemoveCode = null, price: said = null }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  // Figma W11: the start only ("Sun 20 Dec 2026 · 09:00 IST"; a 48-hour hackathon too, W11.6); the event page has the rest.
  const sched = scheduleLines({ starts_at: event.starts_at, status: event.status });
  const where = event.is_online ? "Online" : event.location_name || "Venue to be announced";
  const left = seatsLeft(event);
  const brief = [whenLine(event.starts_at), place ? where : null].filter(Boolean).join(" · ");
  const hasOrder = Array.isArray(lines);
  // The card's last line (Figma W11): what it costs, or the ticket and its price.
  const ticketLine = hasOrder ? lines.find((l) => l.amount === null || l.amount >= 0) : null;
  const price = total === null ? (hasOrder ? "Paid" : null) : total > 0 ? rupees(total) : "Free";
  // A named ticket: its own price ("Student ticket · ₹299", Figma W11.3); the lines under it say the rest.
  // `said`: the card's line when there is no order to read it from (the ticket after registering, W11.5).
  const priceLine =
    said ||
    (ticketLine && ticketLine.label !== "Ticket" ? `${ticketLine.label} · ${ticketLine.amount === null ? "Paid" : ticketLine.amount > 0 ? rupees(ticketLine.amount) : "Free"}` : price);
  // Only an order of more than a ticket (a code, add-ons) lists its lines on the card: one ticket is its own line (Figma W11.4).
  const listed = hasOrder && lines.length > 1;

  return (
    <aside className={`rg-sum${open ? " is-open" : ""}${listed ? " is-listed" : ""}`} aria-label="Your registration">
      <div className="rg-sum-card">
        <div className="rg-sum-head">
          <Thumb event={event} />
          <div className="rg-sum-id">
            {event.category ? <span className="rg-sum-cat">{event.category.name}</span> : null}
            <p className="rg-sum-name">{event.name}</p>
            {club?.name ? <p className="rg-sum-club">by {club.name}</p> : null}
            {brief ? <p className="rg-sum-brief">{brief}</p> : null}
            {sched ? (
              <p className="rg-sum-line">
                {/* Figma W11: the start only ("Sun 20 Dec 2026 · 09:00 IST"); the event page has the rest. */}
                <time dateTime={event.starts_at}>{sched.day}</time> · {sched.time}
              </p>
            ) : null}
            {place ? <p className="rg-sum-line">{where}</p> : null}
            {priceLine ? <p className="rg-sum-price">{priceLine}</p> : null}
          </div>
        </div>

        {hasOrder ? (
          <>
            <button type="button" className="rg-sum-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)}>
              <span>{open ? "Hide order summary" : "Show order summary"}</span>
              <svg className="rg-sum-chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
                <polyline points="6 9 12 15 18 9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <strong>{total === null ? "Paid" : total > 0 ? rupees(total) : "Free"}</strong>
            </button>
            <div className="rg-sum-body" id={bodyId}>
              <Lines lines={lines} total={total} onRemoveCode={onRemoveCode} />
              <ul className="rg-included" aria-label="What's included">
                <li>
                  <EpIcon name="check" size={15} />
                  Your ticket, by email and in the MyOtherApp app
                </li>
                {event.is_online ? (
                  <li>
                    <EpIcon name="check" size={15} />
                    The joining link, on your ticket
                  </li>
                ) : (
                  <li>
                    <EpIcon name="check" size={15} />
                    Entry with the QR code on your ticket
                  </li>
                )}
                {picked ? (
                  <li>
                    <EpIcon name="check" size={15} />
                    Add-ons to collect at the event
                  </li>
                ) : null}
              </ul>
              {left !== null && left > 0 && left <= 10 ? <p className="rg-sum-seats">Only {left === 1 ? "1 seat" : `${left} seats`} left</p> : null}
            </div>
          </>
        ) : null}
      </div>
      {ask && club?.name ? (
        <p className="rg-sum-ask">
          Questions about this event? Message {club.name} from the <a href={eventPath(event)}>event page</a>.
        </p>
      ) : null}
    </aside>
  );
}
