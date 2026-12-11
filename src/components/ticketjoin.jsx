"use client";

import { useEffect, useState } from "react";
import { eventsApi } from "@/api/events";
import { formatDay, formatTime } from "@/utils/format";
import { parseOnlineJoin } from "@/utils/onlinejoin";

/**
 * An online event's join link on the ticket page (Q37; backend batch 17 §8). The ticket's own `online_join`
 * when it came (the signed-in holder), else GET …/join, signed in or with the emailed link's `s` (the online
 * reminder email links to /tickets/{id}?s=…). While it isn't open yet, it is asked again when it opens (within
 * the next day), so a page left open turns into the link at 15 minutes before the start.
 */
export function useOnlineJoin(ticketid, { initial = null, online = false, signature = null, skip = false } = {}) {
  const [fetched, setFetched] = useState(null);
  const [tick, setTick] = useState(0);
  const fromTicket = tick === 0 ? parseOnlineJoin(initial) : null;
  const ask = !skip && Boolean(ticketid) && !fromTicket && (online || Boolean(signature));

  useEffect(() => {
    if (!ask) return undefined;
    let alive = true;
    eventsApi.fetchJoin(ticketid, signature).then((j) => alive && setFetched(j));
    return () => {
      alive = false;
    };
  }, [ask, ticketid, signature, tick]);

  const join = skip ? null : fromTicket || fetched;

  // Not open yet: ask again as it opens (a few seconds after, so the server agrees), if that's within a day.
  const opensAt = join?.status === "not_yet" && join.opensAt ? Date.parse(join.opensAt) : NaN;
  useEffect(() => {
    if (!Number.isFinite(opensAt)) return undefined;
    const wait = opensAt - Date.now() + 5000;
    if (wait > 24 * 3600 * 1000) return undefined;
    const t = setTimeout(() => setTick((n) => n + 1), Math.max(1000, wait));
    return () => clearTimeout(t);
  }, [opensAt]);

  return join;
}

const when = (iso) => (iso ? `${formatDay(iso)}, ${formatTime(iso)}` : "");

/** The join card: the link while it is open, else when it will be, or why there is none. */
export function JoinCard({ join }) {
  if (!join || join.status === "unavailable") return null;
  const on = join.platform ? `on ${join.platform}` : "online";
  let body;
  if (join.status === "open")
    body = (
      <>
        <p className="tk-join-text">The link is open{join.endsAt ? ` until ${formatTime(join.endsAt)}` : ""}.</p>
        <a className="dc-btn dc-btn--accent tk-join-btn" href={join.joinUrl} target="_blank" rel="noopener noreferrer">
          Join {join.platform ? `on ${join.platform}` : "now"}
        </a>
      </>
    );
  else if (join.status === "not_yet")
    body = <p className="tk-join-text">The join link shows here {join.opensAt ? `from ${when(join.opensAt)}` : "shortly before it starts"}, 15 minutes before the start.</p>;
  else if (join.status === "ended") body = <p className="tk-join-text">This event has ended.</p>;
  else body = <p className="tk-join-text">The organisers haven&rsquo;t added the join link yet. It shows here as soon as they do.</p>;
  return (
    <section className="tk-join" aria-label="Join the event">
      <p className="tk-join-title">Join {on}</p>
      {body}
    </section>
  );
}
