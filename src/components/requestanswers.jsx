"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { requestsApi } from "@/api/requests";
import { REQUEST_ANSWER_REASONS, answersErrors, answersPayload, changeAnswer, describeRequestAnswersError, shownQuestions, startAnswers } from "@/utils/answers";
import { hasConditions } from "@/utils/conditions";
import { fieldId, revealNote } from "@/utils/register";
import { ErrorState } from "./discover/bits";
import { SitePage } from "./discover/chrome";
import { InvalidLink, Onward, Panel, Problem, Skeleton, asEvent } from "./answers";
import { Spinner } from "./register/finishpayment";
import { QuestionField } from "./register/fields";
import { Summary } from "./register/summary";

/**
 * /requests/{token}/answers: an applicant changes the answers of a registration the club is still reviewing
 * (backend BATCH23; the request page's "Edit my answers", `answers_url`). The status link's token is the only
 * credential:
 *
 *   GET /registration-requests/{token}/answers   the event, the form's questions, the answers given
 *   PUT the same, {answers}                       replaces them all (400 names the ones to fix; 409
 *                                                 REQUEST_NOT_EDITABLE with errors.reason once it can't)
 *
 * Every question of the registration form is shown, prefilled, by the form's own renderer (QuestionField),
 * checks and visibility rule (conditional questions come and go as answers change).
 */

const focusField = (key) => {
  const el = typeof document !== "undefined" ? document.getElementById(fieldId(`q:${key}`)) : null;
  if (!el) return;
  try {
    el.scrollIntoView({ block: "center" });
  } catch {
    /* not in a browser */
  }
  el.focus({ preventScroll: true });
};

const withStatus = (page, token) => ({ ...page, requestHref: page.requestHref || `/requests/${encodeURIComponent(token)}` });

function Locked({ page, reason }) {
  return (
    <Panel icon="alert" title="Your answers can’t be changed now" actions={<Onward page={page} />}>
      <p className="rg-closed-text">{REQUEST_ANSWER_REASONS[reason] || REQUEST_ANSWER_REASONS.not_pending}</p>
    </Panel>
  );
}

function Saved({ page }) {
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <Panel icon="check" tone="good" title="Your answers are saved" actions={<Onward page={page} />} heading={heading}>
      <p className="rg-closed-text">
        {page.event.orgName || "The organisers"} {page.event.orgName ? "sees" : "see"} your new answers when {page.event.orgName ? "it reviews" : "they review"} your
        registration for <strong>{page.event.name}</strong>.
      </p>
    </Panel>
  );
}

function Form({ page, token, onSaved, onLocked, onInvalid }) {
  const form = useMemo(() => startAnswers(page), [page]);
  const [values, setValues] = useState(form.values);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [revealed, setRevealed] = useState(() => new Set());
  const [revealSaid, setRevealSaid] = useState("");
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  const shown = useMemo(() => shownQuestions(form, values), [form, values]);
  const errors = useMemo(() => answersErrors(form, values), [form, values]);
  const branching = useMemo(() => hasConditions(form.questions), [form]);

  const setAnswer = (key) => (v) => {
    const next = changeAnswer(form, values, key, v);
    setValues(next.values);
    setServerErrors((s) => {
      const gone = [key, ...next.removed.map((q) => q.key)].filter((x) => x in s);
      if (!gone.length) return s;
      const rest = { ...s };
      gone.forEach((x) => delete rest[x]);
      return rest;
    });
    setProblem((p) => (p?.kind === "fields" ? p : null));
    if (!next.added.length && !next.removed.length) return;
    setRevealed(new Set(next.added.map((q) => q.key)));
    setRevealSaid(revealNote(next.added, next.removed) || "");
  };
  const leave = (key) => () => {
    if (!values[key]) return;
    setTouched((t) => (t[key] ? t : { ...t, [key]: true }));
  };
  const errorFor = (key) => serverErrors[key] || (touched[key] ? errors[key] : null) || null;

  const submit = async (e) => {
    e.preventDefault();
    if (sending.current) return;
    const bad = shown.map((q) => q.key).filter((key) => errors[key]);
    if (bad.length) {
      setTouched((t) => ({ ...t, ...Object.fromEntries(bad.map((key) => [key, true])) }));
      setProblem({ kind: "check", title: "Check the highlighted answers" });
      focusField(bad[0]);
      return;
    }
    sending.current = true;
    setBusy(true);
    setProblem(null);
    try {
      const after = await requestsApi.saveAnswers(token, answersPayload(form, values));
      onSaved(after);
    } catch (error) {
      const p = describeRequestAnswersError(error, shown.map((q) => q.key));
      if (p.kind === "closed") return onLocked(p.reason);
      if (p.kind === "invalid") return onInvalid();
      if (p.kind === "fields") {
        setServerErrors(p.fields);
        setProblem({ kind: "fields", title: "Check the highlighted answers", text: p.message });
        focusField(shown.map((q) => q.key).find((key) => p.fields[key]));
      } else {
        setProblem({ kind: p.kind, tone: p.kind === "limit" ? "calm" : null, title: "Your answers weren’t saved", text: p.message });
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <form className="rg-form an-form" noValidate onSubmit={submit} aria-labelledby="ra-title">
      <header className="rg-step-head">
        <h1 id="ra-title" className="rg-h1">
          Edit your answers
        </h1>
        <p className="rg-lede">
          For your registration for <strong>{page.event.name}</strong>. {page.event.orgName || "The organisers"} {page.event.orgName ? "hasn’t" : "haven’t"} decided
          yet, so you can change any answer until {page.event.orgName ? "it does" : "they do"}.
        </p>
      </header>
      <div className="rg-fields an-fields">
        {shown.map((q) => (
          <QuestionField
            key={q.key}
            question={q}
            value={values[q.key] || ""}
            error={errorFor(q.key)}
            onChange={setAnswer(q.key)}
            onBlur={leave(q.key)}
            revealed={revealed.has(q.key)}
          />
        ))}
        {branching ? (
          <p className="dc-sr" role="status" aria-live="polite">
            {revealSaid}
          </p>
        ) : null}
      </div>
      <Problem problem={problem} />
      <div className="an-actions">
        <button type="submit" className="dc-btn rg-go" disabled={busy}>
          {busy ? (
            <>
              <Spinner />
              Saving…
            </>
          ) : (
            "Save my answers"
          )}
        </button>
      </div>
    </form>
  );
}

function Body({ page, token, onInvalid }) {
  const [locked, setLocked] = useState(page.status === "open" ? null : page.reason);
  const [saved, setSaved] = useState(null);
  if (saved) return <Saved page={saved} />;
  if (locked) return <Locked page={page} reason={locked} />;
  return <Form page={page} token={token} onSaved={(after) => setSaved(withStatus(after || page, token))} onLocked={setLocked} onInvalid={onInvalid} />;
}

export default function RequestAnswers({ token }) {
  const [load, setLoad] = useState({ status: "loading", page: null, problem: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoad((s) => (s.status === "error" ? { ...s, status: "loading" } : s));
    Promise.resolve()
      .then(() => requestsApi.answers(token))
      .then(
        (page) => alive && setLoad({ status: "ready", page: withStatus(page, token), problem: null }),
        (error) => {
          if (!alive) return;
          const p = describeRequestAnswersError(error);
          setLoad({ status: p.kind === "invalid" ? "invalid" : "error", page: null, problem: p });
        },
      );
    return () => {
      alive = false;
    };
  }, [token, attempt]);

  let body;
  if (load.status === "invalid") body = <InvalidLink />;
  else if (load.status === "error")
    body = (
      <ErrorState
        title="Your answers didn’t load"
        message={load.problem?.kind === "limit" ? load.problem.message : "We couldn’t reach MyOtherApp to open this link. Check your connection and try again."}
        onRetry={() => setAttempt((a) => a + 1)}
      />
    );
  else if (load.status !== "ready") body = <Skeleton />;
  else
    body = (
      <div className="rg-layout">
        <Summary event={asEvent(load.page.event)} club={load.page.event.orgName ? { name: load.page.event.orgName } : null} place={false} />
        <div className="rg-main">
          <Body page={load.page} token={token} onInvalid={() => setLoad({ status: "invalid", page: null, problem: null })} />
        </div>
      </div>
    );

  return (
    <SitePage>
      <div className="dc-wrap rg an" data-dark="">
        {body}
      </div>
    </SitePage>
  );
}
