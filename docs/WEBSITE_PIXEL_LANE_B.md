# Website pixel — lane B (W5 topics, W6 clubs, W7.2 speaker, W9 search)

Second pixel lane beside `feat/event-page-redesign`, on `feat/event-pixel-b` (from 40ea513), worktree
`moa_events_wt/event-pixel-b`. Same method and pass rule as docs/WEBSITE_PIXEL.md §6.1 (box edges ±1px, exact colours,
identical copy or an approved mask, mean ≤ 2.0, light and dark, a state counts only when all 6 frames pass).

## How this lane runs
- Refs: the 60 frames exported with the Figma REST images endpoint at scale 1 (`e2e/figma-refs/W5.*`, `W6.*`, `W7.2*`,
  `W9.*`), ids from WEBSITE_PIXEL.md §1.
- Previews: `src/dev-preview/laneB.jsx` (`PREVIEWS_B`, spread at the end of registry.jsx), fixtures carry Figma's copy.
- Dev server: `PX_PORT=3025 e2e/tools/dev_server.sh`; run `PX_BASE=http://localhost:3025 PX_EDGES=1 e2e/tools/pixel_all.sh 'W9\.'`.
- My rows are appended at the end of frames.txt, pixel_masks.txt (after "lane B") and api-stubs.json.
- Styles: everything new is in `src/styles/browse.css` (imported after games.css); the old W9 block left discover.css.
- Spec reading: a small script dumped each frame's node tree from `GET /v1/files/…/nodes?ids=` (boxes, fills, type).

## Results

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W9.1 Search — Results | 1.02 / 0.95 | 0.69 / 0.68 | 1.97 / 1.76 | **passes**, 0 edges off; Q6 tablet footer mask |
| W9.2 Search — No results | 1.09 / 0.95 | 0.58 / 0.53 | 1.95 / 1.71 | **passes**, 0 edges off; Q6 tablet footer mask |
| W7.2 Speaker page | 0.80 / 0.70 | 0.51 / 0.47 | 1.91 / 1.69 | **passes** with the Follow mask (Q-B2, pending) and Q6 |

## Built

### W9 search (searchpage.jsx, searchalert.jsx, app/search/page.jsx)
- No breadcrumb (the frames draw none); the 42-tall ink-outlined search bar; "Results for “q”" Display 36 (30 on
  tablet/phone); tabs All / Events / Clubs / Speakers / Topics / Posts (the last three only with a count); events show
  one row (3 cards desk, 2 tablet, 3 list items phone) under "N events" with "All events →"; clubs as
  "Name · place" chips; "More matches" holds speakers ("Kevin T. — Flutter developer") and topics ("Topic: Mobile").
- No results (W9.2): "No results for “q”", "Did you mean {suggestion}?", the Try card (Fewer words — “first word”
  when there are several; Browse {related topic} events; Any city instead of near you → /events?q=), the alert card
  "Get an email when there’s a {first word} event" + Alert me (POST /event-alerts `{kind: "search", filters: {q}}`;
  signed out it asks for an address first), "Popular now / People are searching" chips.
- The route reads `GET /api/v1/discover/search?q=` (new, optional; failures ignored) through `parseSearchExtras`.

### W7.2 speaker page (speakerpage.jsx, utils/speakers.js parseTalk)
- Trail Home › Speakers › name (Figma's Breadcrumb: `src/components/discover/trail.jsx`, `.fc-crumbs`); "Speakers" is
  not a link until W7.1 exists (G83).
- Head: 56 avatar (initials in Bebas 26 on the sunken fill), name Display 60/57 (36 tablet/phone), "headline · city",
  link tags "LinkedIn ↗" / "GitHub ↗". Bio as Body 16 ink. The old "Speaker" eyebrow, facts line, topic chips and
  talk posters are gone (the frame draws none).
- "Speaking next / Upcoming talks": a card per talk — talk title, "event · Sun 20 Dec · 10:30 · room · city",
  Register (→ /events/{ref}/register). "Past talks / Slides and recordings": a row per talk to its event, with
  "event · 14 Oct · slides · recording" (slides and recording link out above the row's own link), and the arrow.
- "Is this you? Claim and edit this profile." (→ /speakers/me) while the profile is unclaimed.
- Follow (with its count) kept at the head's right: masked, Q-B2.

## Shared files touched (merge notes)
- `src/dev-preview/registry.jsx`: one import + `...PREVIEWS_B` at the end of PREVIEWS.
- `src/app/layout.jsx`: `import "@/styles/browse.css"` after games.css.
- `src/styles/discover.css`: the W9 search block (`.sr .dc-crumbs` … `.sr-tabs`) removed, replaced by a pointer line.
- `src/server/discover.js`: `getSearchExtras(q)` appended at the end.
- `src/utils/speakers.js`: parseTalk reads `room`, `city`, `slides_url`, `recording_url`.
- No changes to the header, footer, cards or tokens.

## Owner questions (with recommendations)
- **Q-B1 W9 search extras:** Speakers and Posts tabs, "Did you mean", the related topic in "Try" and "People are
  searching" need data the API doesn't send. Built on an optional `GET /discover/search?q=` (each part hidden without
  it). Recommendation: the backend adds it (see backend asks).
- **Q-B2 W7.2 Follow:** Figma's speaker page has no Follow; the site has speaker follows (and followers get told of new
  talks). Kept at the head's right, masked. Recommendation: keep it and add it to the frame.
- **Q-B3 W7.2 "Speakers" crumb:** there is no speakers directory (W7.1, G83), so the crumb is text, not a link.
  Recommendation: build W7.1, then link it.
- **Q-B4 W7.2 topic chips:** the old page listed the speaker's topics; the frame has none, so they're gone from the page
  (still in the structured data). Recommendation: approve.
- **Q-B5 W9.2 "Any city instead of near you":** search already looks everywhere; the line opens /events?q= (the events
  list for the words, whose place the reader can change). Recommendation: keep the line; or drop it.

## Backend asks
- `GET /api/v1/discover/search?q=` → `{suggestion, speakers: [{slug, name, headline}], speakers_total, posts_total,
  related_topic: {slug, name}, popular: [{label, q}]}`; every field optional.
- `POST /api/v1/event-alerts` accepting `{kind: "search", filters: {q}}` (a word alert).
- Speaker talks (`GET /speakers/{slug}` → `talks.upcoming/past[]`): `room`, `city` (the event's), `slides_url`,
  `recording_url`; and `date` as the talk's own start time when it has a slot.

## Resume here (stopped on the owner's word, 11 Dec)
- Passing (6/6, 0 edges off): **W9.1, W9.2, W7.2** (W7.2 counts once Q-B2 is approved). Commit e522628.
- Not started in code: W5.1, W5.2, W5.3, W6.1, W6.2, W6.3, W6.4 (refs are on disk; no previews, frames.txt rows or masks yet).
- W5.1 findings (for the next session):
  - Layout (desk): trail; "Browse by topic" Display 60/57 (36/36 tablet/phone); lede Body 16 `--dc-text`
    "Events and clubs grouped by what you want to learn or build."; grid 4 × 282×300 cards, gap 24 (tablet 2 cols gap
    20; phone 2 cols gap 10, cards hug their height); main gap 40/32/24; padding as W7.2.
  - Topic Card: 1px line, r16; poster 200 tall, full card width; body padding 0 16 16, gap 4: name Display/S 26,
    examples Body 14 `--dc-text` (fixture: the topic's description, "Web, apps, cloud, security"), count 12/600 teal
    ("46 upcoming", or "Next: 9 Jan" — needs `next_event_at` on the topic, backend ask — or "Past events").
  - Poster art = Figma's Poster component (Cover aspect, 600×200) in four themes cycling by index: Lime 44:455
    (arcs), Sky 44:481 (sunburst), Ink 44:511 (rings), Slate 44:568 (dots). Constraints SCALE/SCALE: the 600×200 art
    is stretched to the card's width with strokes NOT scaled → export each component as SVG (REST format=svg), use
    preserveAspectRatio="none" + vector-effect="non-scaling-stroke". Dark: ink #242a28, blue #7fbbe8, Sky bg #151918,
    dots #eef1ee / lime.
  - The frame's grey line "Counts never show “0”: …" is a designer's note: don't render it; mask it and ask (Q-B6).
- Tooling: `fdump.py` (frame tree via the nodes API), `rows.py` (per-band diff; ignores masks), `ink.py` (glyph rows)
  were scratch scripts, not committed; the nodes endpoint is `GET /v1/files/HWxdE3fIrxxKkVdZvjIqLF/nodes?ids=`.
