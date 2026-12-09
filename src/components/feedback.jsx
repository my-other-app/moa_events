"use client";

import { useEffect, useState } from "react";

import { errorLine, liveApi } from "@/api/live";

/** Before batch 9 the server cut written answers at 1000 characters; it now takes at most 300 (422 ANSWER_TOO_LONG). */
const OLD_TEXT_MAX = 1000;
/** The server's own count: spaces tidied (runs made one, ends trimmed). */
const tidyLength = (v) => String(v || "").replace(/\s+/g, " ").trim().length;
/** A text question's limit: its own `max_length`, else the form's `text_max_length`, else the older server's. */
const limitOf = (q, survey) => {
  const n = Number(q.max_length ?? survey.text_max_length);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : OLD_TEXT_MAX;
};

/**
 * The feedback survey a guest's email links to: a few taps, one send. Its
 * server half (src/app/feedback/...) hands over the event, the registration
 * and the link's key (`?k=`).
 */
const Feedback = ({ eventId, registrationId, k = "" }) => {
  const [survey, setSurvey] = useState(null);
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [tooLong, setTooLong] = useState({});
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let alive = true;
    liveApi
      .fetchSurvey(eventId, registrationId, k)
      .then((s) => alive && (setSurvey(s), setDone(s.submitted)))
      .catch((e) => alive && setError(errorLine(e, "This link does not work. Open the one from your email.")));
    return () => {
      alive = false;
    };
  }, [eventId, registrationId, k]);

  const set = (key, value) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setTooLong((t) => (t[key] ? { ...t, [key]: null } : t));
  };
  const submit = async (e) => {
    e.preventDefault();
    if (Object.keys(answers).length === 0) return setError("Answer at least one question.");
    const over = Object.fromEntries(
      survey.questions.filter((q) => q.kind === "text" && tidyLength(answers[q.key]) > limitOf(q, survey)).map((q) => [q.key, `At most ${limitOf(q, survey)} characters.`])
    );
    if (Object.keys(over).length) {
      setTooLong(over);
      return setError(null);
    }
    setBusy(true);
    setError(null);
    try {
      const r = await liveApi.submitSurvey(eventId, registrationId, k, answers);
      setUnlocked(r?.certificate_unlocked === true);
      setDone(true);
    } catch (err) {
      const data = err?.response?.data;
      // Batch 9: a written answer over the limit, said under its own field.
      if (err?.response?.status === 422 && data?.error_code === "ANSWER_TOO_LONG" && data.errors && typeof data.errors === "object") {
        setTooLong(Object.fromEntries(Object.entries(data.errors).map(([key, msg]) => [key, typeof msg === "string" ? msg : "This answer is too long."])));
        setError(data.message || "Keep each written answer shorter.");
      } else {
        setError(errorLine(err, "That did not send. Try again."));
      }
    } finally {
      setBusy(false);
    }
  };

  // Figma W14.1: one 640px column in the site's frame, a Bebas question, labelled fields, one lime button.
  if (error && !survey) {
    return (
      <div className="dc-wrap fb" data-dark="">
        <h1 className="fb-title">This link doesn&rsquo;t work</h1>
        <p className="fb-lede" role="alert">
          {error}
        </p>
      </div>
    );
  }
  if (!survey) return <div className="dc-wrap fb" data-dark="" aria-busy="true" />;

  if (done) {
    return (
      <div className="dc-wrap fb" data-dark="">
        <h1 className="fb-title">Thank you{survey.first_name ? `, ${survey.first_name}` : ""}.</h1>
        <p className="fb-lede">{survey.club_name || "The organisers"} read every reply.</p>
        {unlocked ? <p className="fb-lede fb-cert">Your certificate is unlocked. It&rsquo;s in your email and under My tickets.</p> : null}
      </div>
    );
  }

  return (
    <div className="dc-wrap fb" data-dark="">
      <h1 className="fb-title">How was {survey.event_name}?</h1>
      <p className="fb-lede">Two minutes, {survey.first_name || "friend"}. It shapes the next one.</p>
      {/* Batch 9: the club gives certificates once the guest has answered. */}
      {survey.certificate_after_feedback === true && survey.certificate?.unlocked !== true ? <p className="fb-lede fb-cert">Finishing unlocks your certificate.</p> : null}
      <form className="fb-form" onSubmit={submit} noValidate>
        {survey.questions.map((q) => (
          <div key={q.key} className="fb-q">
            {q.kind === "text" ? (
              <label className="fb-label" htmlFor={`sq-${q.key}`}>
                {q.label}
              </label>
            ) : (
              <p className="fb-label" id={`sq-${q.key}`}>
                {q.label}
              </p>
            )}
            {q.kind === "rating" && (
              <div className="fb-stars" role="group" aria-labelledby={`sq-${q.key}`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className={Number(answers[q.key]) >= n ? "is-on" : ""} aria-label={`${n} of 5`} aria-pressed={Number(answers[q.key]) === n} onClick={() => set(q.key, n)}>
                    ★
                  </button>
                ))}
              </div>
            )}
            {q.kind === "nps" && (
              <>
                <div className="fb-scale" role="group" aria-labelledby={`sq-${q.key}`}>
                  {Array.from({ length: 11 }, (_, n) => (
                    <button key={n} type="button" className={answers[q.key] === n ? "is-on" : ""} aria-pressed={answers[q.key] === n} onClick={() => set(q.key, n)}>
                      {n}
                    </button>
                  ))}
                </div>
                <div className="fb-scale-legend">
                  <span>Not likely</span>
                  <span>Very likely</span>
                </div>
              </>
            )}
            {q.kind === "text" && (
              <>
                <textarea
                  id={`sq-${q.key}`}
                  className="fb-text"
                  maxLength={limitOf(q, survey)}
                  aria-invalid={tooLong[q.key] ? true : undefined}
                  aria-describedby={`sq-${q.key}-count${tooLong[q.key] ? ` sq-${q.key}-err` : ""}`}
                  value={answers[q.key] || ""}
                  onChange={(e) => set(q.key, e.target.value)}
                />
                <p className="fb-count" id={`sq-${q.key}-count`}>{`${(answers[q.key] || "").length} / ${limitOf(q, survey)}`}</p>
                {tooLong[q.key] ? (
                  <p className="fb-error" id={`sq-${q.key}-err`} role="alert">
                    {tooLong[q.key]}
                  </p>
                ) : null}
              </>
            )}
          </div>
        ))}
        {error && (
          <p className="fb-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="fb-send" disabled={busy}>
          {busy ? "Sending…" : "Send feedback"}
        </button>
      </form>
    </div>
  );
};

export default Feedback;
