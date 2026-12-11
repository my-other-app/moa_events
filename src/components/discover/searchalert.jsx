"use client";

import { useState } from "react";
import { discoverApi } from "@/api/discover";
import { useAuth } from "@/auth/context";

/**
 * W9.2's alert card: "Get an email when there's a {word} event" + "Alert me" (POST /event-alerts, a search alert on
 * the first word). Signed in, the account's address is used; signed out, pressing it asks for an address first
 * (double opt-in). An older API (404/405) says alerts aren't here yet.
 */
export function SearchAlert({ word }) {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const [asking, setAsking] = useState(false);
  const [email, setEmail] = useState("");
  const [s, setS] = useState({ busy: false, done: null, error: null });
  const send = () => {
    setS({ busy: true, done: null, error: null });
    discoverApi.eventAlert({ kind: "search", filters: { q: word }, label: word, ...(signedIn ? {} : { email: email.trim() }) }).then(
      (r) => setS({ busy: false, done: r.status === "active" ? "active" : "confirm", error: null }),
      (err) => {
        const st = err?.response?.status;
        const error = st === 404 || st === 405 ? "Email alerts aren't available yet." : st === 422 ? "Check the address." : "Couldn't set up the alert just now. Try again.";
        setS({ busy: false, done: null, error });
      }
    );
  };
  const submit = (e) => {
    e.preventDefault();
    if (s.busy) return;
    if (!signedIn && !asking) return setAsking(true);
    send();
  };
  return (
    <form className="sr-alert" onSubmit={submit}>
      <p className="sr-alert-line">{`Get an email when there’s a ${word} event`}</p>
      {s.done ? (
        <p className="sr-alert-done" role="status">
          {s.done === "active" ? "Done. We'll email you." : "Check your email to confirm the alert."}
        </p>
      ) : (
        <div className="sr-alert-go">
          {asking ? (
            <input className="sr-alert-input" type="email" required autoFocus autoComplete="email" aria-label="Your email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          ) : null}
          <button type="submit" className="dc-btn dc-btn--accent" disabled={s.busy}>
            {s.busy ? "Saving…" : "Alert me"}
          </button>
        </div>
      )}
      {s.error ? (
        <p className="sr-alert-error" role="alert">
          {s.error}
        </p>
      ) : null}
    </form>
  );
}
