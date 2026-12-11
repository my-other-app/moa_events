"use client";

import { useEffect, useRef, useState } from "react";
import { ticketingApi } from "@/api/ticketing";
import { rupees } from "@/utils/register";
import { forgetTicketing } from "./tickets";
import { Summary } from "./summary";

/**
 * In line for a full event (Figma W11.7 "Joined the waitlist"): the place
 * (`position`), what happens if a spot opens (the club's WhatsApp updates
 * only when it sends them; the hold is the waiting list's `offerHours`) and
 * "Leave the waitlist", which asks once more in place. `entry` is the
 * viewer's live waiting entry; `onLeft()` after leaving.
 *
 * Figma's lede adds "— usually 20–40 before the day": said only when the
 * waiting list sends `typical_openings` (§6.4 Q22, backend ask).
 */
export default function OnWaitlist({ event, club, entry, offerHours = null, usually = null, onLeft = null }) {
  const heading = useRef(null);
  const [leaving, setLeaving] = useState("idle"); // idle | confirm | busy
  const [problem, setProblem] = useState(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const n = entry?.position;
  const hours = Number.isInteger(offerHours) && offerHours > 0 ? offerHours : null;

  const leave = async () => {
    setLeaving("busy");
    setProblem(null);
    try {
      await ticketingApi.leaveWaitlist(String(event.id));
      forgetTicketing();
      setLeaving("idle");
      onLeft?.();
    } catch (error) {
      setLeaving("confirm");
      setProblem(
        error?.network
          ? "We couldn't reach MyOtherApp. Check your connection and try again."
          : "We couldn't take you off the list just now. Try again in a moment.",
      );
    }
  };

  return (
    <div className="rg-layout rg-done">
      <Summary event={event} club={club} price={event.has_fee ? (event.fee > 0 ? rupees(event.fee) : null) : "Free"} />
      <div className="rg-main rg-done-main">
        <p className="rg-done-kicker rg-done-kicker--wait">On the waitlist</p>
        <h1 className="rg-h1 rg-done-title" ref={heading} tabIndex={-1}>
          {n ? `You’re #${n} on the waitlist` : "You’re on the waitlist"}
        </h1>
        <p className="rg-lede rg-done-lede">
          Spots open when people cancel
          {usually ? ` — usually ${usually} before the day` : ""}.
        </p>
        <div className="rg-ifspot">
          <p className="rg-ifspot-title">If a spot opens</p>
          <ul>
            <li>• We email{club?.whatsapp_updates ? " and WhatsApp" : ""} you straight away</li>
            <li>• The spot is held for {hours ? `${hours} hour${hours === 1 ? "" : "s"}` : "a while"} — claim it in one tap</li>
            <li>• If you don&rsquo;t, it goes to the next person</li>
          </ul>
        </div>
        {leaving === "idle" ? (
          <button type="button" className="dc-btn rg-done-go" onClick={() => setLeaving("confirm")}>
            Leave the waitlist
          </button>
        ) : (
          <div className="wl-leave" role="group" aria-label="Leave the waitlist">
            <p>Leave the waitlist? You&rsquo;ll lose your place in line.</p>
            <div className="wl-leave-actions">
              <button type="button" className="dc-btn dc-btn--sm dc-btn--ghost" onClick={leave} disabled={leaving === "busy"}>
                {leaving === "busy" ? "Leaving…" : "Leave"}
              </button>
              <button type="button" className="rg-textbtn" onClick={() => setLeaving("idle")} disabled={leaving === "busy"}>
                Keep my place
              </button>
            </div>
          </div>
        )}
        {problem ? (
          <p className="wl-problem" role="alert">
            {problem}
          </p>
        ) : null}
      </div>
    </div>
  );
}
