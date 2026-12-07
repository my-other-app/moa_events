# Event page — design parity (W10)

The public event page (`/events/{slug}`) restyled to Figma file
`HWxdE3fIrxxKkVdZvjIqLF`, section **W10 "Event page — every state"**
(342:39312): 10 states × desktop 1440 / tablet 834 / phone 390 × light and dark,
plus the spec frame 343:52165. Reference PNGs are kept beside the app repo in
`docs/redesign/figma/event-page/W10.*.png`.

The event page itself was a restyle: its API calls, registration flow and SEO
tags are unchanged. The wider site redesign on this branch added a little:
the `/search` page and the header's search suggestions, `discoverApi.topics`
and `getCitySummaries` (both read existing endpoints); no backend change. The lists below cover two things. First, what the design shows
that the product doesn't have (**G** = missing feature, **D** = missing data);
nothing here was invented. Second, what the product has that the design left
out, and where each one now sits.

## What was built

Site-wide since the W10 work: the W0.1 header and menus, the footer and dark mode (G8, G9). The register flow (W11): see the W11 section at the end.

| Design piece | Where |
| --- | --- |
| Hero: 360×450 poster beside the title column (desktop); poster band above (tablet 280 tall, phone 170) | `eventpage.jsx` `.ep-layout`, `event-page.css` |
| Breadcrumb *Events › topic › This event* | `Crumbs` — same trail as the BreadcrumbList JSON-LD (first topic, not the city: see D1) |
| State / category / price chips | `Chips` (the state pill moved off the poster) |
| Club row: avatar 24, name, followers tag | `ClubRow` / co-host row |
| Bebas title (60 desktop, 38 phone), three fact lines (when · where · price and going) | `Facts` |
| Register card: eyebrow, Bebas price, spots meter, lime button, sub-line | `RegisterCard` (+ `CARD_EYEBROW`) |
| Phone: no card in the page, a fixed bottom bar with price, note and button | the same card, fixed below 768px |
| Sticky tabs (About · Agenda · Speakers · Venue · Organiser) | `SectionNav`; the Organiser tab only shows when there are two other sections |
| Overline section labels, agenda with IBM Plex Mono times, compact speakers, map 220px | `event-page.css`, `page.jsx` loads Plex Mono on this route only |
| Organiser card | `Organisers` (new section `#organiser`) |
| "More like this" rails, three cards across | `Rail` (eyebrow + Bebas heading + See all) |
| Top bands: live (pink, open the live room), ended (grey), cancelled (amber) | `LiveStrips`, `EndedNotice`, `CancelledNotice` |
| Dark tokens | `:root[data-theme="dark"] .ep` — see G8 |

States are driven by the existing `regState` (open, soon, full/waitlist,
approval, closed, live, ended, cancelled, registered/unpaid via `RegisterGo`).

## G — features the design shows that the product doesn't have

| # | In the design | What the page does instead |
| --- | --- | --- |
| G1 | **Follow** and **Message the club** buttons on the organiser card | "About the club" link to the club page, where Follow already lives. There's no public message-the-club flow. |
| G2 | **FAQ** tab and section | Left out; events have no FAQ field. Guidelines and Contact cover part of it. |
| G3 | Ended recap (07): stats, photos, ratings, slides/recordings, winners | Ended band and an "Event over" card only. No recap data on the public page. |
| G4 | Certificate download in the ended card | Not on the public page (certificates are in the app/ticket). |
| G5 | "You're going" (10): ticket QR, Bring a friend, Transfer, Cancel in the card | The card shows the existing signed-in states from `RegisterGo` (registered → view ticket). No QR, transfer or bring-a-friend here. |
| G6 | "Get told about the next one" (ended), "Tell me the new date" (cancelled) | Left out; there's no notify-me endpoint. The rails beneath point to what's next. |
| G7 | Walk-in note ("Walk-ins welcome if there's room") | Left out; there's no walk-in flag. |
| G8 | ~~Site-wide dark mode with a header toggle (W0.1)~~ | **Closed** (W0.1 build): the moon/sun in the desk header and "Dark mode" in the phone menu (`discover/theme.jsx`, `utils/theme.js`; kept in localStorage, set before paint). Only redesigned pages (a `[data-dark]` root) go dark; the others stay light and hide the switch. |
| G9 | ~~New site header and footer (W0)~~ | **Closed** (W0.1 build): wordmark with dot, Events menu (type · city · topic), outlined Sign in / Get the app, phone/tablet menu sheet; footer in the design's columns. Missing pages: G14. |
| G10 | Ticket types listed inside the register card (02) | `EventTickets` (types, prices, what's left, waiting list) sits directly under the card, unchanged. |
| G11 | Phone "Similar events nearby" as a stacked list with thumbnails | The same rail of event cards, one per row. |
| G12 | "Applications open" / "Apply" wording for approval events (04) | The product's own words: "Register" plus the approval note. |
| G13 | Events menu "By type": Hackathons, Workshops, Meetups, Talks, Competitions (W0.1a) | Events have no type field the public API exposes (the category facet is empty). The column lists the finder's real filters instead: In person, Online, Free, This week, All events. |
| G14 | Footer links to pages the site doesn't have: Hackathons, Run a hackathon, Customer stories, Guides, Compare, For sponsors, For colleges, Careers, Press, Changelog, Refund policy, Grievance officer; LinkedIn, Instagram, X | Left out until each page or account exists (W16–W31 draw most of them). The footer keeps Support, Developers API and the RSS feed. |
| G15 | ~~Header search says "Search events, clubs, topics" and opens a search overlay (W0.2)~~ | **Closed:** `/search` (W9) and the header's suggestions (W0.2) are built; what they can't cover is G89 and G91–G92. |
| G16 | Register starts with **Sign in** (email code or Google) as step 1 (W11.1) | Signing in stays optional: the guest path is unchanged and a quiet line offers signing in. The stepper shows the flow's own steps (Ticket, Details, Questions, Add-ons, Review). |
| G17 | **Pay** step choosing UPI, Card or Net banking (W11.3) | Razorpay's own checkout picks the method; the flow keeps one Pay button on Review. |
| G18 | Payment failed (W11.4): "Try again with UPI", "Pay by card instead", "Your ticket is held for 10 minutes" | The flow's own wording for a closed or failed checkout (`describePayment`) and its Try again; no per-method retry, no hold time (D12). |
| G19 | Application sent (W11.6): "We'll let you know by Mon 25 Jan" and a three-step explainer | The under-review note and the registration's page; there is no decision date (D11). |
| G20 | "Add to Apple Wallet" on You're going (W11.5) | Not on the website; Add to calendar and Share are kept. |
| G21 | "Share my name and email with this event's sponsors" (opt-in tickbox) | No sponsor-sharing consent exists. The club-updates tickbox stays where the club offers it. |
| G22 | "You're going!" as the done title | "You're in" kept (the flow's word across the site), under the design's "Registered" overline. |
| G23 | "Works offline" chip under the ticket's QR (W12.1) | Left out: the site has no service worker, so the ticket page doesn't work offline. Saying so would be untrue until it does (a PWA cache for /tickets/*). |
| G24 | "Apple Wallet" button on the ticket (W12.1) | Not built: the website has no wallet-pass endpoint to call (see G20). Calendar, Directions and Download are there. |
| G25 | "Transfer to someone" and /tickets/[id]/transfer (W12.1, W12.3) | No API to move a ticket to another person. |
| G26 | "Cancel my ticket" on the ticket page (W12.1, W12.2 with the exact refund) | Giving a ticket back works only from the email's signed link (/tickets/cancel?t=…); the ticket's own API doesn't send that link or token, and has no refund quote. Needs `cancel_url` (and a refund amount) on the ticket. |
| G27 | QR brightens the screen (wake-lock), countdowns, the ticket flying to the new name (W12 motion) | Not built: browsers can't raise brightness; the rest belong to G25 and W12.5. |
| G28 | Date line "Sun 20 Dec 2026 · 09:00 IST" | The site's own format ("20 Dec 2026 · 9:00 AM IST") is kept, as on every other page. |
| G29 | "Hackathons" chip on the 404 (W0.4a) | Left out: event types aren't in the API (G13). Events in Kochi, Clubs and Help are there. |
| G30 | "Status page" button on the 500 (W0.4b) | The site has no status page; "Go home" stands in. |
| G31 | "We've been told and are looking at it" (W0.4b) | Not said: error reporting (Sentry) isn't configured on prod, so it may not be true. Owner: set the Sentry DSN, then the line can go back. |
| G32 | W0.4c Offline and W0.4d Maintenance pages | Not built: the site has no service worker to show an offline page (G23) and no maintenance switch. |
| G33 | "Scan QR" button beside Check (W14.3) | Not built: no in-page camera scanner exists; the certificate's QR already opens /verify/{number} from any phone camera. Owner: build a scanner? |
| G34 | "Type: Participation" row on a genuine certificate (W14.4) | The verify API sends no certificate type. |
| G35 | "Think a certificate is fake? Report it — we'll check with the club" (W14.5) | No report flow exists. |
| G36 | "(verified club)" after the organiser | No verified flag on clubs (D2). |
| G37 | "Send anonymously" tickbox on feedback (W14.1) | The survey API has no anonymous option. |
| G38 | Choice questions ("Best session", "Would you come again?") as fields (W14.1) | The survey sends only rating, 0–10 and text questions; the page draws those three. |
| G39 | "Your certificate is ready either way" in the feedback lede | Not said: the page can't tell whether the event gives certificates. |
| G40 | "Certificate of participation" and "took part in" (W14.2) | The verify API sends no certificate type, so the card says "Certificate" and "For {event}, from {club}, issued {date}". |
| G41 | "Your certificate" as the title (W14.2) | The page is public to anyone with the link, so the event's name is the title. |
| G42 | "Name spelt wrong? Ask the club to reissue it — the old number stops verifying" (W14.2) | Not said: there's no reissue flow the page can point to. |
| G43 | One column with an event line, no event card (W12.2, W12.5, W12.6) | The cancel, claim and application pages keep the W11 event card beside them (the register flow's look), under the new breadcrumb. |
| G44 | "You get ₹199 back", refund timeline and "Cancel ticket and refund ₹199" (W12.2) | Giving a ticket back works only for free tickets; a paid one is refused with "write to the organiser" (no refunds on the site, and no refund quote from the API). |
| G45 | A list of cancel reasons, "only seen by you and our support team" (W12.2) | The reason is free text and the organisers see it; the page says so. |
| G46 | "Spot open" chip (W12.5) | Left out; the title says it. |
| G47 | "Decisions by Mon 25 Jan" in the steps, "Edit my answers" (W12.6) | No decision date (D11); answers can be added only when the club asks for more (the existing "Add them" note). |
| G48 | W12.3 Transfer | Not built: no API to move a ticket (G25). |
| G49 | W12.4 poster page: share chips (WhatsApp status, Instagram story, LinkedIn), "Top 3 sharers get a hoodie", "photo deleted after the event" | The existing poster maker is kept, with the breadcrumb only and no dark mode yet; there are no sharer rewards and no promise about photo deletion to show. |
| G50 | W15.1 Upcoming / Past / Waitlist tabs | Kept as sections on one page (Upcoming, Past, waiting requests); no tab state to link to. |
| G51 | W15.3 My certificates list | Not built: no API lists a person's certificates; each certificate is reached from its email link. |
| G52 | W15.4 Network & QR | In the app only (/network); no web API for contacts or a personal QR. |
| G53 | W15.5 Saved events and alerts | No saved-events or alert API on the web. |
| G54 | W15.6 Settings, W15.7 Privacy & data (download, delete account) | Not built: no web endpoints for settings, export or deletion; the app and support handle these. |
| G55 | W15 side column "View public profile" | The web session carries no profile handle, so it can't link to /u/{handle}. |
| G56 | W15 signed-in view in screenshots | Local sign-in is off (no Google client), so only the signed-out view was shot; the signed-in shell is covered by tests. |
| G57 | W1.1 hero art: one large drawn cover | The fan of real upcoming events (drawn covers when there are none) is kept: it opens real pages. |
| G58 | W1.1 "Near me" chip with a tick in the hero | The place is set by the search's "Change"; the chips under it are the busiest cities and Online. |
| G59 | W1.2 signed-in home: greeting, "Your next event is in 6 days" card, "New from clubs you follow", "Picked for you" | Not built. The home is one static page for everyone. No API gives events from followed clubs or picks for a person. The next-event card could come from /me's ticket list as a browser-only island; that is left for a later pass. |
| G60 | W1 footer: Partners column (For sponsors, For colleges), Hackathons, Customer stories, Guides, Compare, Careers, Press, Changelog, Refund policy, Grievance officer, social links | The pages don't exist yet (W18–W27), so the links are left out. |
| G61 | W1.1 type chips include "Online 53" | Online isn't a category in the API; it is a chip under the search, without a count. |
| G62 | W2.2 "Get these by email" alert box and "we'll email you when there's a new one" | No alerts API (also G53). |
| G63 | W2.5 "More filters" button that hides the dropdowns | The dropdowns stay in view on wide screens (each is labelled and keyboard-reachable); on a phone they are in the Filters sheet as before. |
| G64 | Applied-filter chips with × ("Kochi ×", "Clear all") | The chosen filters show as lime dropdowns and lime quick chips, with "Clear filters". |
| G65 | W2.2 "Also near Kochi: Thrissur and Kottayam are under 2 hours away" | No travel-time data; "Browse by city" is kept. |
| G66 | W2.4 skeleton cards while loading | The list dims while the next one loads (as before). |
| G67 | W3.2 state hub (/events/in/kerala) and "All of Kerala →" | No state route; the hub groups the cities by state instead. |
| G68 | W3.1 "Find a city" box | Not built; the list is short. It could filter in the browser later. |
| G69 | W3.3 h1 "Tech events in Kochi" | The SEO heading ("Events in Kochi: hackathons, workshops and meetups") and its introduction are kept. |
| G70 | W3.3 "1,620 people went last month" | No attendance figures per city. |
| G71 | W3.3 "New events in Kochi" alert box | No alerts API (G53, G62). |
| G72 | W3.3 "Also within 2 hours" | No travel-time data (G65); "Events in other cities" is kept, now with a "Nearby" eyebrow. |
| G73 | W3.3 "About events in Kochi" questions | No per-city facts to answer them truthfully. |
| G74 | W4 event-type landing pages ("Hackathons" hub, "Hackathons in Kochi") | Not built. The API's categories have no slugs to make stable addresses from, so /events?category=… with its heading does this job meanwhile. Needs the backend to give categories slugs. |
| G75 | W5.2 "People who talk about AI here" (speakers for a topic) | No API lists speakers by topic. |
| G76 | W5.2 "New AI & data events" alert box | No alerts API (G53). |
| G77 | W5.1 topics index | The existing coloured topic cards are kept (now in dark too); not redrawn from the frame. |
| G78 | W6.1 chips "Near me, Kochi, Bengaluru, AI, Cloud, Design, Has events this month" | The interest chips and the Sort/Topic controls are kept; the place is "Change". |
| G79 | W6.1 "148 verified clubs", W6.2 "Verified" badge | No verified flag in the API (G36). |
| G80 | W6.2 club head: wide ink cover with the avatar beside the name, lime Follow and Share, tabs with counts | The existing head (cover, big logo, topics, Follow in the app / Visit website, in-page links) is kept, now with eyebrowed sections. |
| G81 | W6.2 "Follow without the app" (email) | No email-follow API. |
| G82 | W6.2 "Message the club" | No public form posts to a club's inbox; the club's own links ("Find them on") are kept. |
| G83 | W7.1 speakers directory | The API lists only speaker slugs (for the sitemap), with no names or photos; the breadcrumb goes Home › the speaker. |
| G84 | W7.2 "Register" beside each upcoming talk | Each talk opens its event page, where registering is. |
| G85 | W7.2 "Slides and recordings" per talk | No slide or recording links in the API. |
| G86 | W7.2 "Is this you? Claim and edit this profile." | Claiming needs the invite link from the email (/speakers/claim/{token}); there is no public claim request. |
| G87 | W8.1 feed chips "Near me, Clubs I follow, Polls, Announcements" | The threads API takes no filters; the feed is newest first for everyone. |
| G88 | W8.1 Share on each post | Not added to the card; each post has its own page to share. ("Pinned" is already shown.) |
| G89 | W9 "Speakers" and "Posts" results | No search API for speakers or posts; topics and interests are matched by name on the server. |
| G90 | W9 tabs that filter in place | "Events" and "Clubs" open the finders with the same words (where every filter is); "Topics" jumps to its section. |
| G91 | W0.2b search overlay with an empty box (suggested searches, recent ones) | Not built: the list opens once two characters are typed. Recent searches could be kept in this browser later. |
| G92 | W0.2a full-screen dim behind the suggestions, "Pages" for types ("Hackathons in India") | The list drops under the box without dimming the page; "Pages" are the city pages only (types have no pages, G74). |
| G93 | W0.3a/b passwordless sign-in ("No password — we email you a 6-digit code", Enter the code) | The API signs people in with Google or an email and password; emailed codes are only for checking an email and resetting a password. The existing sheet is kept, restyled. Needs a backend "email me a sign-in code" endpoint. |
| G94 | W0.3c "Link or code expired" page | No sign-in links or codes to expire; a wrong or old verification code is said in the sheet. |
| G95 | W0.5a cookie consent ("With your OK we also measure which pages help") | Not built: the site sets no analytics or advertising cookies (the privacy policy says so), so there is nothing to ask consent for. Owner decision if analytics are ever added. |
| G96 | W0.5a app banner on first visit | The existing "Get the app" button and dialog are kept; no banner that covers the page on arrival. |
| G97 | W0.5b one toast style across the site | Each page keeps its own in-place notes and live regions (copy, follow, vote, comment); no shared toast system was added. |
| G98 | W13 live room, compete and quiz screens | Not built here: the open customisable live room PRs (events#75 with be#216, web#150, app#114) rewrite the same screens. Redo against Figma once they are merged. |
| G99 | W16 For clubs page (stats strip, "Rahul P, GDG Cloud Trivandrum" testimonial) | The existing For clubs page is kept. The Figma stats and the named quote have no source; the owner supplies real numbers and a quote they have permission to use. |
| G100 | W17 Features and W18 feature detail pages | No pages exist and there is no content for them. Needs copy (or the feature register cut down for the public) from the owner. |
| G101 | W19 Stories (club case studies) | No stories exist. Needs real clubs' permission and text. |
| G102 | W20 Guides and changelog | No guides or public changelog exist. Needs content; the changelog could later be fed from releases. |
| G103 | W23 Careers, W24 Press kit | No pages or content (openings, logos, boilerplate). Owner to supply. |
| G104 | W26 Sponsors, W27 Colleges | No pages or content. Owner to say what is offered to sponsors and colleges. |
| G105 | W31.2 Grievance officer, W31.3 Refund policy | Not built: legal text the owner must provide (the grievance officer's name and contact are required by the IT Rules; the refund policy must match how refunds actually work). |

## D — data the design shows that the API doesn't send

| # | In the design | Notes |
| --- | --- | --- |
| D1 | City in the breadcrumb ("Thiruvananthapuram") | No city field on the event; the first topic is used, matching the JSON-LD breadcrumb. |
| D2 | **Verified** tag on the club | No verified flag on clubs; the followers tag sits there instead. |
| D3 | "14 from your college" | No per-viewer college counts. |
| D4 | Waitlist position ("You'd be #39") | The waiting list doesn't expose a position before joining. |
| D5 | "closes Sat 19 Dec, 18:00" and "86 of 475 spots left" together in the meter line | The page shows what the API gives (seats left, reg close) without inventing capacity totals. |
| D6 | Checked-in count while live (06) | Not public. |
| D7 | Venue details line (gate, parking, accessibility) | Only the venue name/address and map link exist. |
| D8 | Ticket number in "You're going" | Not on the public page payload. |
| D9 | Recap stats (attended, rating, photos) | See G3. |
| D10 | Organiser card "9 events" | Only followers are shown. |
| D11 | A decision date for registrations under review ("by Mon 25 Jan") | The API has no such date. |
| D12 | How long a ticket is held during payment | Not sent; the page doesn't promise a time. |

## Features the design forgot, and how they were kept

| Feature | Kept as |
| --- | --- |
| Share, Add to calendar | Two small buttons under the fact lines (`.ep-actions`) |
| Share row (each platform's tracked link) | Last thing in the body, unchanged (not on cancelled events) |
| Prizes | Its own overline section and tab, plus a prize chip |
| Sponsors and partners | Logo-tile sections after the speakers, with tabs |
| Guidelines | Overline section and tab |
| Organising team | Section after the organiser card |
| Contact | Section and tab (the design routes contact through the club inbox only) |
| Quests and games (PlayEntry) | Top of the body, unchanged, hidden on cancelled events |
| Live room and compete links | `LiveStrips` in the top band, unchanged |
| High-demand chip, topic chips, interests tags | In the chips row / About section |
| Co-hosts | Club row shows every host; one organiser card each |
| Approval note, refund line on cancelled | Inside the register card |
| Ticket types and waiting list | `EventTickets` right under the card |
| About "Read more" | Unchanged `About` island |
| Speaker bios, talk titles and links | Kept in the speakers section, with links to speaker pages |
| SEO tags, JSON-LD, link previews | Untouched (`page.jsx` metadata and `JsonLd`) |

## Not verified

- Signed-in states (registered, unpaid, waiting list joined, approval request sent):
  checking them would need a login or a write against production, so they were left alone.
  The markup comes from the unchanged `RegisterGo`, and the tests cover it.
- The live band with a real live room (it reads the banner API in the browser).
- Dark mode was first checked by setting `data-theme="dark"` by hand; the header's theme switch (W0.1) now sets it.

## W11 · Register & pay

| Design piece | Where |
| --- | --- |
| Checkout header: wordmark, Secure checkout, Need help?, theme | `SitePage checkout` → `CheckoutHeader` (header.jsx) |
| Stepper: numbered dots (lime tick once done, teal for the current one), lines between | `Progress` (register.jsx); numbers drawn by a CSS counter |
| Bebas 40 title, 17px lede, square 52px fields, one full-width lime button | register.css, "The website redesign's register flow" block |
| Event card (72×90 poster, name, when, where, price; order lines when paid) and "Questions about this event?" | `Summary` (summary.jsx) |
| You're going: Registered overline, ticket card with QR, Add to calendar / Share, Bring a friend (the "I'm going" poster, when the event offers it) | `Success` (success.jsx) |
| Application sent, waiting list, closed, already registered: no box, Bebas title, full-width buttons (first one lime) | `Panel` / `Requested` styles |
| Dark | `[data-dark]` on the flow's root |

Kept though the design leaves them out: "Back to event", the Back button between steps, "What's included" under the order, "Your ticket is also in your email" with the app badges.

## W12.1 · Your ticket

| Design piece | Where |
| --- | --- |
| Site header and footer, "My tickets › event" breadcrumb, 560px column | `tickets/[ticketid]/page.jsx` (`SitePage`), `Ticket` in ticket.jsx |
| One card: Bebas title, date · time · place, big QR (160 phone, 192 wider), "name · #id", the ticket's type | the drawn ticket (`.tk-card`, still `#ticket` for the PDF); each fact keeps a screen-reader label |
| Outlined Bebas buttons: Add to calendar, Directions, Download | `CalendarButton`, a maps link, `Download inline` |
| Every option in one list (Bring a friend = the poster, the competition, the guidelines) | `.tk-list` rows |
| Dark | `[data-dark]` on the page's root; the QR on a white tile |

Kept though the design leaves them out: the club's own rendered ticket (shown in place of the card when the event has one — owner to confirm), the ticket's type line, "Show this ticket at the venue", the guidelines row, quests and games under the list, the cancelled / revoked / answers-needed notes.

## W0.4 · System pages

| Design piece | Where |
| --- | --- |
| 404: grey Bebas code, "This page isn't here", search (GET /events?q=, works without script), chips, Find events (lime) / Go home | `NotFoundBody` in discover/system.jsx; app/not-found.jsx in `SitePage` |
| 500: "Something broke on our side", Try again (lime) / Go home | app/error.jsx with `SystemPage` |
| Dark | `[data-dark]` on `.sy` |

## W14.3–14.5 · Verify

| Design piece | Where |
| --- | --- |
| Breadcrumb, Bebas "Verify a certificate", the box with a lime Check, "free for employers and colleges" | `VerifyLanding` (verify/verifypage.jsx), `CheckForm` (label kept for screen readers) |
| Pale green / red answer box with a Bebas title and "Checked just now · issued …", facts as a ruled table (Name, Event, Organiser, Date issued, number) | `VerifyResult` |
| Dark | `[data-dark]` on `.vf-wrap` |

Kept though the design leaves them out: the exact time of the check, the explanation under the verdict, the certificate's picture, the file check, "Check another", where to find the number, how to read the result, and the "only trust myotherapp.in/verify" note.

## W14.1 · Feedback

| Design piece | Where |
| --- | --- |
| Site frame, 640px column, Bebas "How was …?", labelled questions, orange stars, square fields, full-width lime "Send feedback" | `Feedback` (feedback.jsx), live.css "W14.1" block; route wraps it in `SitePage` |
| Dark | `[data-dark]` on `.fb` |

Kept though the design leaves it out: the 0–10 "recommend" scale (a question kind the survey sends).

## W14.2 · Your certificate

| Design piece | Where |
| --- | --- |
| Bebas title, the card (kind, Bebas name, for / from / issued line, mono number and "verify at myotherapp.in/verify") | `Certificate` (certificate.jsx), verify.css "W14.2" block |
| Download PDF (lime), Add to LinkedIn (LinkedIn's own add-certification form, the check's link as proof), Copy link | same |
| Dark | `[data-dark]` on `.cert2` |

Kept though the design leaves them out: the check's link shown in full with "Check it's genuine", and the club's own design under the buttons.

## W12.2, W12.5, W12.6 · Cancel, claim a place, application status

| Design piece | Where |
| --- | --- |
| "My tickets ›" breadcrumb on cancel, waitlist, application and poster pages | `Crumbs` (discover/chrome.jsx), `.dc-crumbs` in discover.css |
| Held-for countdown box ("Held for you for 11 h 42 min", ticking each half minute, worked out in the browser) | `HeldFor` + `timeLeft` (claim.jsx) |
| Lime "Claim my place", outlined pass-on | register.css "W12.5" block |
| Three steps while under review: sent (with when), the club reviewing (now), decision by email | `Steps` (request.jsx), register.css "W12.6" block |
| Dark | `[data-dark]` on the cancel, claim and application roots |

## W15 · /me

| Design piece | Where |
| --- | --- |
| Side column: initials, name, email, vertical tabs (My tickets, Following) with the lime active state | `AccountShell` (me/mepages.jsx), account.css "W15" block |
| Bebas head, the email moved from "Signed in as" into the side column | same |
| Dark | `[data-dark]` on the /me roots; prompt icon stays dark on lime |

## W1.1 · Home

| Design piece | Where |
| --- | --- |
| Eyebrow "Events and clubs near you", the design's lede, lime search box and button | hero.jsx, discover.css "W1.1" block |
| City chips under the search (busiest cities, then Online) | `HeroCities` (homesections.jsx) |
| Eyebrowed section heads (eyebrow, Bebas 36, line, teal "See all →"), full-width bands, pale grey ones | `Section` `eyebrow` (bits.jsx), `HomeHead`/`HomeBand` |
| "Happening near X", "Happening this week", Popular clubs with their line | homeislands.jsx, homepage.jsx |
| Browse by type, with counts | `BrowseTypes` |
| Find events in your city: tiles with state and count, "All cities →" | `CityTiles` (getCitySummaries on the home page) |
| How it works, the ink band for clubs (Start a club → sign-up with the Pro trial, See pricing), Good to know | `HowItWorks`, `ForOrganisers`, `HomeFaq` |
| Dark | `[data-dark]` on the home; lime "Show up." words, dark search, cards and bands |

Left out: the hero's counts line (the design has none). "Your ticket works offline" isn't claimed in the steps while the owner decides (G23).

## W2 · Events

| Design piece | Where |
| --- | --- |
| Breadcrumb (Home › Events › the heading) | eventspage.jsx |
| One-tap chips: Today, This weekend, This week, This month, Free, Paid, Online; lime with a tick when on, each one turns itself off | `QuickChips` (eventspage.jsx) |
| Dark: every white surface on the discovery pages (cards, fields, selects, sort, view toggle, date popover, buttons) | discover.css "W2" block, `[data-dark]` on /events |

W2.3 (no results) is the existing empty state with "Clear search and filters".

## W3 · Cities

| Design piece | Where |
| --- | --- |
| Hub grouped by state: compact tiles (name, other names, teal count), "N cities across M states", the footnote | `CitiesView` (citypage.jsx), topics.css "W3" block |
| City page: breadcrumb, numbers (upcoming, clubs), chips (All, busiest kinds, Free, This weekend → the finder around the city), three-across grid, eyebrowed sections | `CityStats`, `CityChipsRow`, citypage.jsx |
| Breadcrumbs on the city and topic pages in the shared style | `.dc-crumbs` |
| Dark | `[data-dark]` on the city pages; the "Free" picture pill stays dark-on-white |

W3.4 (few events) is the same page with fewer cards, or the existing empty state.

## W5 · Topics

| Design piece | Where |
| --- | --- |
| Plain head: breadcrumb, "Development events", the line, counts and RSS; no wash or mark | topicspage.jsx, topics.css "W5" block |
| "All" lime with a tick, three-across cards, "Clubs that run … events" and "More topics" with eyebrows | same |
| Dark | `[data-dark]` on /topics and every topic page |

## W6 · Clubs

| Design piece | Where |
| --- | --- |
| Directory: breadcrumb, three-across cards, "Run a club?" band with Start a club (the sign-up, Pro trial) | clubspage.jsx, discover.css "W6" block |
| Club page: eyebrowed sections ("Upcoming events", "About the club", "What they've run", Team, Partners) | clubpage.jsx |
| Dark | `[data-dark]` on /clubs and club pages; topic pills mixed on the dark surface |

W6.3 (following) is the existing follow state; W6.4 (nothing upcoming) the existing "Nothing scheduled yet".

## W7 · Speakers

| Design piece | Where |
| --- | --- |
| Breadcrumb, eyebrowed sections ("Speaking next / Upcoming talks", "Past talks / Talks they've given", About) | speakerpage.jsx |
| Dark | `[data-dark]` on the speaker page; talk cards and topic chips on the dark surface |

## W8 · Threads

| Design piece | Where |
| --- | --- |
| Breadcrumb (Home › Threads, and › the club on a post), one left column 680 wide | threadspage.jsx, discover.css "W8" block |
| Dark | `[data-dark]` on the feed, a post and the missing-post page; the comment list is now labelled "Comments" |

## W9 · Search

| Design piece | Where |
| --- | --- |
| New /search?q=: breadcrumb, the box (a plain GET form), "Results for “…”", tabs with counts (All, Events, Clubs, Topics), events (three across, "See all"), clubs as chips, topics and interests as "More matches" | src/app/search/page.jsx, `SearchView` (searchpage.jsx), discover.css "W9" block |
| W9.2 no results: "Nothing matches “…”" with Browse events / Browse clubs; with no words, "Search MyOtherApp" | same |
| The header's search now goes to /search ("Search events, clubs, topics") | header.jsx |
| Never indexed (noindex, follow); rendered per request | page metadata |
| Dark | `[data-dark]` |

## W0.2 · Search overlay

| Design piece | Where |
| --- | --- |
| Suggestions under the header search from two characters: Events (name · date), Pages (city pages), Clubs (name · place) | `useSuggestions`, `Suggestions` (searchsuggest.jsx), header.jsx |
| ↑↓ move, Enter opens the chosen one, Esc closes, Enter with none chosen shows every result (/search); the keys line under the list | header.jsx (combobox with aria-activedescendant) |
| Read 200 ms after typing stops; an older answer never replaces a newer one | `useSuggestions` |
| Dark | the page's tokens |

## W0.3 · Sign in

| Design piece | Where |
| --- | --- |
| Bebas title, lime primary button, outlined second, "Running a club? Sign in to the club dashboard →" | signinsheet.jsx, account.css "W0.3" block |
| Dark: the sheet takes the dark tokens when the page under it is dark (it renders outside the page) | account.css |

## W0.4c–d, W0.5 · Offline, maintenance, consent, toasts

Not built, logged: offline and maintenance pages (G32: there is no service worker and no maintenance switch), consent (G95), the first-visit app banner (G96), shared toasts (G97).

## W13, W16–W31 · Not built

Live room screens wait for the live room PRs (G98). For clubs keeps the existing page (G99). Pages with no content yet: G100–G105.

## Pages this branch did not redesign

These keep their earlier look, light only (no `data-dark`, so the theme switch is hidden on them):
`/pricing`, `/u/[handle]`, `/p/[code]`, `/speakers/me`, `/speakers/claim`, `/developers/[page]`,
`/data-deletion`, `/help/requests/[id]`, `/help/survey/[token]`, `/g/[token]`, `/play/*` and `/screen/[token]`.

Dark mode only (the layout was not redrawn from Figma; the pages take the dark tokens):
`/about`, `/privacy`, `/terms`, `/support`, `/help` and `/developers`.
