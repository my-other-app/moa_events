"use client";

import { useEffect, useState } from "react";

import { errorLine, liveApi } from "@/api/live";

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

  const set = (key, value) => setAnswers((a) => ({ ...a, [key]: value }));
  const submit = async (e) => {
    e.preventDefault();
    if (Object.keys(answers).length === 0) return setError("Answer at least one question.");
    setBusy(true);
    setError(null);
    try {
      await liveApi.submitSurvey(eventId, registrationId, k, answers);
      setDone(true);
    } catch (err) {
      setError(errorLine(err, "That did not send. Try again."));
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
      </div>
    );
  }

  return (
    <div className="dc-wrap fb" data-dark="">
      <h1 className="fb-title">How was {survey.event_name}?</h1>
      <p className="fb-lede">Two minutes, {survey.first_name || "friend"}. It shapes the next one.</p>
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
            {q.kind === "text" && <textarea id={`sq-${q.key}`} className="fb-text" maxLength={1000} value={answers[q.key] || ""} onChange={(e) => set(q.key, e.target.value)} />}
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
