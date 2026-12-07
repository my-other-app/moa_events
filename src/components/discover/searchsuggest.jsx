"use client";

import { useEffect, useState } from "react";
import { ANYWHERE, discoverApi } from "@/api/discover";
import { CITIES, cityEventsPath } from "@/seo/cities";
import { formatWhen } from "@/utils/format";
import { eventHref } from "@/utils/cover";

/*
 * The header search's suggestions (W0.2a): while two or more characters are
 * typed, a few events and clubs whose names match (the API's ?q=), and the
 * city pages whose names do. Arrow keys move, Enter opens, Escape closes;
 * Enter with nothing chosen shows every result (/search). Read a moment
 * after typing stops; an older answer never replaces a newer one.
 */

export const SUGGEST_MIN = 2;
const WAIT_MS = 200;
const EACH = 3;

/** City pages whose name (or another name for the place) starts a word in the box. */
export function cityMatches(q) {
  const w = q.trim().toLowerCase();
  if (w.length < SUGGEST_MIN) return [];
  return CITIES.filter((c) => [c.name, ...c.also].some((n) => n.toLowerCase().startsWith(w)))
    .slice(0, EACH)
    .map((c) => ({ id: `city-${c.slug}`, group: "Pages", label: `Events in ${c.name}`, href: cityEventsPath(c) }));
}

/** [{id, group, label, detail, href}] for the words, filled in as the reads come back. */
export function useSuggestions(q) {
  const [state, setState] = useState({ for: "", items: [] });
  const words = q.trim();
  useEffect(() => {
    if (words.length < SUGGEST_MIN) return undefined;
    let live = true;
    const t = setTimeout(async () => {
      const quiet = (p) => p.catch(() => null);
      const [events, clubs] = await Promise.all([
        quiet(discoverApi.events({ q: words }, ANYWHERE, { offset: 0, limit: EACH })),
        quiet(discoverApi.clubs({ q: words }, ANYWHERE, { offset: 0, limit: EACH })),
      ]);
      if (!live) return;
      const items = [
        ...(events?.items || []).slice(0, EACH).map((e) => ({ id: `event-${e.id}`, group: "Events", label: e.name, detail: formatWhen(e.starts_at), href: eventHref(e) })),
        ...cityMatches(words),
        ...(clubs?.items || []).slice(0, EACH).map((c) => ({ id: `club-${c.slug || c.id}`, group: "Clubs", label: c.name, detail: c.location_name || "", href: `/clubs/${encodeURIComponent(c.slug)}` })),
      ];
      setState({ for: words, items });
    }, WAIT_MS);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [words]);
  return words.length >= SUGGEST_MIN && state.for === words ? state.items : [];
}

/** The list under the box: grouped, one option active, with the keys spelled out. */
export function Suggestions({ id, items, active, onPick }) {
  if (!items.length) return null;
  let last = null;
  return (
    <div className="dc-suggest">
      <ul id={id} role="listbox" aria-label="Suggestions">
        {items.map((s, i) => {
          const head = s.group !== last ? s.group : null;
          last = s.group;
          return (
            <li key={s.id} role="presentation">
              {head ? (
                <span className="dc-suggest-group" aria-hidden="true">
                  {head}
                </span>
              ) : null}
              <a
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                className={`dc-suggest-item${i === active ? " is-active" : ""}`}
                href={s.href}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  onPick(s);
                }}
              >
                <span>{s.label}</span>
                {s.detail ? <small>{s.detail}</small> : null}
              </a>
            </li>
          );
        })}
      </ul>
      <p className="dc-suggest-keys" aria-hidden="true">
        ↵ open · ↑↓ move · Esc close · Enter on the box shows all results
      </p>
    </div>
  );
}
