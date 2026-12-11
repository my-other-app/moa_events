"use client";

import { useState } from "react";
import { eventsApi } from "@/api/events";

/**
 * "Apple Wallet" under the ticket (Figma W12.1): the pass is read with the
 * ticket's token, then handed to the browser as a .pkpass (Safari offers to
 * add it to Wallet; elsewhere it downloads). A failure is said under the row.
 */
export function WalletButton({ ticketid, label = "Apple Wallet" }) {
  const [state, setState] = useState("idle"); // idle | busy | failed
  const add = async () => {
    if (state === "busy") return;
    setState("busy");
    try {
      const blob = await eventsApi.fetchWalletPass(ticketid);
      const url = URL.createObjectURL(new Blob([blob], { type: "application/vnd.apple.pkpass" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `ticket-${ticketid}.pkpass`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setState("idle");
    } catch {
      setState("failed");
    }
  };
  return (
    <>
      <button type="button" className="ep-action" onClick={add} disabled={state === "busy"} aria-describedby={state === "failed" ? `tk-wallet-${ticketid}` : undefined}>
        {label}
      </button>
      {state === "failed" ? (
        <p className="tk-download-error" id={`tk-wallet-${ticketid}`} role="alert">
          Couldn&rsquo;t get the Wallet pass. Try again in a moment.
        </p>
      ) : null}
    </>
  );
}
