"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/auth/context";
import { storeGuestTokens } from "@/auth/session";
import { ticketTransferApi } from "@/api/tickettransfer";
import { apiFailure } from "@/utils/ticketing";
import { inviteRefusal } from "@/utils/tickettransfer";
import { parseQuestions, validateAnswers } from "@/utils/register";
import { visibleQuestions } from "@/utils/conditions";
import { formatDate, formatTime } from "@/utils/format";
import { SitePage } from "./discover/chrome";
import { QuestionField, TextField } from "./register/fields";
import { Spinner } from "./register/finishpayment";

/**
 * /tickets/transfer?t=<token> — a ticket someone passed on (backend batch 14).
 * The invite email links here. It says who sent which event's ticket, asks
 * for the new holder's name (and the event's questions, when it has any),
 * and accepts: signed in under the invited address, or as a guest (a guest
 * session comes back, as on registering). Signed in under another address,
 * the API refuses (SIGNED_IN_AS_OTHER) unless it is taken as a guest.
 * No frame draws it: it follows W12.3's column.
 */
const when = (iso) => (iso ? `${formatDate(iso)} · ${formatTime(iso)} IST` : null);

export default function TransferAccept({ token }) {
  const auth = useAuth();
  const [load, setLoad] = useState(token ? { status: "loading", invite: null } : { status: "refused", reason: "invalid" });
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const signedIn = auth.ready && auth.status === "signed-in" && Boolean(auth.user);
  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    ticketTransferApi.preview(token).then(
      (invite) => {
        if (!alive) return;
        if (!invite.acceptable) setLoad({ status: "refused", reason: invite.reason || invite.status || "invalid", invite });
        else {
          setLoad({ status: "ready", invite });
          setName((n) => n || invite.to_name || "");
        }
      },
      (error) => alive && setLoad({ status: "error", message: apiFailure(error).message }),
    );
    return () => {
      alive = false;
    };
  }, [token, attempt, signedIn]);

  const invite = load.invite;
  const questions = useMemo(() => parseQuestions(invite?.questions), [invite]);
  const shown = visibleQuestions(questions, answers);
  const mismatch = signedIn && invite?.signed_in_as && invite.signed_in_as.matches === false;

  const accept = async (asGuest = false) => {
    if (busy) return;
    const next = validateAnswers(questions, answers);
    if (!name.trim()) next.name = "Enter your full name.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setProblem(null);
    const details = {};
    for (const q of shown) if (typeof answers[q.key] === "string" && answers[q.key] !== "") details[q.key] = answers[q.key];
    try {
      const out = await ticketTransferApi.accept(token, { fullName: name.trim(), phone: phone.trim(), answers: questions.length ? details : null, asGuest });
      if (out.auth_token) storeGuestTokens(out.auth_token);
      setDone(out);
    } catch (error) {
      const f = apiFailure(error);
      const reason = typeof f.errors?.reason === "string" ? f.errors.reason : null;
      if (f.code === "SIGNED_IN_AS_OTHER") setProblem(`You’re signed in as ${auth.user?.email || "someone else"}. Take it as a guest, or sign in as ${invite.to_email}.`);
      else if (f.code === "RECIPIENT_REGISTERED") setProblem("You already have a ticket for this event, so this one can’t be yours too.");
      else if (f.code === "TRANSFER_CANCELLED" || f.code === "TRANSFER_EXPIRED" || (f.status === 409 && reason)) setLoad({ status: "refused", reason: f.code === "TRANSFER_CANCELLED" ? "cancelled" : f.code === "TRANSFER_EXPIRED" ? "expired" : reason, invite });
      else if (f.status === 400 && f.errors) setErrors(Object.fromEntries(Object.entries(f.errors).filter(([, v]) => typeof v === "string")));
      else setProblem(f.network ? "We couldn’t reach MyOtherApp. Check your connection and try again." : f.message || "Something went wrong. Try again.");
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
  else if (load.status === "error")
    main = (
      <>
        <h1 className="tf-h1">This transfer didn&rsquo;t load</h1>
        <p className="tf-lede">{load.message || "Check your connection and try again."}</p>
        <button type="button" className="dc-btn tf-wide" onClick={() => setAttempt((a) => a + 1)}>
          Try again
        </button>
      </>
    );
  else if (done) {
    const ticketHref = done.ticket_id ? `/tickets/${encodeURIComponent(done.ticket_id)}` : "/me/tickets";
    main = (
      <>
        <h1 className="tf-h1">The ticket is yours</h1>
        <p className="tf-lede">
          {invite?.event?.name ? `You’re going to ${invite.event.name}. ` : ""}It&rsquo;s in your name now, with its own QR code, and we&rsquo;ve emailed it to you.
        </p>
        <Link className="dc-btn dc-btn--accent tf-wide" href={ticketHref}>
          See your ticket
        </Link>
      </>
    );
  } else if (load.status === "refused") {
    const words = inviteRefusal(load.reason);
    main = (
      <>
        <h1 className="tf-h1">{words.title}</h1>
        <p className="tf-lede">{words.text}</p>
        <Link className="dc-btn tf-wide" href={load.reason === "accepted" ? "/me/tickets" : "/events"}>
          {load.reason === "accepted" ? "My tickets" : "Find events"}
        </Link>
      </>
    );
  } else {
    const facts = [invite.event?.name, when(invite.event?.starts_at), invite.ticket_type].filter(Boolean).join(" · ");
    main = (
      <>
        <h1 className="tf-h1">{invite.from_name ? `${invite.from_name} sent you a ticket` : "Someone sent you a ticket"}</h1>
        <p className="tf-lede">{facts}</p>
        <form
          className="tf-form rg"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            accept(false);
          }}
        >
          <TextField name="name" label="Your full name" required optionalMark={false} value={name} error={errors.name} onChange={setName} inputProps={{ autoComplete: "name", maxLength: 100 }} />
          <TextField name="phone" label="Phone" hint="Only for event-day updates" value={phone} onChange={setPhone} inputProps={{ type: "tel", autoComplete: "tel", maxLength: 15 }} />
          {shown.map((q) => (
            <QuestionField key={q.key} question={q} value={answers[q.key] ?? ""} error={errors[q.key]} onChange={(v) => setAnswers((a) => ({ ...a, [q.key]: v }))} />
          ))}
          {mismatch ? (
            <div className="tf-alert" role="note">
              <div>
                <p className="tf-alert-title">This ticket was sent to {invite.to_email}</p>
                <p className="tf-alert-text">You&rsquo;re signed in as {invite.signed_in_as.email}. Take it as a guest under the address it was sent to, or sign in with that address.</p>
              </div>
            </div>
          ) : null}
          {problem ? (
            <p className="tf-problem" role="alert">
              {problem}
            </p>
          ) : null}
          {mismatch ? (
            <button type="button" className="dc-btn dc-btn--accent tf-wide" disabled={busy} onClick={() => accept(true)}>
              {busy ? <Spinner /> : null} Take it as a guest
            </button>
          ) : (
            <button type="submit" className="dc-btn dc-btn--accent tf-wide" disabled={busy}>
              {busy ? <Spinner /> : null} Accept the ticket
            </button>
          )}
        </form>
      </>
    );
  }

  return (
    <SitePage>
      <div className="dc-wrap tk tf" data-dark="">
        <div className="tf-flow">{main}</div>
      </div>
    </SitePage>
  );
}
