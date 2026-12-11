"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ticketCancelApi } from "@/api/ticketcancel";
import { eventPath } from "@/utils/eventpage";
import { formatDay } from "@/utils/format";
import { rupees } from "@/utils/register";
import { MAX_REASON, describeCancelError, refusalWords } from "@/utils/ticketcancel";
import { SitePage } from "./discover/chrome";
import { Spinner } from "./register/finishpayment";

/**
 * /tickets/cancel?t=<token>: "Can't come? Give your ticket back", from the
 * link in the ticket emails (feature-register/ticket-self-cancel-contract.md).
 * The token is the link's only credential; everything is read and done in
 * the browser:
 *
 *   GET  /tickets/cancel/{token}   the event, the attendee, the ticket's code
 *                                  (masked), and whether it can be given back
 *   POST /tickets/cancel/{token}   {reason?}: gives it back (409 with the
 *                                  reason when it can't any more)
 *
 * Figma W12.2 "Cancel your ticket?" (345:56507…): the crumb, the title, "{event} · {day} · {type} ticket",
 * a green card with what comes back (a paid ticket on the club's own Razorpay, batch 4: `refund.refund`, the
 * gateway's fee when one is kept, the account it goes to from `refund.method`) and until when
 * (`cancel_deadline`), a reason picker (optional; "Rather not say" sends none), then "Cancel ticket and refund
 * ₹199" (or "Cancel my ticket" for a free one) and "Keep my ticket". The page is the question: one press cancels.
 * Each refusal is said plainly: a paid ticket the club doesn't refund here ("Write to <organiser>"), an event
 * that has started, a ticket used at the door, one given back already, a transferred paid ticket, a passed
 * deadline. Razorpay refusing the refund (502 REFUND_FAILED) leaves the ticket as it was. Done: the seat is free,
 * and an email confirms it.
 *
 * The first paint (the server's, and the browser's first) is the loading
 * card; a link with no token, or one that isn't a token, says so at once.
 */

const REASON_CHOICES = ["Something came up", "I can’t get there", "It clashes with something else", "The event changed", "I registered by mistake"];
const NO_REASON = "Rather not say";

/** "Flutter Forward Kochi · Sat 9 Jan · Student ticket" (Figma W12.2's lede). */
function ledeOf(info) {
  const label = info.ticketLabel ? (/ticket$/i.test(info.ticketLabel) ? info.ticketLabel : `${info.ticketLabel} ticket`) : null;
  return [info.event.name, formatDay(info.event.starts_at), label].filter(Boolean).join(" · ");
}

function Crumbs() {
  return (
    <nav className="tk-crumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href="/me/tickets">My tickets</Link>
        </li>
        <li aria-current="page">Cancel</li>
      </ol>
    </nav>
  );
}

function Skeleton() {
  return (
    <div className="tf-skel" role="status" aria-label="Loading your ticket">
      <span className="dc-skel tf-skel-title" />
      <span className="dc-skel tf-skel-line" />
    </div>
  );
}

/** A refusal (or the link's own problem), in words, with somewhere to go. */
function Refused({ reason, info }) {
  const words = refusalWords(reason, info?.organiserEmail || null);
  const href = info?.event && (info.event.slug || info.event.id !== null) ? eventPath(info.event) : null;
  const mail = (reason === "paid" || reason === "not_allowed" || reason === "transferred_paid" || reason === "deadline") && info?.organiserEmail;
  return (
    <div className={`tf-flow tc-refused is-${reason}`} role="status">
      <h1 className="tf-h1">{words.title}</h1>
      <p className="tf-lede">{words.text}</p>
      {mail ? (
        <a className="dc-btn dc-btn--accent tf-wide" href={`mailto:${info.organiserEmail}?subject=${encodeURIComponent(`${reason === "paid" ? "Refund" : "Can't come"}: ${info.event.name}`)}`}>
          Write to {info.organiserEmail}
        </a>
      ) : null}
      {href && reason !== "invalid" ? (
        <Link className="dc-btn dc-btn--ghost tf-wide" href={href}>
          Back to the event
        </Link>
      ) : (
        <Link className="dc-btn dc-btn--ghost tf-wide" href="/events">
          Find events
        </Link>
      )}
    </div>
  );
}

/**
 * What giving it back means (Figma W12.2's green card): the money that comes back and where it goes, or, for a
 * free ticket, that the seat goes to someone else. Until when it can be done, from `cancel_deadline`.
 */
function Terms({ info }) {
  const r = info.refund;
  const until = formatDay(info.cancelDeadline);
  if (r && r.refund > 0) {
    const to = r.method ? `the ${r.method} account you paid from` : "the account you paid from";
    // Figma: "3–5 working days"; Razorpay states 5–7 for a normal refund, so the page says what is true (masked).
    const fee = r.fee > 0 ? ` The payment gateway’s fee of ${rupees(r.fee)} is kept: the gateway doesn’t return it.` : "";
    return (
      <div className="tc-info" role="note">
        <p className="tc-info-title">You get {rupees(r.refund)} back</p>
        <p className="tc-info-text">
          {r.fee > 0 ? (until ? `You can cancel until ${until}.` : "") : until ? `Free cancellation until ${until}.` : "Free cancellation."} The refund goes to {to} in 5–7
          working days.{fee}
        </p>
      </div>
    );
  }
  return (
    <div className="tc-info" role="note">
      <p className="tc-info-title">Your seat goes to someone else</p>
      <p className="tc-info-text">
        {until ? `You can cancel until ${until}. ` : ""}The ticket stops working straight away, and you&rsquo;d need to register again to come.
      </p>
    </div>
  );
}

function GiveBack({ token, mine = null, info, onDone, onRefused }) {
  const [choice, setChoice] = useState(REASON_CHOICES[0]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const ref = useRef(false);

  const go = async () => {
    if (ref.current) return;
    ref.current = true;
    setBusy(true);
    setProblem(null);
    const reason = choice === NO_REASON ? "" : choice.slice(0, MAX_REASON);
    try {
      const out = mine ? await ticketCancelApi.cancelMine(mine, reason) : await ticketCancelApi.cancel(token, reason);
      onDone(out);
    } catch (error) {
      const p = describeCancelError(error);
      if (p.kind === "reason") onRefused(p.reason);
      else if (p.kind === "invalid") onRefused("invalid");
      else setProblem(p.message);
      ref.current = false;
      setBusy(false);
    }
  };

  const back = mine ? `/tickets/${encodeURIComponent(mine)}` : info.event.slug || info.event.id !== null ? eventPath(info.event) : "/me/tickets";
  const refund = info.refund && info.refund.refund > 0 ? info.refund.refund : 0;
  return (
    <>
      <h1 className="tf-h1">Cancel your ticket?</h1>
      <p className="tf-lede">{ledeOf(info)}</p>
      <Terms info={info} />
      <div className="tc-field">
        <label className="tf-label" htmlFor="tc-reason">
          Why are you cancelling? (optional)
        </label>
        <select id="tc-reason" className="tc-select" value={choice} onChange={(e) => setChoice(e.target.value)} aria-describedby="tc-reason-hint" disabled={busy}>
          {[...REASON_CHOICES, NO_REASON].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      {/* Figma: "only seen by you and our support team"; the club sees the reason (its alert), so the page says so (masked). */}
      <p className="tc-hint" id="tc-reason-hint">
        Your reason is only seen by you and the organisers &mdash; not shown to other guests.
      </p>
      {problem ? (
        <p className="tf-problem" role="alert">
          {problem}
        </p>
      ) : null}
      <button type="button" className="dc-btn dc-btn--accent tf-wide" onClick={go} disabled={busy}>
        {busy ? (
          <>
            <Spinner /> Cancelling…
          </>
        ) : refund ? (
          `Cancel ticket and refund ${rupees(refund)}`
        ) : (
          "Cancel my ticket"
        )}
      </button>
      <Link className="dc-btn dc-btn--ghost tf-wide" href={back}>
        Keep my ticket
      </Link>
    </>
  );
}

/**
 * `mine`: the signed-in holder's ticket code (/tickets/{code}/cancel, from the ticket page's "Cancel my
 * ticket"): the same page on GET/POST /tickets/cancel/mine/{code}, no email token.
 */
export default function TicketCancel({ token, mine = null }) {
  const [load, setLoad] = useState(token || mine ? { status: "loading", info: null, problem: null } : { status: "invalid", info: null, problem: null });
  const [attempt, setAttempt] = useState(0);
  const [refused, setRefused] = useState(null);
  const [done, setDone] = useState(false);
  const heading = useRef(null);

  useEffect(() => {
    if (!token && !mine) return undefined;
    let alive = true;
    (mine ? ticketCancelApi.mineInfo(mine) : ticketCancelApi.info(token)).then(
      (info) => alive && setLoad({ status: "ready", info, problem: null }),
      (error) => {
        if (!alive) return;
        const p = describeCancelError(error);
        if (p.kind === "reason") setRefused(p.reason);
        setLoad({ status: p.kind === "invalid" ? "invalid" : p.kind === "reason" ? "ready" : "error", info: null, problem: p });
      },
    );
    return () => {
      alive = false;
    };
  }, [token, mine, attempt]);

  useEffect(() => {
    if (done) heading.current?.focus({ preventScroll: true });
  }, [done]);

  let main;
  if (load.status === "loading") main = <Skeleton />;
  else if (load.status === "invalid") main = <Refused reason="invalid" info={null} />;
  else if (load.status === "error")
    main = (
      <>
        <h1 className="tf-h1">Your ticket didn&rsquo;t load</h1>
        <p className="tf-lede">{load.problem?.message || "Check your connection and try again."}</p>
        <button type="button" className="dc-btn tf-wide" onClick={() => setAttempt((a) => a + 1)}>
          Try again
        </button>
      </>
    );
  else if (done) {
    const back = typeof done === "object" && done.refund && Number(done.refund.refund) > 0 ? Number(done.refund.refund) : 0;
    main = (
      <div className="tf-flow" role="status">
        <h1 className="tf-h1" ref={heading} tabIndex={-1}>
          Your ticket is cancelled
        </h1>
        <p className="tf-lede">
          {back ? `${rupees(back)} goes back to the account you paid from in 5–7 working days. ` : ""}Your seat at {load.info.event.name} is free for someone else,
          and we&rsquo;ve emailed you to confirm. If plans change, you can register again while registration is open.
        </p>
        <Link className="dc-btn dc-btn--accent tf-wide" href="/events">
          Find other events
        </Link>
      </div>
    );
  } else if (refused || !load.info.cancellable) main = <Refused reason={refused || load.info.reason} info={load.info} />;
  else main = <GiveBack token={token} mine={mine} info={load.info} onDone={(out) => setDone(out || true)} onRefused={setRefused} />;

  return (
    <SitePage>
      <div className="dc-wrap tk tf tc" data-dark="">
        <Crumbs />
        <div className="tf-flow">{main}</div>
      </div>
    </SitePage>
  );
}
