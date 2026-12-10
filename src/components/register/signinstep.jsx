"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/auth/context";
import { CODE_LENGTH, clock, describeAuthError, digitsOf, emptyCode, looksLikeEmail, waitFrom } from "@/auth/email";
import { CodeBoxes } from "../auth/emailfields";
import { ErrorText } from "./fields";
import Turnstile, { TURNSTILE_SITE_KEY } from "../auth/turnstile";
import { Spinner } from "./finishpayment";

/**
 * Register, step 1 (Figma W11.1, owner Q41): "Sign in to register — No password, we email you a code".
 * The address gets a six-digit code (POST /auth/email/login-code), typed back here (POST /auth/email/login)
 * for the same session a password sign-in gives; or Google, through the sign-in sheet. Signing in stays
 * optional (G16): "Continue as guest" under the card goes on to the details as before.
 *
 * Signed in, the flow moves on by itself (the account fills in the details). A new address makes the account,
 * named from the details when typed (`full_name`, batch 19). With NEXT_PUBLIC_TURNSTILE_SITE_KEY set, Cloudflare
 * Turnstile's token goes with the code request; a resend waits 60 seconds here (the API ignores one inside a minute).
 */
export default function SignInStep({ email: initial = "", name = "", onEmail, onGuest, autoFocus = true }) {
  const auth = useAuth();
  const [email, setEmail] = useState(initial);
  const [view, setView] = useState("email"); // "email" | "code"
  const [code, setCode] = useState(emptyCode);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [wait, setWait] = useState(0);
  // Turnstile's token (only with a site key), and two-step sign-in's authenticator code when the account has it on.
  const [human, setHuman] = useState(null);
  const [totp, setTotp] = useState(null);
  const check = useRef(null);
  const input = useRef(null);
  const boxes = useRef(null);

  useEffect(() => {
    if (autoFocus && view === "email") input.current?.focus({ preventScroll: true });
    if (view === "code") boxes.current?.focus();
  }, [view, autoFocus]);

  // "Send again" waits out the server's once-a-minute rule.
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const say = (error, flow) => {
    if (error?.response?.status === 404) {
      setProblem({ message: "Signing in with a code isn't available just now. Continue with Google, or as a guest." });
      return;
    }
    const p = describeAuthError(error, flow);
    setProblem(p);
    if (p.kind === "wait") setWait(waitFrom(p));
  };

  const send = async (e) => {
    e?.preventDefault();
    if (busy) return;
    if (!looksLikeEmail(email)) {
      setProblem({ field: true, message: email.trim() ? "That doesn't look like an email address. Check it for typos." : "Enter your email address." });
      input.current?.focus();
      return;
    }
    if (TURNSTILE_SITE_KEY && !human) {
      setProblem({ message: "One moment — checking this is a person, not a bot. Try again in a second." });
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await auth.sendLoginCode(email, human);
      onEmail?.(email.trim());
      setCode(emptyCode());
      setView("code");
      setWait(waitFrom(null));
    } catch (error) {
      say(error, "code");
    } finally {
      // A token is good once: the next send asks for a new one.
      if (TURNSTILE_SITE_KEY) check.current?.reset();
      setBusy(false);
    }
  };

  const signIn = async (typed) => {
    const value = typeof typed === "string" ? typed : code.join("");
    if (busy) return;
    if (digitsOf(value).length !== CODE_LENGTH) {
      setProblem({ field: true, message: `Enter the ${CODE_LENGTH}-digit code from the email.` });
      boxes.current?.focus();
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await auth.codeSignIn({ email, code: value, fullName: name, totpCode: totp ? digitsOf(totp) || totp.trim() : null });
    } catch (error) {
      const p = describeAuthError(error, "totp");
      // Two-step sign-in on: the same code again, with the authenticator's.
      if (p.kind === "totp" || p.fields?.totp) {
        setTotp((t) => (t === null ? "" : t));
        setProblem({ message: p.fields?.totp || p.message });
        return;
      }
      say(error, "code");
      setCode(emptyCode());
      boxes.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const terms = (
    <p className="rg-signin-terms">
      By continuing you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>. We only use your email for
      tickets and things you ask for.
    </p>
  );
  const guest = (
    <p className="rg-signin-guest">
      <button type="button" className="rg-textbtn" onClick={onGuest}>
        Continue as guest
      </button>
    </p>
  );

  if (view === "code") {
    return (
      <form className="rg-signin" noValidate onSubmit={(e) => (e.preventDefault(), signIn())} aria-labelledby="rg-code-label">
        <div className="rg-field">
          <p className="rg-label" id="rg-code-label">
            The code we sent to <strong>{email.trim()}</strong>
          </p>
          <CodeBoxes
            ref={boxes}
            value={code}
            onChange={setCode}
            onComplete={signIn}
            labelledBy="rg-code-label"
            error={problem?.message || null}
            errorId="rg-code-err"
            disabled={busy}
          />
          <ErrorText id="rg-code-err" error={totp === null ? problem?.message || null : null} />
        </div>
        {totp !== null ? (
          <div className="rg-field">
            <label className="rg-label" htmlFor="rg-signin-totp">
              Code from your authenticator app
            </label>
            <input
              id="rg-signin-totp"
              className="rg-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={totp}
              onChange={(e) => setTotp(e.target.value)}
              aria-describedby="rg-totp-err"
              autoFocus
            />
            <ErrorText id="rg-totp-err" error={problem?.message || null} />
          </div>
        ) : null}
        <button type="submit" className="dc-btn rg-go rg-signin-go" disabled={busy}>
          {busy ? (
            <>
              <Spinner />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </button>
        <p className="rg-signin-again">
          <button type="button" className="rg-textbtn" onClick={() => (setView("email"), setProblem(null))}>
            Use another email
          </button>
          {" · "}
          {wait > 0 ? (
            <span>Send again in {clock(wait)}</span>
          ) : (
            <button type="button" className="rg-textbtn" onClick={send}>
              Send again
            </button>
          )}
        </p>
        {terms}
        {guest}
      </form>
    );
  }

  return (
    <form className="rg-signin" noValidate onSubmit={send} aria-label="Sign in with your email">
      <div className={`rg-field${problem?.field ? " is-invalid" : ""}`}>
        <label className="rg-label" htmlFor="rg-signin-email">
          Email
        </label>
        <input
          ref={input}
          id="rg-signin-email"
          className="rg-input"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (problem) setProblem(null);
          }}
          aria-invalid={problem?.field ? true : undefined}
          aria-describedby="rg-signin-err"
        />
        <ErrorText id="rg-signin-err" error={problem?.message || null} />
      </div>
      <button type="submit" className="dc-btn rg-go rg-signin-go" disabled={busy}>
        {busy ? (
          <>
            <Spinner />
            Sending…
          </>
        ) : (
          "Email me a code"
        )}
      </button>
      <Turnstile ref={check} onToken={setHuman} />
      {auth.enabled ? (
        <>
          <p className="rg-signin-or">or</p>
          <button type="button" className="dc-btn rg-signin-google" onClick={() => auth.openSignIn({ reason: "register" })}>
            Continue with Google
          </button>
        </>
      ) : null}
      {terms}
      {guest}
    </form>
  );
}
