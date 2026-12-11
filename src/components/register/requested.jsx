"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { eventPath } from "@/utils/eventpage";
import { formatDay } from "@/utils/format";
import { rupees } from "@/utils/register";
import { clubName, requestPath } from "@/utils/requests";
import { Summary } from "./summary";

/**
 * After applying to an event that reviews registrations (Figma W11.6
 * "Application sent"): when the club decides (`decide_by`, Q34; else "by
 * email"), how many it picks (the event's capacity), the three steps from
 * here, and "See my request" (/requests/{token}, where it can be withdrawn).
 * No ticket yet; a paid one is paid for once accepted.
 *
 * `done`: {kind: "request", request: {id, token, path, status}, name, email,
 * account, pays, amount, ticket_type}, as the form keeps it for a reload.
 *
 * The form sent again, signed out, for an address with an open registration
 * already: the API answers with that registration but without its link
 * (whoever typed the address hasn't shown it is theirs), and emails the link
 * to the address again instead. Then this says "You've already registered",
 * and has no "See my request". One the club has confirmed already says that.
 */
export default function Requested({ event, club, done }) {
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const path = done.request?.path || requestPath(done.request?.token);
  const confirmed = done.request?.status === "approved";
  // Sent again, signed out: no link came back, so it was emailed again.
  const again = !path && !confirmed;
  const by = formatDay(event.decide_by);
  const picks = Number.isInteger(event.capacity) && event.capacity > 0 ? event.capacity : null;
  const price = `${done.pays ? (done.amount > 0 ? rupees(done.amount) : "Paid") : "Free"} · applications`;

  let kicker = "Application sent";
  let title = by ? `We’ll let you know by ${by}` : "We’ll let you know by email";
  let lede = <>{picks ? `The club picks ${picks} people. ` : ""}You&rsquo;ll get an email either way.</>;
  if (confirmed) {
    kicker = "Accepted";
    title = "Your registration is confirmed";
    lede = (
      <>
        You registered for {event.name} already, and {clubName(club, { start: false })} has confirmed it. Your ticket, or the link to pay for it, is in your
        email.
      </>
    );
  } else if (again) {
    title = "You’ve already registered";
    lede = (
      <>
        We&rsquo;ve emailed the link to your registration
        {done.email ? ` to ${done.email}` : ""} again.
      </>
    );
  }

  return (
    <div className="rg-layout rg-done">
      <Summary event={event} club={club} price={price} />
      <div className="rg-main rg-done-main">
        <p className="rg-done-kicker rg-done-kicker--sent">{kicker}</p>
        <h1 className="rg-h1 rg-done-title" ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <p className="rg-lede rg-done-lede">{lede}</p>
        {confirmed ? null : (
          <ol className="rg-next">
            <li>
              <p className="rg-next-title">1 · Club reviews applications</p>
              <p className="rg-next-text">Usually within a week of closing</p>
            </li>
            <li>
              <p className="rg-next-title">2 · You get an email</p>
              <p className="rg-next-text">
                {done.pays
                  ? `Accepted → a link to pay${done.amount > 0 ? ` ${rupees(done.amount)}` : ""}; nothing is charged till then; not this time → a kind note and similar events`
                  : "Accepted → your ticket is attached; not this time → a kind note and similar events"}
              </p>
            </li>
            <li>
              <p className="rg-next-title">3 · Check status anytime</p>
              <p className="rg-next-text">{path ? "Your request page shows where it is" : "The link in your email shows where it is"}</p>
            </li>
          </ol>
        )}
        {path ? (
          <Link className="dc-btn rg-done-go" href={path}>
            See my request
          </Link>
        ) : (
          <Link className="dc-btn rg-done-go" href={eventPath(event)}>
            Back to the event
          </Link>
        )}
      </div>
    </div>
  );
}
