"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { requestsApi } from "@/api/requests";
import { eventPath } from "@/utils/eventpage";
import { formatDay, formatTime, formatWhen } from "@/utils/format";
import { rupees } from "@/utils/register";
import { clubName, describeRequestError, statusWord } from "@/utils/requests";
import { AnswersNeededNote } from "./answersneeded";
import { ErrorState } from "./discover/bits";
import { SitePage } from "./discover/chrome";
import { PayNote, Spinner } from "./register/finishpayment";

/**
 * /requests/{token}: where a registration stands, for an event that reviews
 * registrations (registration approval; the API calls it a request). The
 * link comes in the "Thanks for registering" email and on the form's last
 * screen. The server half (src/app/requests/[token]/page.jsx) checks the
 * address; everything here happens in the browser, the token being the
 * registration's only credential:
 *
 *   GET  /registration-requests/{token}            where it stands
 *   POST /registration-requests/{token}/withdraw   cancel it (under review, or
 *                                                  confirmed and not yet paid);
 *                                                  409 REQUEST_NOT_WITHDRAWABLE
 *                                                  carries it as it stands
 *
 * What each status shows, under its status chip ("Under review",
 * "Confirmed", "Not confirmed", "Cancelled", "Expired", "Closed"):
 *   pending     under review; "Cancel my registration", after asking
 *   approved    with `ticket_id`: you're in, and the ticket;
 *               with `pay`: pay by the time the ticket is held until, on the
 *               waiting list's claim page (/claim/{pay.claim_token});
 *               neither: confirmed, the rest comes by email
 *   declined    gently, with the club's note when it left one
 *   withdrawn, lapsed: what happened, and the way back
 *   closed      by its `closed_reason`: the event ended (or was deleted)
 *               first, the event was cancelled, or a ticket came another way
 * and an address that is no registration: "This link isn't valid".
 * While it is open (under review, or confirmed), details the club asked for
 * since (`answers_needed`) are noted under it, with the way to add them.
 *
 * `askToCancel` (the email's "Cancel my registration" link,
 * `{status_url}?withdraw=1`): once the registration has loaded, and only if
 * it can still be cancelled, the cancel question opens straight away. It is
 * asked once: the address loses `?withdraw=1`, so a reload doesn't ask again.
 *
 * The first paint (on the server, and the browser's first) is the loading
 * card: the registration is the browser's to read.
 */

const eventLink = (e) => (e?.slug || (e?.id !== null && e?.id !== undefined) ? eventPath(e) : null);

/** Whether the person can still cancel it here: under review, or confirmed with a ticket still to pay for. */
const cancellable = (r) => r?.status === "pending" || (r?.status === "approved" && !r.ticketId && Boolean(r.pay));

function Skeleton() {
  return (
    <div className="tf-skel" role="status" aria-label="Loading your registration">
      <span className="dc-skel tf-skel-title" />
      <span className="dc-skel tf-skel-line" />
    </div>
  );
}

/** A link that is no registration (the API's 404): said kindly, with somewhere to go. */
function NotFound() {
  return (
    <div className="tf-flow" role="status">
      <h1 className="tf-h1">This link isn&rsquo;t valid</h1>
      <p className="tf-lede">
        We couldn&rsquo;t find a registration at this address. Check that the whole link was copied from your email: each link shows one registration.
      </p>
      <Link className="dc-btn dc-btn--accent tf-wide" href="/events">
        Find events
      </Link>
      <Link className="dc-btn dc-btn--ghost tf-wide" href="/me/tickets">
        My tickets
      </Link>
    </div>
  );
}

/**
 * "Cancel my registration", then the question, with the way to keep it.
 * `open`: asked straight away (the email's link), the question brought into view.
 */
function Withdraw({ token, label, question, open = false, onDone, onChanged, small = false }) {
  const [asking, setAsking] = useState(open);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const ask = useRef(null);

  // Opened by the email's link: the question is where the eye goes (below the event on a phone).
  useEffect(() => {
    if (!open) return;
    const el = ask.current;
    try {
      el?.scrollIntoView?.({ block: "center" });
    } catch {
      /* not in a browser */
    }
    el?.focus({ preventScroll: true });
  }, [open]);

  const go = async () => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      onDone(await requestsApi.withdraw(token));
    } catch (error) {
      const p = describeRequestError(error);
      if (p.kind === "gone" || p.kind === "changed") onChanged(p.kind, p.request || null);
      else setProblem({ tone: p.kind === "limit" ? "calm" : "error", title: "We couldn't cancel your registration", text: p.message });
      setBusy(false);
      setAsking(false);
    }
  };

  return (
    <>
      {asking ? (
        <div className="cl-leave rq-leave" role="group" aria-label="Cancel your registration">
          <p ref={ask} tabIndex={-1}>
            {question}
          </p>
          <div className="cl-leave-actions">
            <button type="button" className="dc-btn dc-btn--sm dc-btn--ghost" onClick={go} disabled={busy}>
              {busy ? (
                <>
                  <Spinner />
                  Cancelling…
                </>
              ) : (
                "Yes, cancel it"
              )}
            </button>
            <button type="button" className="dc-btn dc-btn--sm dc-btn--ghost" onClick={() => setAsking(false)} disabled={busy}>
              Keep my registration
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={small ? "dc-btn dc-btn--sm dc-btn--ghost" : "dc-btn dc-btn--ghost tf-wide"} onClick={() => setAsking(true)}>
          {label}
        </button>
      )}
      <PayNote problem={problem} />
    </>
  );
}

/** What the person registered with: their name, the ticket, when. */
function Facts({ request, withWhen = true }) {
  // The steps (pending) already say when it was sent.
  const sent = withWhen ? formatWhen(request.submittedAt) : null;
  if (!request.fullName && !request.ticketType && !sent) return null;
  return (
    <dl className="rg-dl rq-facts">
      {request.fullName ? (
        <div>
          <dt>Name</dt>
          <dd>{request.fullName}</dd>
        </div>
      ) : null}
      {request.ticketType ? (
        <div>
          <dt>Ticket</dt>
          <dd>{request.ticketType.name}</dd>
        </div>
      ) : null}
      {sent ? (
        <div>
          <dt>Registered</dt>
          <dd>{sent} IST</dd>
        </div>
      ) : null}
    </dl>
  );
}

/** "Fri 18 Dec, 21:04" (Figma W12.6's step line); empty when missing. */
const stamp = (iso) => (iso ? `${formatDay(iso)}, ${formatTime(iso)}` : "");

/**
 * Figma W12.6: where an application is, as three choice cards -- sent (with when), the club reviewing (now; with
 * the event's `decide_by` when the club gave one, Q34), the decision by email.
 */
function Steps({ request }) {
  const by = formatDay(request.event.decideBy);
  const steps = [
    { key: "sent", title: "Application sent", text: stamp(request.submittedAt) || null, state: "done" },
    { key: "review", title: "Club is reviewing", text: by ? `Decisions by ${by}` : "You’ll hear by email", state: "now" },
    { key: "decision", title: "Decision emailed to you", text: "Accepted → ticket attached", state: "next" },
  ];
  return (
    <ol className="rq-steps" aria-label="Where your registration is">
      {steps.map((st) => (
        <li key={st.key} className={`rq-step is-${st.state}`} aria-current={st.state === "now" ? "step" : undefined}>
          <span className="rq-step-dot" aria-hidden="true" />
          <span className="rq-step-words">
            <span className="rq-step-title">{st.title}</span>
            {st.text ? <span className="rq-step-text">{st.text}</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The registration as it stands: its chip, its title, what it means, and what can be done now. */
function Status({ request, token, askToCancel = false, onWithdrawn, onChanged, notice }) {
  const heading = useRef(null);
  const e = request.event;
  const club = clubName(e.club);
  const clubMid = clubName(e.club, { start: false });
  const href = eventLink(e);
  const chip = statusWord(request);
  const back = href ? (
    <Link className="dc-btn dc-btn--ghost tf-wide" href={href}>
      Back to the event
    </Link>
  ) : null;
  const findMore = (
    <Link className="dc-btn dc-btn--ghost tf-wide" href="/events">
      Find other events
    </Link>
  );
  const myTickets = (
    <Link className="dc-btn dc-btn--accent tf-wide" href="/me/tickets">
      My tickets
    </Link>
  );

  // A status changed here (cancelled, or found changed): its title takes the focus.
  useEffect(() => {
    if (notice) heading.current?.focus({ preventScroll: true });
  }, [notice, request.status]);

  let title;
  let tone = "";
  let body = null;
  let actions = null;
  let after = null;

  switch (request.status) {
    case "pending":
      // Figma W12.6: "Your application", "{event} · {club}", the three steps, then "Edit my answers" (when the
      // club lets answers be changed: `answers_url`) and "Withdraw", side by side.
      title = "Your application";
      body = <p className="tf-lede">{[e.name, e.club?.name].filter(Boolean).join(" · ")}</p>;
      after = (
        <div className="rq-row">
          {request.answersUrl ? (
            <a className="dc-btn dc-btn--sm dc-btn--ghost" href={request.answersUrl}>
              Edit my answers
            </a>
          ) : null}
          <Withdraw
            token={token}
            small
            label="Withdraw"
            question={`Cancel your registration? ${club} won't review it any more. You can register again while registration is open.`}
            open={askToCancel}
            onDone={onWithdrawn}
            onChanged={onChanged}
          />
        </div>
      );
      break;
    case "approved":
      tone = "good";
      if (request.ticketId) {
        title = "You're in";
        body = (
          <p className="tf-lede">
            {club} confirmed your registration for <strong>{e.name}</strong>. Your ticket is in your email too.
          </p>
        );
        actions = (
          <>
            <Link className="dc-btn dc-btn--accent tf-wide" href={`/tickets/${encodeURIComponent(request.ticketId)}`}>
              View your ticket
            </Link>
            {back}
          </>
        );
      } else if (request.pay) {
        const by = formatWhen(request.pay.payBy);
        const amount = request.pay.amount > 0 ? rupees(request.pay.amount) : null;
        title = "Your registration is confirmed";
        body = (
          <p className="tf-lede">
            {amount ? `Pay ${amount}` : "Pay"}
            {by ? (
              <>
                {" "}
                by <strong>{by} IST</strong>
              </>
            ) : null}{" "}
            to get your ticket for <strong>{e.name}</strong>.{by ? " Your ticket is held for you until then." : ""}
          </p>
        );
        actions = (
          <Link className="dc-btn dc-btn--accent tf-wide" href={`/claim/${encodeURIComponent(request.pay.claimToken)}`}>
            {amount ? `Pay ${amount}` : "Pay now"}
          </Link>
        );
        after = (
          <Withdraw
            token={token}
            label="I can’t come — cancel my registration"
            question="Cancel your registration? Your ticket will go to someone else, and you can't undo this."
            open={askToCancel}
            onDone={onWithdrawn}
            onChanged={onChanged}
          />
        );
      } else {
        title = "Your registration is confirmed";
        body = <p className="tf-lede">Look in your email for your ticket, or for the link to pay for it.</p>;
        actions = (
          <>
            {myTickets}
            {back}
          </>
        );
      }
      break;
    case "declined":
      title = "Your registration wasn't confirmed";
      body = (
        <>
          <p className="tf-lede">
            Thank you for your interest in <strong>{e.name}</strong>. {club} couldn&rsquo;t confirm your registration this time.
          </p>
          {request.declineNote ? (
            <p className="tf-lede rq-note">
              <span>{club} said:</span> {request.declineNote}
            </p>
          ) : null}
        </>
      );
      actions = (
        <>
          <Link className="dc-btn dc-btn--accent tf-wide" href="/events">
            Find other events
          </Link>
          {back}
        </>
      );
      break;
    case "withdrawn":
      title = "You cancelled your registration";
      body = (
        <p className="tf-lede">
          {club} won&rsquo;t review it any more. If you change your mind, you can register again while registration is open.
        </p>
      );
      actions = (
        <>
          {href ? (
            <Link className="dc-btn dc-btn--accent tf-wide" href={eventPath(e, "register")}>
              Register again
            </Link>
          ) : null}
          {back}
        </>
      );
      break;
    case "lapsed":
      title = "Your registration has expired";
      body = (
        <p className="tf-lede">
          {club} confirmed your registration for <strong>{e.name}</strong>, but it wasn&rsquo;t paid in time. If registration is still open, you can register
          again.
        </p>
      );
      actions = (
        <>
          {back}
          {findMore}
        </>
      );
      break;
    case "closed":
      if (request.closedReason === "registered_directly") {
        tone = "good";
          title = "You're registered";
        body = (
          <p className="tf-lede">
            You have a ticket for <strong>{e.name}</strong> already.
          </p>
        );
        actions = (
          <>
            {myTickets}
            {back}
          </>
        );
        break;
      }
      title = "This registration is closed";
      body =
        request.closedReason === "event_cancelled" ? (
          <p className="tf-lede">
            <strong>{e.name}</strong> was cancelled. We&rsquo;ve emailed you about it.
          </p>
        ) : (
          <p className="tf-lede">
            <strong>{e.name}</strong> ended before {clubMid} could confirm your registration.
          </p>
        );
      actions = (
        <>
          {/* A deleted event has no page to go back to. */}
          {request.closedReason === "event_deleted" ? null : back}
          {findMore}
        </>
      );
      break;
    default:
      title = "Your registration";
      body = <p className="tf-lede">Check your email for the latest from {clubMid} about your registration.</p>;
      actions = back;
  }

  return (
    <div className={`tf-flow rq-status${tone ? ` is-${tone}` : ""}`}>
      {notice ? (
        <p className="rq-notice" role="status">
          {notice}
        </p>
      ) : null}
      {chip && request.status !== "pending" ? <p className={`tk-pill rq-chip${request.status === "approved" ? " is-good" : ""}`}>{chip}</p> : null}
      <h1 className="tf-h1" ref={heading} tabIndex={-1}>
        {title}
      </h1>
      {body}
      {request.answersNeeded && (request.status === "pending" || request.status === "approved") ? (
        <AnswersNeededNote needed={request.answersNeeded} what={request.ticketId ? "ticket" : "registration"} className="rq-answers" />
      ) : null}
      {request.status === "pending" ? <Steps request={request} /> : null}
      {request.status !== "pending" ? <Facts request={request} /> : null}
      {actions}
      {after}
    </div>
  );
}

/**
 * `askToCancel`: the address had `?withdraw=1` (the email's "Cancel my
 * registration" link). Asked once, for the registration as it first loads.
 */
export default function RequestStatus({ token, askToCancel = false }) {
  const [load, setLoad] = useState({ status: "loading", request: null, problem: null });
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState(null);
  // Whether the email's cancel link still asks: only until the first registration that loads is shown.
  const [asks, setAsks] = useState(askToCancel);

  useEffect(() => {
    let alive = true;
    setLoad((s) => (s.status === "error" ? { ...s, status: "loading" } : s));
    Promise.resolve()
      .then(() => requestsApi.byToken(token))
      .then(
        (request) => alive && setLoad({ status: "ready", request, problem: null }),
        (error) => {
          if (!alive) return;
          const p = describeRequestError(error);
          setLoad({ status: p.kind === "gone" ? "gone" : "error", request: null, problem: p });
        },
      );
    return () => {
      alive = false;
    };
  }, [token, attempt]);

  // The question was asked (or there was nothing to cancel): the address forgets `?withdraw=1`, and so does a reload.
  const shown = load.status === "ready" || load.status === "gone";
  useEffect(() => {
    if (!askToCancel || !shown) return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("withdraw")) {
        url.searchParams.delete("withdraw");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      /* not in a browser */
    }
  }, [askToCancel, shown]);

  const withdrawn = (next) => {
    setAsks(false);
    setNotice("Your registration was cancelled.");
    setLoad((s) => ({ ...s, request: next || { ...s.request, status: "withdrawn" } }));
  };
  // Cancelling found it changed (decided meanwhile: 409 REQUEST_NOT_WITHDRAWABLE, with the registration as
  // it stands) or gone: show it as it is now (read again when the refusal didn't carry it) and say so.
  const changed = (kind, now = null) => {
    setAsks(false);
    if (kind === "gone") {
      setLoad({ status: "gone", request: null, problem: null });
      return;
    }
    setNotice("Your registration changed meanwhile, so it wasn't cancelled. Here's where it stands now.");
    if (now) setLoad({ status: "ready", request: now, problem: null });
    else setAttempt((a) => a + 1);
  };

  let body;
  if (load.status === "loading" && !load.request) body = <Skeleton />;
  else if (load.status === "gone") body = <NotFound />;
  else if (load.status === "error" && !load.request)
    body = (
      <ErrorState
        title="Your registration didn't load"
        message={
          load.problem?.kind === "limit"
            ? load.problem.message
            : "We couldn't reach MyOtherApp to read this registration. Check your connection and try again."
        }
        onRetry={() => setAttempt((a) => a + 1)}
      />
    );
  else
    body = (
      <Status
        request={load.request}
        token={token}
        askToCancel={asks && cancellable(load.request)}
        onWithdrawn={withdrawn}
        onChanged={changed}
        notice={notice}
      />
    );

  return (
    <SitePage>
      <div className="dc-wrap tk tf rq" data-dark="">
        <nav className="tk-crumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/me/tickets">My tickets</Link>
            </li>
            <li aria-current="page">Application</li>
          </ol>
        </nav>
        <div className="tf-flow">{body}</div>
      </div>
    </SitePage>
  );
}
