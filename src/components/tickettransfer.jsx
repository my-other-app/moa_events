"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ticketTransferApi } from "@/api/tickettransfer";
import { describeTransferError, transferRefusal } from "@/utils/tickettransfer";
import { formatDate, formatTime } from "@/utils/format";
import { SitePage } from "./discover/chrome";
import { Spinner } from "./register/finishpayment";

/**
 * /tickets/{code}/transfer — "Give your ticket to someone" (Figma W12.3; backend batch 14).
 * The holder, signed in (`/transfer/mine/{code}`) or by the ticket's emailed
 * link (`?s=`, `/transfer/ticket/{code}`), offers the ticket to an email
 * address; it moves when they accept, with a fresh code, and this one stops
 * working then. Once only; the club can switch it off; the cutoff is final;
 * speaker and staff tickets stay put (the API's `refusal` says which).
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const when = (iso) => (iso ? `${formatDate(iso)} · ${formatTime(iso)} IST` : null);

function InfoIcon() {
  return (
    <svg className="tf-alert-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function Crumbs() {
  return (
    <nav className="tk-crumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href="/me/tickets">My tickets</Link>
        </li>
        <li aria-current="page">Transfer</li>
      </ol>
    </nav>
  );
}

/** The offer is out: who it went to, until when, and taking it back. */
function Sent({ pending, onTakeBack, busy, problem, back }) {
  const until = when(pending?.expires_at);
  return (
    <>
      <h1 className="tf-h1" tabIndex={-1}>
        Transfer sent
      </h1>
      <p className="tf-lede">
        We&rsquo;ve emailed {pending?.to_email_masked || pending?.to_email || "them"}. The ticket moves to them when they accept{until ? `, by ${until}` : ""}. Until
        then it&rsquo;s still yours and still works.
      </p>
      {problem ? (
        <p className="tf-problem" role="alert">
          {problem}
        </p>
      ) : null}
      <button type="button" className="dc-btn tf-wide" onClick={onTakeBack} disabled={busy}>
        {busy ? (
          <>
            <Spinner /> Taking it back…
          </>
        ) : (
          "Take it back"
        )}
      </button>
      <Link className="tf-back" href={back}>
        Back to your ticket
      </Link>
    </>
  );
}

export default function TicketTransfer({ ticketid, s = "" }) {
  const back = `/tickets/${encodeURIComponent(ticketid)}`;
  const [load, setLoad] = useState({ status: "loading", state: null });
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState(null);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(null);
  const ref = useRef(null);
  const heading = useRef(null);
  const nameId = useId();
  const emailId = useId();

  useEffect(() => {
    let alive = true;
    ticketTransferApi.state(ticketid, s).then(
      (state) => alive && setLoad({ status: "ready", state }),
      (error) => {
        if (!alive) return;
        const p = describeTransferError(error);
        setLoad({ status: p.reason === "forbidden" ? "forbidden" : "error", state: null, message: p.message });
      },
    );
    return () => {
      alive = false;
    };
  }, [ticketid, s, attempt]);

  const state = load.state;
  const pending = state?.pending || null;
  const reason = refused || (state && !state.can_transfer && !pending ? state.refusal : null);

  useEffect(() => {
    if (pending) heading.current?.focus?.({ preventScroll: true });
  }, [pending]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const to = email.trim();
    if (!EMAIL.test(to)) {
      setEmailError("Enter their email address, like name@example.com.");
      return;
    }
    setBusy(true);
    setProblem(null);
    setEmailError(null);
    // One offer however many times the button is pressed (the API answers a repeat with the same transfer).
    if (!ref.current) ref.current = `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const out = await ticketTransferApi.start(ticketid, { toEmail: to, toName: name.trim(), clientRef: ref.current }, s);
      setLoad({ status: "ready", state: { ...state, can_transfer: false, refusal: "transfer_pending", pending: out.transfer || { to_email: to } } });
    } catch (error) {
      const p = describeTransferError(error);
      if (p.reason) setRefused(p.reason);
      else if (p.field === "email") setEmailError(p.message);
      else setProblem(p.message);
    } finally {
      setBusy(false);
    }
  };

  const takeBack = async () => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await ticketTransferApi.cancel(ticketid, s);
      ref.current = null;
      setAttempt((a) => a + 1);
    } catch (error) {
      setProblem(describeTransferError(error).message || "We couldn’t take it back. Try again.");
    } finally {
      setBusy(false);
    }
  };

  let main;
  if (load.status === "loading")
    main = (
      <div className="tf-skel" role="status" aria-label="Loading">
        <span className="dc-skel tf-skel-title" />
        <span className="dc-skel tf-skel-line" />
      </div>
    );
  else if (load.status === "forbidden")
    main = (
      <>
        <h1 className="tf-h1">Sign in to transfer your ticket</h1>
        <p className="tf-lede">Only the person the ticket belongs to can pass it on. Sign in with the account you registered with, or use the link in your ticket email.</p>
        <Link className="dc-btn tf-wide" href="/me/tickets">
          My tickets
        </Link>
      </>
    );
  else if (load.status === "error")
    main = (
      <>
        <h1 className="tf-h1">Your ticket didn&rsquo;t load</h1>
        <p className="tf-lede">{load.message || "Check your connection and try again."}</p>
        <button type="button" className="dc-btn tf-wide" onClick={() => setAttempt((a) => a + 1)}>
          Try again
        </button>
      </>
    );
  else if (pending) main = <Sent pending={pending} onTakeBack={takeBack} busy={busy} problem={problem} back={back} />;
  else if (reason)
    main = (
      <>
        <h1 className="tf-h1">You can&rsquo;t transfer this ticket</h1>
        <p className="tf-lede">{transferRefusal(reason, { cutoffAt: state?.cutoff_at })}</p>
        <Link className="dc-btn tf-wide" href={back}>
          Back to your ticket
        </Link>
      </>
    );
  else
    main = (
      <>
        <h1 className="tf-h1">Give your ticket to someone</h1>
        {/* Figma says "Yours stops working straight away"; it stops when they accept (batch 14), so the page says so (Q49). */}
        <p className="tf-lede">They get the ticket in their name. Yours stops working once they accept.</p>
        <form className="tf-form" onSubmit={submit} noValidate>
          <div className="tf-field">
            <label className="tf-label" htmlFor={nameId}>
              Their name
            </label>
            <input id={nameId} className="rg-input tf-input" type="text" autoComplete="off" maxLength={100} placeholder="Arjun Menon" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className={`tf-field${emailError ? " is-invalid" : ""}`}>
            <label className="tf-label" htmlFor={emailId}>
              Their email
            </label>
            <input
              id={emailId}
              className="rg-input tf-input"
              type="email"
              inputMode="email"
              autoComplete="off"
              required
              maxLength={254}
              placeholder="arjun.m@example.com"
              value={email}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? `${emailId}-err` : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailError(null);
              }}
            />
            {emailError ? (
              <p className="tf-error" id={`${emailId}-err`}>
                {emailError}
              </p>
            ) : null}
          </div>
          <div className="tf-alert" role="note">
            <InfoIcon />
            <div>
              <p className="tf-alert-title">The club may check ID at the door</p>
              <p className="tf-alert-text">Make sure the name matches what they&rsquo;ll carry.</p>
            </div>
          </div>
          {problem ? (
            <p className="tf-problem" role="alert">
              {problem}
            </p>
          ) : null}
          <button type="submit" className="dc-btn dc-btn--accent tf-wide" disabled={busy}>
            {busy ? (
              <>
                <Spinner /> Transferring…
              </>
            ) : (
              "Transfer ticket"
            )}
          </button>
        </form>
      </>
    );

  return (
    <SitePage>
      <div className="dc-wrap tk tf" data-dark="">
        <Crumbs />
        <div className="tf-flow" ref={heading}>
          {main}
        </div>
      </div>
    </SitePage>
  );
}
