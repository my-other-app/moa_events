# Public website — pixel spec and systemic diff vs Figma

Audit only: no code changed, no dev server, build or browser was used. Code read on
`feat/event-page-redesign` (worktree `moa_events_wt/event-page-redesign`, head 0d719f3), 8 Dec 2026.
Figma file `HWxdE3fIrxxKkVdZvjIqLF`, page **"Website — Redesign" (323:752)**; design system page 172:11710.
Written step by step; each section was saved as it finished.
Reference: the club dashboard's audit (`moa_web_wt/clubs-redesign/docs/clubs-redesign/QUALITY_BAR_PIXEL.md`), same file and variable collection.

## 1. Frame inventory

The page holds **665 top-level frames** in 9 sections plus the prototype map:
- **610 screen frames** = 102 states. Every state has desktop 1440, tablet 834 and phone 390, each light and dark (6 frames), except W10.11 "Every section the product has" (1440 and 390 only, 4 frames).
- 34 "spec · Wn" annotation frames (600 wide), 5 SEO boards (S1–S3, S5, S6; 2000 wide), 7 OG images (1200×630) + S4 notes, the motion spec (363:90296) with 6 motion demos, and the prototype map (364:91624). These are not screens and are not counted below.

Status key: **B** built from the frame (layout redrawn, light + dark). **P** built, but with known gaps logged in docs/EVENT_PAGE_PARITY.md (G-numbers). **K** page exists and takes the dark tokens, but its layout was not redrawn from the frame. **O** page exists in its old look (light only). **N** no page or state exists.

| Status | States | Frames |
|---|---|---|
| B built | 40 | 238 |
| P built with gaps | 15 | 90 |
| K dark tokens only | 7 | 42 |
| O old look | 10 | 60 |
| N not built | 30 | 180 |
| **Total** | **102** | **610** |

So **55 states / 328 frames are built** (B + P) and **47 states / 282 frames are not** (K + O + N). "Built" here means "drawn from the frame", not "pixel-equal": §3 shows every built frame inherits the systemic drift.

| W | State | Light ids (1440 / 834 / 390) | Dark ids (1440 / 834 / 390) | Route | Status | Component / note |
|---|---|---|---|---|---|---|
| W1.1 | Home — Signed out | 331:3901 / 331:4593 / 331:5219 | 331:8071 / 331:8197 / 331:8323 | `/` | B | homepage.jsx, hero.jsx, homesections.jsx |
| W1.2 | Home — Signed in | 331:5850 / 331:6639 / 331:7337 | 331:8453 / 331:8590 / 331:8728 | `/ (signed in)` | N | G59: one static home for everyone |
| W2.1 | Events — All upcoming | 334:6862 / 334:7318 / 334:7745 | 334:11076 / 334:11124 / 334:11173 | `/events` | B | eventspage.jsx |
| W2.2 | Events — Filtered, with alert | 334:7995 / 334:8321 / 334:8626 | 334:11207 / 334:11256 / 334:11303 | `/events?…` | P | no alert box (G62), filter chips as lime selects (G64) |
| W2.3 | Events — No results | 334:8847 / 334:9161 / 334:9451 | 334:11341 / 334:11385 / 334:11428 | `/events (empty)` | P | existing empty state |
| W2.4 | Events — Loading | 334:9676 / 334:9860 / 334:10026 | 334:11464 / 334:11495 / 334:11527 | `/events (loading)` | N | list dims, no skeleton (G66) |
| W2.5 | Events — More filters open | 334:10157 / 334:10476 / 334:10776 | 334:11548 / 334:11613 / 334:11678 | `/events (more filters)` | P | dropdowns always shown (G63) |
| W3.1 | Cities — All cities | 337:12909 / 337:13116 / 337:13305 | 337:16817 / 337:16915 / 337:17014 | `/events/in` | B | citypage.jsx CitiesView |
| W3.2 | Cities — State hub, Kerala | 337:13497 / 337:13889 / 337:14183 | 337:17116 / 337:17152 / 337:17186 | `/events/in/{state}` | N | no state route (G67) |
| W3.3 | Cities — City page, Kochi | 337:14444 / 337:15041 / 337:15547 | 337:17220 / 337:17288 / 337:17353 | `/events/in/{city}` | B | citypage.jsx |
| W3.4 | Cities — City with few events, Kollam | 337:16020 / 337:16313 / 337:16588 | 337:17419 / 337:17453 / 337:17488 | `/events/in/{city} (few)` | P | same page, fewer cards |
| W4.1 | Types — Hackathons hub | 338:18765 / 338:19201 / 338:19539 | 338:20679 / 338:20728 / 338:20775 | `type hub` | N | G74 |
| W4.2 | Types — Hackathons in Kochi | 338:19810 / 338:20130 / 338:20429 | 338:20822 / 338:20859 / 338:20894 | `type × city` | N | G74 |
| W5.1 | Topics — All topics | 338:20928 / 338:21257 / 338:21569 | 338:24254 / 338:24314 / 338:24376 | `/topics` | P | old coloured cards kept (G77) |
| W5.2 | Topics — Topic page, AI & data | 338:21881 / 338:22522 / 338:23075 | 338:24438 / 338:24500 / 338:24562 | `/topics/{slug}` | B | topicspage.jsx |
| W5.3 | Topics — Nothing upcoming, Arts | 338:23557 / 338:23813 / 338:24050 | 338:24620 / 338:24649 / 338:24680 | `/topics/{slug} (empty)` | B | topicspage.jsx |
| W6.1 | Clubs — Directory | 339:26950 / 339:27584 / 339:28194 | 339:31830 / 339:31863 / 339:31897 | `/clubs` | B | clubspage.jsx |
| W6.2 | Clubs — Club page | 339:28653 / 339:29093 / 339:29510 | 339:31930 / 339:32004 / 339:32082 | `/clubs/{slug}` | P | old head kept (G80) |
| W6.3 | Clubs — Club page, following | 339:29820 / 339:30115 / 339:30393 | 339:32154 / 339:32208 / 339:32264 | `/clubs/{slug} following` | P | existing follow state |
| W6.4 | Clubs — Club with nothing upcoming | 339:30617 / 339:31043 / 339:31451 | 339:32317 / 339:32363 / 339:32410 | `/clubs/{slug} nothing upcoming` | P | existing empty |
| W7.1 | Speakers — Directory | 340:34904 / 340:35124 / 340:35325 | 340:35940 / 340:36008 / 340:36077 | `/speakers` | N | no directory (G83) |
| W7.2 | Speakers — Speaker page | 340:35505 / 340:35658 / 340:35790 | 340:36131 / 340:36171 / 340:36211 | `/speakers/{slug}` | B | speakerpage.jsx |
| W8.1 | Threads — Feed | 340:36252 / 340:36453 / 340:36634 | 340:37268 / 340:37325 / 340:37382 | `/threads` | B | threadspage.jsx |
| W8.2 | Threads — Single post | 340:36815 / 340:36975 / 340:37114 | 340:37439 / 340:37486 / 340:37533 | `/threads/{id}` | B | threadspage.jsx |
| W9.1 | Search — Results | 340:37581 / 340:37864 / 340:38092 | 340:38727 / 340:38765 / 340:38802 | `/search` | B | searchpage.jsx |
| W9.2 | Search — No results | 340:38303 / 340:38453 / 340:38584 | 340:38839 / 340:38867 / 340:38895 | `/search (none)` | B | searchpage.jsx |
| W10.01 | Event — Upcoming, free | 342:39313 / 342:39688 / 342:40004 | 343:52192 / 343:52309 / 343:52425 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.03 | Event — Sold out, waitlist | 342:41305 / 342:41672 / 342:41985 | 343:52830 / 343:52945 / 343:53059 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.05 | Event — Registration closed | 342:43355 / 342:43723 / 342:44035 | 343:53448 / 343:53563 / 343:53677 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.02 | Event — Paid, ticket types | 343:45486 / 343:45854 / 343:46163 | 343:52534 / 343:52636 / 343:52737 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.04 | Event — Needs approval | 343:46427 / 343:46813 / 343:47151 | 343:53167 / 343:53264 / 343:53360 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.06 | Event — Live now | 343:47451 / 343:47821 / 343:48137 | 343:53785 / 343:53897 / 343:54008 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.07 | Event — Ended, with recap | 343:48417 / 343:48805 / 343:49135 | 343:54113 / 343:54242 / 343:54370 | `/events/{slug} ended` | P | no recap data (G3, G4) |
| W10.08 | Event — Cancelled | 343:49434 / 343:49771 / 343:50060 | 343:54493 / 343:54548 / 343:54602 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.09 | Event — Online | 343:50318 / 343:50647 / 343:50922 | 343:54651 / 343:54732 / 343:54812 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W10.10 | Event — You’re going | 343:51161 / 343:51554 / 343:51889 | 343:54886 / 343:55008 / 343:55129 | `/events/{slug} going` | P | no QR/transfer in card (G5) |
| W10.11 | Event — Every section the product has | 633:106162 / – / 633:106594 | 633:106990 / – / 633:107181 | `/events/{slug}` | B | eventpage.jsx, event-page.css |
| W11.1 | Register — Sign in first | 344:51438 / 344:51592 / 344:51732 | 344:54584 / 344:54609 / 344:54632 | `/events/{slug}/register` | P | sign-in optional (G16) |
| W11.2 | Register — Your details | 344:51872 / 344:52090 / 344:52292 | 344:54655 / 344:54685 / 344:54713 | `/events/{slug}/register` | B | register.jsx |
| W11.3 | Register — Pay | 344:52494 / 344:52649 / 344:52799 | 344:54741 / 344:54773 / 344:54803 | `/events/{slug}/register` | P | Razorpay picks method (G17) |
| W11.4 | Register — Payment failed | 344:52949 / 344:53091 / 344:53228 | 344:54833 / 344:54856 / 344:54877 | `/events/{slug}/register` | P | own failure copy (G18) |
| W11.5 | Register — You’re going | 344:53365 / 344:53504 / 344:53634 | 344:54898 / 344:54931 / 344:54962 | `/events/{slug}/register` | B | success.jsx |
| W11.6 | Register — Application sent | 344:53764 / 344:53922 / 344:54075 | 344:54993 / 344:55022 / 344:55049 | `/events/{slug}/register` | B | Panel/Requested |
| W11.7 | Register — Joined the waitlist | 344:54228 / 344:54343 / 344:54453 | 344:55076 / 344:55101 / 344:55124 | `/events/{slug}/register` | B | Panel |
| W12.1 | Ticket — Your ticket | 345:56090 / 345:56245 / 345:56376 | 345:58450 / 345:58484 / 345:58518 | `/tickets/{id}` | B | ticket.jsx |
| W12.2 | Ticket — Cancel | 345:56507 / 345:56646 / 345:56759 | 345:58552 / 345:58568 / 345:58584 | `/tickets/cancel`, `/tickets/{id}/cancel` | B | ticketcancel.jsx in the frame's column (13th session; paid refund card, reason picker) |
| W12.3 | Ticket — Transfer | 345:56872 / 345:57036 / 345:57168 | 345:58600 / 345:58613 / 345:58626 | `/tickets/{id}/transfer` | B | tickettransfer.jsx (batch 14); accept: transferaccept.jsx `/tickets/transfer?t=` |
| W12.4 | Ticket — “I’m going” poster | 345:57300 / 345:57454 / 345:57585 | 345:58639 / 345:58664 / 345:58689 | `/posters/{id}` | O | poster maker kept, light only (G49) |
| W12.5 | Ticket — Claim a waitlist spot | 345:57716 / 345:57843 / 345:57951 | 345:58714 / 345:58729 / 345:58744 | `/claim/{token}` | B | claim.jsx in the frame's column (13th session) |
| W12.6 | Ticket — Request status | 345:58059 / 345:58197 / 345:58316 | 345:58759 / 345:58774 / 345:58789 | `/requests/{token}` | B | request.jsx in the frame's column (13th session) |
| W13.1 | Live room — Now, Q&A and poll | 346:59761 / 346:59956 / 346:60122 | 346:61287 / 346:61341 / 346:61395 | `/events/{slug}/live` | O | waits for live-room PRs (G98) |
| W13.2 | Compete — Team and submission | 346:60288 / 346:60492 / 346:60673 | 346:61449 / 346:61478 / 346:61507 | `/events/{slug}/compete` | O | G98 |
| W13.3 | Play — Quiz | 346:60854 / 346:61009 / 346:61142 | 346:61536 / 346:61577 / 346:61618 | `/play/{id}` | O | G98, light only |
| W14.1 | After — Feedback | 346:61660 / 346:61820 / 346:61958 | 371:90242 / 371:90257 / 371:90272 | `/feedback/…` | B | feedback.jsx |
| W14.2 | After — Your certificate | 346:62096 / 346:62226 / 346:62332 | 371:90287 / 371:90304 / 371:90321 | `/certificates/{id}` | B | certificate.jsx |
| W14.3 | Verify — Check a certificate | 346:62438 / 346:62580 / 346:62698 | 371:90338 / 371:90352 / 371:90366 | `/verify` | B | verifypage.jsx |
| W14.4 | Verify — Genuine | 346:62816 / 346:62945 / 346:63055 | 371:90380 / 371:90406 / 371:90432 | `/verify/{code}` | B | VerifyResult |
| W14.5 | Verify — Not found or revoked | 346:63165 / 346:63300 / 346:63414 | 371:90458 / 371:90472 / 371:90486 | `/verify/{code}` | B | VerifyResult |
| W15.1 | Account — My tickets | 347:64768 / 347:64953 / 347:65111 | 347:69020 / 347:69065 / 347:69100 | `/me/tickets` | B | mepages.jsx |
| W15.2 | Account — No tickets yet | 347:65269 / 347:65431 / 347:65561 | 347:69135 / 347:69163 / 347:69181 | `/me/tickets (empty)` | B | mepages.jsx |
| W15.3 | Account — Certificates | 347:65691 / 347:65862 / 347:66009 | 347:69199 / 347:69245 / 347:69281 | `/me certificates` | N | G51 |
| W15.4 | Account — Network and my QR | 347:66156 / 347:66316 / 347:66452 | 347:69317 / 347:69366 / 347:69405 | `/me network` | N | G52 (/network is app-only) |
| W15.5 | Account — Following and saved | 347:66588 / 347:66796 / 347:66980 | 347:69444 / 347:69506 / 347:69558 | `/me/following` | P | following only, no saved (G53) |
| W15.6 | Account — Settings, notifications | 347:67164 / 347:67356 / 347:67524 | 347:69610 / 347:69670 / 347:69720 | `/me settings` | N | G54 |
| W15.7 | Account — Privacy and data | 347:67692 / 347:67851 / 347:67986 | 347:69770 / 347:69817 / 347:69854 | `/me privacy` | N | G54 |
| W15.8 | Public profile — /u/meera | 347:68121 / 347:68248 / 347:68356 | 347:69891 / 347:69920 / 347:69949 | `/u/{handle}` | O | not redesigned, light only |
| W15.9 | Speaker profile editor — /speakers/me | 347:68464 / 347:68667 / 347:68836 | 347:69978 / 347:70012 / 347:70036 | `/speakers/me` | O | not redesigned, light only |
| W0.1a | Menu open | 348:70601 / 348:70666 / 348:70753 | 349:75307 / 349:75340 / 349:75384 | `header menu (all pages)` | B | header.jsx, theme.jsx |
| W0.2a | Search overlay — typing | 348:70975 / 348:71037 / 348:71080 | 349:75428 / 349:75452 / 349:75476 | `header suggestions` | B | searchsuggest.jsx |
| W0.2b | Search overlay — empty box | 348:71123 / 348:71205 / 348:71268 | 349:75500 / 349:75520 / 349:75540 | `search overlay empty` | N | G91 |
| W0.3a | Sign in — Email | 348:71476 / 348:71611 / 348:71722 | 349:75560 / 349:75574 / 349:75588 | `sign-in sheet` | P | password/Google sheet restyled (G93) |
| W0.3b | Sign in — Enter the code | 348:71833 / 348:71958 / 348:72062 | 349:75602 / 349:75625 / 349:75648 | `sign-in code` | N | G93 |
| W0.3c | Sign in — Link or code expired | 348:72166 / 348:72283 / 348:72381 | 349:75671 / 349:75681 / 349:75691 | `link expired` | N | G94 |
| W0.4a | Not found (404) | 348:72636 / 348:72780 / 348:72905 | 349:75701 / 349:75719 / 349:75737 | `404` | B | system.jsx |
| W0.4b | Something went wrong (500) | 348:73030 / 348:73146 / 348:73243 | 349:75755 / 349:75767 / 349:75779 | `500` | B | error.jsx |
| W0.4c | Offline | 348:73340 / 348:73456 / 348:73553 | 349:75791 / 349:75803 / 349:75815 | `offline` | N | G32 |
| W0.4d | Maintenance | 348:73650 / 348:73761 / 348:73853 | 349:75827 / 349:75838 / 349:75849 | `maintenance` | N | G32 |
| W0.5a | First visit — consent and app banner | 348:74120 / 348:74178 / 348:74213 | 349:75860 / 349:75874 / 349:75888 | `consent + app banner` | N | G95, G96 |
| W0.5b | Toasts | 348:74261 / 348:74315 / 348:74350 | 349:75909 / 349:75920 / 349:75931 | `toasts` | N | G97 |
| W16.1 | For clubs | 354:76579 / 354:76895 / 354:77195 | 371:90500 / 371:90648 / 371:90799 | `/for-clubs` | O | existing page kept (G99) |
| W17.1 | Pricing — Monthly | 355:76205 / 355:76551 / 355:76881 | 355:78221 / 355:78404 / 355:78590 | `/pricing` | O | not redesigned, light only |
| W17.2 | Pricing — Yearly | 355:77205 / 355:77547 / 355:77877 | 355:78749 / 355:78932 / 355:79118 | `/pricing yearly` | O | not redesigned |
| W18.1 | Feature — Check-in at the door | 356:78400 / 356:78582 / 356:78747 | 356:78929 / 356:78982 / 356:79035 | `feature page` | N | G100 |
| W19.1 | Stories — All stories | 356:79091 / 356:79310 / 356:79515 | 356:80133 / 356:80167 / 356:80203 | `stories` | N | G101 |
| W19.2 | Stories — A story | 356:79720 / 356:79864 / 356:79991 | 356:80239 / 356:80274 / 356:80309 | `story` | N | G101 |
| W20.1 | Guides — All guides | 356:80345 / 356:80486 / 356:80613 | 356:81456 / 356:81492 / 356:81529 | `guides` | N | G102 |
| W20.2 | Guides — An article | 356:80743 / 356:80882 / 356:81004 | 356:81569 / 356:81594 / 356:81619 | `guide` | N | G102 |
| W20.3 | Changelog | 356:81126 / 356:81241 / 356:81341 | 356:81644 / 356:81665 / 356:81686 | `changelog` | N | G102 |
| W22.1 | About | 357:81822 / 357:81992 / 357:82143 | 357:82313 / 357:82376 / 357:82439 | `/about` | K | dark tokens only |
| W23.1 | Careers | 357:82504 / 357:82654 / 357:82783 | 357:82924 / 357:82950 / 357:82976 | `careers` | N | G103 |
| W24.1 | Press kit | 357:83003 / 357:83158 / 357:83295 | 357:83446 / 357:83482 / 357:83519 | `press` | N | G103 |
| W25.1 | Contact | 357:83559 / 357:83775 / 357:83964 | 357:84477 / 357:84507 / 357:84537 | `/support (contact)` | K | dark tokens only |
| W25.2 | Contact — Sent | 357:84153 / 357:84271 / 357:84368 | 357:84567 / 357:84579 / 357:84591 | `/support sent` | K | dark tokens only |
| W26.1 | For sponsors | 357:84604 / 357:84764 / 357:84905 | 357:85063 / 357:85100 / 357:85137 | `sponsors` | N | G104 |
| W27.1 | For colleges | 357:85177 / 357:85338 / 357:85480 | 357:85639 / 357:85679 / 357:85719 | `colleges` | N | G104 |
| W28.1 | Help — Home | 358:86167 / 358:86338 / 358:86488 | 371:90955 / 371:91005 / 371:91056 | `/help` | K | dark tokens only |
| W28.2 | Help — Article | 358:86641 / 358:86779 / 358:86896 | 371:91110 / 371:91135 / 371:91160 | `/help article` | K | dark tokens only |
| W28.3 | Help — Ask and your request | 358:87013 / 358:87167 / 358:87299 | 371:91185 / 371:91216 / 371:91247 | `/help/requests/{id}` | O | light only |
| W30.1 | Developers — API overview | 358:87770 / 358:87928 / 358:88067 | 358:88214 / 358:88261 / 358:88308 | `/developers` | K | dark tokens only |
| W31.1 | Legal — Privacy policy (template) | 358:88352 / 358:88485 / 358:88599 | 358:89518 / 358:89548 / 358:89578 | `/privacy, /terms` | K | dark tokens only |
| W31.2 | Legal — Grievance officer | 358:88713 / 358:88872 / 358:89007 | 358:89608 / 358:89627 / 358:89646 | `grievance officer` | N | G105 |
| W31.3 | Legal — Refund & cancellation policy | 358:89142 / 358:89275 / 358:89389 | 358:89665 / 358:89695 / 358:89725 | `refund policy` | N | G105 |

## 2. Token diff (Figma variables vs the site's CSS custom properties)

Variables were read with get_variable_defs from W1.1 (331:3901 / dark 331:8071), W10.01 (342:39313 / 343:52192), W10.08 (343:49434 / 343:54493), W11.2 (344:51872 / 344:54655) and W11.4 (344:52949 / 344:54833).
Code tokens live in `src/styles/discover.css` (`:root` and the dark block at "themes", about line 774), plus per-area prefixes: `--ep-*` (event-page.css), `--rg-*` (register.css), `--vf-*` (verify.css), `--ac-*` (account.css), `--hm-*` (home). Dark is `:root[data-theme="dark"] .dc-page:has([data-dark])`.
Scale of the problem: the stylesheets hold **808 hard-coded hex colours** against 2,044 `var(--dc-*)` uses, so each token fix below also needs a sweep for its literal.

**Matches:** `--dc-ink`, `--dc-text`, `--dc-line`, `--dc-sunken`, `--dc-bg`, `--dc-accent`, `--dc-link`, `--dc-warn` (light and dark); `--dc-muted` dark; `--dc-live` dark; `--vf-good*` light; `--vf-bad-ink`, `--vf-warn-ink` (both); `--dc-link-text` (as `--ep-link-text` #0c7360 / #4fcdb0); `--border-primary` (as `--ep-accent-line` #c5cf3a / #6d7236); `--dc-on-accent` (#111827, hard-coded). Radii sm 4, base 8, img 10.

### 2.1 Colours (15 mismatches)

| # | Figma token | Figma L / D | Code | Where used |
|---|---|---|---|---|
| C1 | `--dc-primary` (+ `--dc-on-primary`) | **#0c7360 / #4fcdb0** (on: #ffffff / #06201c) | `--dc-primary` **#2c3440 / #eef1ee** (slate); no on-primary | Base `.dc-btn` is slate: about 117 of 209 `dc-btn` uses carry no `--ghost`/`--accent`. Figma's Button has only **Primary = lime + 1px #c5cf3a border** and **Ghost**. Teal primary is only the stepper's current dot/connector |
| C2 | `--dc-field-line` | #878e99 / #565d65 | **missing**. Fields use `--rg-field` #9ca3af (old rg #d1d5db), `--ac-field` #d1d5db, search `var(--dc-field,#9ca3af)`, dark `--dc-field`/`--rg-field` #3a413d | every input, select, search box, checkbox, stepper "to do" dot (code: `--dc-muted`) |
| C3 | `--dc-muted` light | #636b78 (components, W11) / #6b7280 (W1, W10 frames): **Figma is inconsistent**, as in the dashboard file | #6b7280 | secondary text everywhere. Pick #636b78 (the component default and @moa/dc's value) |
| C4 | `--dc-live` light | #b91c1c | #dc2626 | date-badge month, live pills, live strip |
| C5 | `--dc-subtle` | #f9fafb / #0b0e0d | only `--hm-subtle` #f9fafb / **#111514** (home) | pale bands, avatar image fill |
| C6 | `--dc-focus-halo` + "Focus/Field Halo" | #0284c7 at 18% alpha, `0 0 0 3px`, border → ink | global `outline: 3px solid var(--dc-link)` offset 2; register fields navy `#1f3a5f` + 12% halo (dark #7fbbe8 + 16%); search focus border ink, no halo | every focused field |
| C7 | `--border-primary` on primary buttons | 1px #c5cf3a / #6d7236 | `.dc-btn--accent` has **no border** (token exists as `--ep-accent-line`, used on few places) | every lime button, ticked checkbox |
| C8 | `--vf-bad-bg` dark | #2d1613 | #2a1816 (`--vf-bad-bg`, `--ep-live-bg`, invalid-field bg) | error boxes, payment failed, invalid fields |
| C9 | `--vf-bad-line` dark | #5b2b25 | **no dark value**: stays #fecaca | verify "not found", error boxes |
| C10 | `--vf-good-line` dark | #255a3a | **no dark value** in verify.css: stays #bbf7d0 (`--ep-good-line` is right) | verify "genuine", Verified tag |
| C11 | `--vf-warn-bg` dark | #2b2112 | #2a2214 (`--vf-warn-bg`, `--ep-warn-bg`) | cancelled band, warn notes |
| C12 | `--vf-warn-line` dark | not on the frames read (dashboard read #574521) | **no dark value**: stays #fde68a | warn boxes |
| C13 | `--rg-bad` dark (error text) | #f08b7d | no dark value: stays #b91c1c on #151918 (low contrast) | register field errors |
| C14 | footer bg dark | `--dc-sunken` #1b201e | #111413 literal | site footer, every dark page |
| C15 | `--text-on-secondary-muted` | #d1d5db / #a4aba6 | `.cl-band` #d1d5db literal, no dark value | ink bands (Run a club?, For organisers) |

To verify on a later read: `--dc-link-soft` dark (code #15283a; the dashboard audit read #11253a, not present on the website frames read here).

### 2.2 Type (11 mismatches)

Figma styles (tracking is in %; 4% = 0.04em): Display/Hero 104/0.88/0.5%, XL 60/0.95/0, L 36/1/2%, M 30/1/1%, S 26/1.02/1%, Date 28/0.9, Button MD 20/1/4%, Button SM 18/1/4% (Bebas Neue 400). Body LG 18, MD 16, Base 15, SM 14, XS 13, all 1.5; Strong/Semi variants 600–700 at 1.3–1.4. Label/Overline 12/700/1.3/6%, Eyebrow 13/700/8%, Micro 11/700/1/8%, Pill 12/700/1.2/1%, Chip 12/600/1.3, Field 14/600/1.4. App/Mono Medium: IBM Plex Mono 13/500/18px.
The code has **no type tokens**: every rule sets literal sizes (about 1,000 `font-size` declarations). Off-scale sizes that appear often: 17px ×24, 22px ×29, 24px ×12, 19px ×11, 13.5px ×11, 12.5px ×9, plus 32/34/38/40/44.

| # | Figma | Code | Where |
|---|---|---|---|
| T1 | DM Sans pinned at **opsz 14** on every text (`fontVariationSettings "opsz" 14`) | next/font loads the opsz axis; nothing sets `font-variation-settings` or `font-optical-sizing`, so the browser's `auto` uses opsz = px size. Glyph shapes and widths differ from Figma on all DM Sans text that isn't 14px | site-wide |
| T2 | App/Mono = IBM Plex Mono | Plex Mono loads on `/events/[slug]` only; verify (cert number), account, register (codes) and compete use system `ui-monospace` (SF Mono/Menlo) | W14.2–14.5, W15, W11, W13.2 |
| T3 | Display/L 36, 2% (register h1) | `.rg-h1` 40px | W11.* |
| T4 | Body/MD 16/1.5 (lede, field text) | `.rg-lede` 17/1.45; `.rg-input` 17px | W11.* |
| T5 | Nav links Body/SM Strong 14/600 | `.dc-nav a` 15px | header |
| T6 | Header Sign in / Get the app: Button SM 18, 0.72px | 20px, 0.02em | header |
| T7 | Wordmark Display/S 26, 1% | `.dc-word` 27px + 3px top padding | header, footer |
| T8 | Event card title Display/S 26 | `.dc-evcard-title` 25px | every event card |
| T9 | Event card meta: Body/XS 13 muted, 14px icons, both lines | when 14/600 ink (no icon), where 14 muted | every event card |
| T10 | Footer column heads Button SM 18/4%; links and blurb Body/SM 14/1.5 | heads 20px/0.02em; links 15; blurb 15/1.4 | footer |
| T11 | Stepper labels 14/600 | `.rg-progress-label` 15px | W11.* |

**Fonts load correctly** (unlike the dashboard): `app/layout.jsx` loads DM Sans (variable, Latin, opsz axis, `--font-dm-sans`) and Bebas Neue 400 through `next/font/google`, both on `<html>`; `index.css` and `--dc-font` / `--dc-display` use them. The gaps are T1 (optical size) and T2 (mono).

### 2.3 Spacing, radii, shadows (8 mismatches)

| # | Figma | Code | Where |
|---|---|---|---|
| S1 | `--dc-space-{2,4,6,8,10,12,14,16,20,24,28,32,40,48,56,64,72,80,96,120}` | no spacing tokens; literals (most are on the scale, but nothing enforces it) | everywhere |
| R1 | Text Field radius `--dc-radius` 8 | register forces `.rg-input` 4px ("square fields") | W11 |
| R2 | Theme toggle radius-img 10 | `.dc-theme` 8 | header |
| R3 | Nav link radius-sm 4, padding 8/12 | radius 8, min-height 44, padding 0/12 | header |
| R4 | Store button radius-img (10) | 6px | footer |
| R5 | radius-modal 14, radius-xl 16, radius-full 999 as tokens | literals: 999px ×142, 16px ×53, 14px ×33; off-scale 12px ×64, 18px ×10, 6px ×10, 2px ×21, 20/24px | cards, sheets, old screens |
| E1 | Only two effects: Elevation/Pill `0 1 2 #11182729`, Elevation/Float `0 4 14 #11182733` | `--dc-shadow` `0 12 32 rgba(17,24,39,.14)` (9 uses: menus, sheet, phone CTA bar), `--motion-lift-shadow`, dark `0 16 40 .5`, about 15 one-off shadows | menus, modals, cards on hover |
| E2 | Focus/Field Halo (see C6) | outline style | fields |

### 2.4 Breakpoints and motion (8 mismatches)

| # | Figma | Code | Note |
|---|---|---|---|
| B1 | 3 frame widths: 390 / 834 / 1440; 1200 content in 120 margins at 1440 | 13 distinct media queries (479, 559, 599/600, 639/640, 720, 767/768, 959/960, 1023/1024, 1140). The 1200 frame and the 20/48/24 gutters match | not wrong in itself, but each frame must be checked at exactly 390, 834 and 1440 |
| M1 | fast 120ms | `--motion-fast` 150ms | |
| M2 | slow 300ms (sheets, morphs) | `--motion-slow` 250ms | base 200 matches |
| M3 | ease-out cubic-bezier(0.2, 0, 0, 1) | (0.22, 1, 0.36, 1) | |
| M4 | ease-in cubic-bezier(0.4, 0, 1, 1) | (0.55, 0, 1, 0.45) | |
| M5 | press scales to 98% | `--motion-press` 0.97 | lift 2px matches |
| M6 | scroll reveal: rise 16px, stagger 80ms, marketing pages only | `--motion-rise` 8px, `--motion-stagger` 40ms | |
| M7 | spring (stiffness 300, damping 30) for success | `--motion-ease-pop` overshoot curve | |

Source: Figma "M-W · Motion & micro-interactions" (363:90296), which says it shares the dashboard's M tokens.

**Total: 42 token mismatches** (15 colour, 11 type, 8 spacing/radius/shadow, 8 breakpoint/motion).

**Compared with the dashboard audit:** DM Sans *is* loaded here (the dashboard's worst bug does not apply). `--dc-link` and `--dc-warn` exist here. `--dc-field-line` is missing here too. `--dc-save-ink` does not appear in the website frames. The dark status values are off here as well, and worse: three dark border lines have no dark value at all (C9, C10, C12).

## 3. Systemic differences

Read against get_design_context for: Site Header (331:3902), Site Footer (331:4528), Button (331:4460), Chip Button (331:3959), Event Card (331:4005), Pill (331:5903), Text Field (339:28853), the W10.01 hero column (342:39356, which includes the Register Card, Tabs, Breadcrumb, Tag and Avatar) and the W11.2 form column (344:51892, which includes the Stepper, Text Area and Checkbox).

### 3.1 Fixed once in a shared style (fixes every screen that uses it)

1. **Tokens** (§2): add `--dc-field-line`, `--dc-subtle`, `--dc-focus-halo`, `--dc-on-primary`, the radius tokens and the type tokens. Correct `--dc-primary`, `--dc-muted`, `--dc-live` and the five dark status values. Give `--vf-*-line` and `--rg-bad` dark values. Pin DM Sans to `font-variation-settings: "opsz" 14`. Load Plex Mono site-wide as `--dc-mono`.
2. **Buttons** (`.dc-btn`, discover.css): the default is slate, and Figma has no slate button. The rule is "Primary = lime (one per view), Ghost = all other actions". So `.dc-btn` should become ghost, and lime should be opt-in. Lime needs its 1px `--border-primary`; its padding of 10/20/8 and Bebas 20/0.04em are already right. About 117 uses need deciding, mostly mechanical. The header's ghost buttons should be Button SM (18px, 0.04em, padding 8/14/6), not 20px.
3. **Fields** (`.rg-input`, `.dc-field`, `.dc-searchbox`, `.ac-*`, `.vf-field`): 52px tall, radius 8, padding 0 14, 16px text, border `--dc-field-line`. Focus = ink border + 3px halo at 18% `--dc-link`. Disabled = sunken fill at 55% opacity. Label 14/600 with a 6px gap, helper 13 muted. Today there are four field styles with three different border greys and two focus colours.
4. **Header** (`.dc-header*`): 24px gaps (code: 8 + 20 + 16 margins); nav 14px with padding 8/12 and radius 4; wordmark 26 with gap 6; search placeholder colour `--dc-text`, not muted, with an 8px icon gap; theme toggle radius 10.
5. **Footer** (`.dc-footer*`): the brand column is 290 wide with a 12px gap and a 14/1.5 blurb; heads 18px with 10px link gaps; links 14px; store buttons radius 10, 41.6 tall; dark bg = sunken. Figma has 5 columns (Discover, For organisers, Partners, Company, Help & legal); code has 4 (G60 drops Partners). That is content, not style.
6. **Event card** (`.dc-evcard*`, cards-hero.css):
   - title 26px;
   - meta as two 13px muted lines, each with a 14px calendar/pin icon and a 6px gap, 4px between lines;
   - date badge padding 6/8;
   - code adds a dashed footer row (`.dc-evcard-foot`, price/going) that the Figma card does not have. Owner decision: keep it (and log it) or drop it.
   - The card background is a literal `#fff` and only reaches the dark surface through a `:is()` list. Use `var(--dc-bg)`.
7. **Chips** (`.dc-chipbtn`): they match, apart from the count weight (code 500, Figma 600) and the literal `#fff` background.
8. **Pills / tags** (`.dc-pill`, `.ep-chip`, `.ep-club-meta`): these match Label/Pill and Elevation/Pill. Small difference: lime pills keep a transparent 1px border in code where Figma has none, which makes them 2px taller than Figma's borderless Free pill.
9. **Stepper** (`.rg-progress`): the "to do" dot border is `--dc-muted` instead of `--dc-field-line`; labels are 15px instead of 14.
10. **Register-flow rhythm**: Figma's form column is one 20px-gap stack: stepper, title, lede, fields, button. Code uses a 28px head margin, a 14px lede margin and 30px between fields, so every W11 form runs taller.
11. **Shadows**: replace `--dc-shadow` and the one-offs with Elevation/Float (menus, popovers, sheets) or no shadow, as the frames show.
12. **Motion tokens** (index.css): set them to 120/200/300 and Figma's curves; press 0.98; reveal 16px with an 80ms stagger.

### 3.2 Per screen (left after 3.1)

- **Event page (W10):** closest to Figma. The hero column (breadcrumb, pills, club row, 60px title, 16px facts with 14px gaps, register card, tabs) was written against the frame and matches on sizes. What remains is the token items (C1/C2/T1) and the state-specific gaps already logged (G1–G7, G10).
- **Register (W11):** T3, T4, R1, the rhythm and stepper (items 9–10), and the field focus. Sign-in-first (G16) and pay method (G17) are product gaps.
- **Discovery (W1–W9):** chips and cards come from 3.1. Page heads, bands and section rhythm need a side-by-side pass. W2.2, W2.5, W5.1 and W6.2 keep older pieces (G62–G64, G77, G80).
- **Ticket/verify/account (W12, W14, W15):** mono (T2), dark status lines (C9–C12), and the field style (verify box, account).
- **K pages** (/about, /privacy, /terms, /support, /help, /developers: 7 states): still on their old layouts. Each one is a full build from the frame, not a pass.
- **O pages** (/pricing, /for-clubs, /u, /speakers/me, /posters, live room, play: 10 states): light only and old. Each one is a full build.
- **Copy:** this audit did not compare copy screen by screen. The parity log records the deliberate differences (G16–G22, G28, etc.). The tolerance below asks for identical copy unless a G-number covers the difference.

## 4. Fix plan

**Tolerance:**
- Token values are exact (hex, radius, type style, tracking).
- Box positions and sizes are within ±1px at the frame's width (390, 834 or 1440); text baselines within ±1px.
- Copy is identical unless a G-number in EVENT_PAGE_PARITY.md records the difference.
- Image diff against the Figma export, with the frame's own fixture data: mean RGB diff ≤ 2.0, and ≤ 1.5% of pixels over 24/255 (the dashboard's bar).

### 4.1 Tokens and fonts: about 1.5 days
- One `tokens.css` holding every Figma variable by its Figma name, light and dark. Fix C1–C15, add the type, space, radius, elevation and motion tokens, and pin `"opsz" 14`.
- Load Plex Mono in the root layout. It is small, and 500 is the only weight used.
- Map the old prefixes (`--ep-*`, `--rg-*`, `--vf-*`, `--ac-*`, `--hm-*`) onto the `--dc-*` tokens. Then sweep the literals that duplicate a token: about 808 hex values, of which roughly half are a token value.
- C1 changes every default button, so it needs the owner's call first: "slate becomes ghost" is the reading of Figma's own Button description.

### 4.2 Shared components: about 3 days
Work through items 2–12 of §3.1: button, field (one primitive for the four field styles), header, footer, event card, chips/pills, stepper, form rhythm, shadows, motion.
After that, recheck the 4 pilot frames below by reading against design context, and with screenshots once a capture is allowed.

### 4.3 Per-screen passes
For each state, light and dark, at 1440, 834 and 390:
1. Make a fixture route reproduce the frame's data.
2. Capture at the frame width.
3. Diff against the Figma export (≤900px exports for review, 1× for the test baseline).
4. Fix copy, elements and spacing.
5. Sign off at the tolerance.

Effort:

| Group | States | Estimate |
|---|---|---|
| B + P built (W1–W12, W14, W15, W0.1–0.4) | 55 (328 frames) | about 0.4 day each, so about 22 days. The event page and register share most of the work, so expect ≈ 4 weeks for one person |
| K dark-only pages, rebuilt from frames | 7 | about 1 day each, 7 days |
| O old pages (pricing, for-clubs, /u, /speakers/me, posters, live/compete/play) | 10 | 1–2 days each, about 3 weeks. W13 waits for the live-room PRs (G98) |
| N not built | 30 | blocked on product/API/content (G-numbers). Not estimated as pixel work |

Suggested pilot order: W10.01, W11.2, W2.1, W1.1. They cover the hero, register card, form, chips, cards, header and footer.

### 4.4 Automated screenshot tests: about 2–3 days to set up
- Playwright against fixture routes (a `/_tests` route group already exists under src/app). One test per frame: id → route → width → theme.
- Freeze the clock and fixture dates: the site renders "now"-relative dates.
- Set the theme through `localStorage moa.theme` before load.
- Commit the 1× Figma exports as baselines and assert the thresholds above.
- Add `toHaveScreenshot` code-vs-code baselines after sign-off to catch regressions.
- Fonts are self-hosted by next/font, so CI renders the same faces. Run in CI, not on this Mac: memory is tight here.

**Total:** about 1 week for 4.1 + 4.2 + 4.4, then about 4 weeks of per-screen passes for the built screens. Another 4 weeks covers the K and O pages. The N states depend on product decisions.

### 4.5 Sharing with @moa/dc (moa_web_wt/dc-base, packages/dc)
- @moa/dc already has `dc.css` with the same `--dc-*` names and values: muted #636b78, subtle, link-text, radius-modal/xl. It also self-hosts DM Sans and IBM Plex Mono woff2 in `src/fonts`.
- It is TypeScript + Tailwind v4 (`@theme inline`), dark comes from the `.dark` class (next-themes), and the package is private inside the web monorepo. The website is plain JS/CSS with no Tailwind, dark comes from `[data-theme="dark"] … :has([data-dark])`, and it lives in a different repo.

Options:
1. Publish @moa/dc to a registry: needs a private registry or GitHub Packages, versioning, and Tailwind-free output. Too heavy for one CSS file.
2. **Recommended: one generated, framework-free `tokens.css`.**
   - It holds only custom properties: light on `:root`, dark under one selector list that covers both apps (`.dark, [data-theme="dark"] [data-dark]`).
   - It is generated from the Figma variables, a JSON export of collection "Color" plus the type and space variables.
   - It lives in dc-base as the source. A small sync script copies it into `moa_eventwebsite/src/styles/tokens.css`, and a test in each repo compares it with the committed checksum.
   - @moa/dc keeps its `@theme inline` mapping on top.
   - The website does not take the React shell, the Tailwind layer or lucide.
   - The font files can be shared the same way, but next/font/google is fine for the website. Only the opsz pin must match.
3. Hand-copy the tokens: this drifts. The two files already disagree on `--dc-link-soft` dark (#12262e in dc-base, #15283a here) and on `--dc-muted`.

Also shareable: the screenshot harness (frame → route → width map, thresholds, capture script) and the Figma-export baselines' format.

## 5. P5 progress: tokens and shared components (code only)

### 5.1 Tokens (step 1)
- `src/styles/tokens.css` is @moa/dc's generated file, byte for byte; `node scripts/sync-tokens.mjs` re-syncs it from `moa_web_wt/clubs-redesign/packages/dc/src/tokens.css` (or a path / `DC_TOKENS`). It also writes `tokens-dark.css`: the shared dark block under the site's dark gate (`[data-theme="dark"] .dc-page:has([data-dark])` and the sign-in sheet), since the site has no `.dark` class. `src/styles/tokens.test.js` fails on a hand edit (checksum), on a stale dark file, or when discover/verify/event-page/register/site-tokens redefine a shared token.
- `<html class="dc">` takes the shared light colours; `src/styles/site-tokens.css` holds only what the shared file lacks, plus aliases (`--dc-primary` = teal `--dc-link-text`, `--dc-field` = `--dc-field-line`, `--dc-font`, `--dc-mono`).
- Mapped: `--vf-*` (C9, C10, C12 dark lines now come from the shared file), `--ep-*`, `--rg-field`/`--ac-field` (one grey, C2), `--rg-bad`/`--ac-bad` (dark #f08b7d, C13), `--hm-subtle` (C5), footer dark = sunken (C14), ink band text (C15), focus = ink border + 3px `--dc-focus-halo` on every field (C6/E2), shadows → Elevation/Float (E1), motion → `--dc-dur-*`/`--dc-ease-*` (M1–M4), press 0.98, rise 16, stagger 80 (M5, M6).
- The old slate is now `--dc-slate` (old pages only); `--dc-primary` is Figma's teal.

### 5.2 Needs adding to tokens.json
| Token | Light / Dark | Why |
|---|---|---|
| `--dc-primary` | #0c7360 / #4fcdb0 | Figma variable; shared file has only `--dc-on-primary` |
| `--dc-bad-text` (error text) | #b91c1c / #f08b7d | field errors, live/ended text (W10, W11) |
| `--dc-accent-strong` | #eef77a | lime hover |
| `--dc-demand`, `--dc-demand-ink` | #ea580c, #9a3412 | "High demand" |
| `--vf-bad` | #dc2626 | verify "not found" icon |
| `--dc-elev-pill`, `--dc-elev-float` | `0 1 2 #11182729`, `0 4 14 #11182733` | Figma's two effects |
| `--dc-space-40/56/64/72/80/96/120` | — | Figma spacing variables (56 read on 363:90296) |
| Website type styles | Display/Hero…Date, Button MD/SM, Body LG…XS, Label/Overline, Eyebrow, Micro, Pill, Chip, Field | shared file has only the dashboard's type |
| `--dc-press-scale` 0.98, `--dc-reveal-rise` 16px, `--dc-reveal-stagger` 80ms | — | Figma M-W |
| breakpoint 768 (834 frame) | — | shared has 640/1024/1280/1440; the site's tablet frame is 834 and its CSS breaks at 768 |

### 5.3 Token conflicts to settle in tokens.json (shared value used for now)
- `--dc-live` light: shared #dc2626, website frames #b91c1c (C4).
- Motion durations: shared 150/220/320, the website's M-W spec text 120/200/300 (M1, M2).
- `--dc-muted`: owner's #6b7280 (C3 closed by decision).

### 5.4 Fonts (step 2)
- DM Sans pinned to `font-variation-settings: "opsz" 14` on `body` (from the shared `--dc-font-sans-variation`), T1.
- IBM Plex Mono 500 loads in the root layout for every page (next/font self-hosts it at build), no longer on `/events/[slug]` only. Register codes, account, compete and developers' code use `--dc-font-mono` instead of the system mono, T2.

### 5.5 Shared components (step 3)
- **Buttons:** `.dc-btn` is Figma's Ghost (bg, ink, 1px `--dc-line`); lime is opt-in `.dc-btn--accent` with its 1px `--border-primary` (C1, C7). 21 main actions were promoted to lime (form submits, pay/claim, sign-in gates, finish payment); back-to-list links stayed ghost. Old-page panels that used the slate token now read `--dc-slate`.
- **Header:** 24px gaps, wordmark 26/1.02 with a 6px gap and no top padding, nav 14/600 links 36 tall (padding 8/12, radius 4), Sign in / Get the app at Button SM 18/0.04em, theme toggle radius 10, search placeholder `--dc-text` with an 8px icon gap (T5–T7, R2, R3).
- **Fields:** one field everywhere (`.rg-input`, `.ac-input`, verify box, home hero field): 52 tall, radius 8, padding 14, 16px text, `--dc-field-line` border; focus ink border + 3px `--dc-focus-halo`; disabled sunken at 55% (R1, T4).
- **Chips:** `--dc-bg` surface, count weight 600. **Pills:** Elevation/Pill.
- **Event card:** `--dc-bg` surface (no more literal #fff), title 26, when and where as two 13px muted lines with 14px calendar/pin icons, 6 gap, 4 apart; date badge padding 6/8 and Elevation/Float (T8, T9).
- **Footer:** brand column 290 + 40 to the columns, 32 between them; blurb 14/1.5 with 12px gaps; heads 18/0.04em with 10px to the links; links 14/1.5; store buttons radius 10, 41.6 tall, 8 apart; dark bg = sunken (T10, R4, C14).
- **Register rhythm:** title 36/0.02em (Display/L), lede 16/1.5, one 20px stack (head, lede, fields), labels 14/600 with 6px gap; stepper labels 14, to-do dot `--dc-field-line` (T3, T11).
- **Shadows:** menus, sheets, the event page's phone bar and the date badge use Elevation/Float; pills Elevation/Pill (E1).

### 5.6 Token mismatches left
- C4 `--dc-live` light (#dc2626 shared vs #b91c1c frames) and M1/M2 durations: settle in tokens.json (5.3).
- Type tokens (T-styles as variables) are not in tokens.json; sizes were fixed as literals with the style named in a comment.
- S1 spacing: still literals (on the scale where touched); R5 radius literals (999/16/14/12px) outside the components above.
- About 800 hex literals in the old and per-page sheets (§2 scale note) still need the per-screen sweep (P6); dark `#181c1b` menu/sheet surface has no Figma token.
- Placeholder colour `#9ca3af` in fields: not read from Figma yet.
- `.ep-chip` lime pills keep a transparent 1px border (2px taller than Figma's Free pill): left for the W10 pass.
- Event card's dashed foot row (price/going) is still there: owner decision (§3.1 item 6).
- Footer has 4 columns, Figma 5 (G60, content).
- Breakpoints: the site keeps its 768/1024 media queries; frames must be checked at exactly 390, 834, 1440.

### 5.7 Visual checks to run when the lane is free (light + dark, 390 / 834 / 1440)
1. Every page with a [data-dark] root in dark: colours come from `tokens-dark.css`; non-redesigned pages must stay light (the `.dc` class on `<html>` only gives light).
2. Sign-in sheet in dark over a dark page (`.ac-sheet` is in the gate).
3. Header W1.1: logo 123×27 at x 120, nav at x 267, links 36 tall; wordmark baseline with no top padding (was 3px).
4. Buttons: every page's ghost-by-default buttons (117 former slate) for anything that now looks wrong on a coloured band (ink bands, `.fc-btn-ondark`, `.tc-refused`, `.pr-*`, `.pp-*`, `.ep-strip`); the 21 lime promotions; empty-state "Browse events" links (ghost now; Figma may want lime).
5. Fields W11.2, W0.3a, W14.3, W1.1 hero search: 52 tall, radius 8, grey #878e99 / #565d65, focus halo, disabled.
6. Register W11.2: stack rhythm, 36px title, stepper.
7. Event card W2.1/W1.1: two meta lines with icons; card + date badge in dark.
8. Footer W1.1 at 1440 (290 column, 18px heads) and 834/390 wraps.
9. Old pages that read `--dc-slate` (pricing, for-clubs, live, quests, poster, calendar) unchanged.
10. DM Sans opsz 14: compare W10.01 title/body glyph widths; Plex Mono on verify, ticket, register codes, account.
11. Motion: durations 150/220/320, press 0.98, reveal 16px/80ms.

## 6. P6 pixel results

Measured on this Mac with the harness below (8 Dec 2026). Only measured passes count.

### 6.1 How it is measured
- **Pass rule (owner, all products, 9 Dec; the clubs lane's QUALITY_BAR_PIXEL §5):** a state passes when every box edge is within ±1px of the frame, colours are exact, copy is identical (or an owner-approved difference, masked with its reason) and the mean RGB diff is ≤ 2.0. Text-width drift of up to 2px along a long line is allowed. Only states that meet all four are counted.
- **Fixtures:** `/dev-preview/{name}` (dev only; a production build answers 404) renders a page component from `src/dev-preview/*` with the frame's own sample copy (Build with AI: Gemini Hackathon, GDG Cloud Trivandrum, …). Figma's Poster art (44:620, Lime) is `public/dev-preview/poster-lime-45.svg` (4:5, an event's poster) and `poster-lime.svg` (stretched to the frame, as the Event Card draws it); both switch to Figma's dark art colours (#242a28 / #7fbbe8). On a phone/tablet the frames draw the Poster component at the band's own size (350×170, 738×280), which no crop of a 4:5 image reproduces, so the capture serves `band-{390,834}-{theme}.png` (cut from the W10.01 frames) for the event poster at those widths; the site itself crops a real poster with object-fit: cover (Q5).
- **Server clock:** the dev server starts on Figma's "now", Mon 14 Dec 2026 09:00 IST (`e2e/tools/freeze-clock.cjs`, `PX_NOW`); the browser's clock is frozen to the same instant.
- **Run:** `e2e/tools/dev_server.sh` (port 3005, a dummy Google client id so "Sign in" shows as in the frames), then `PX_EDGES=1 PX_OUT=/tmp/moa-px e2e/tools/pixel_all.sh [state-regex]`. `capture.mjs` drives chrome-headless-shell (playwright-core from the clubs worktree), full page at 1x, viewport 1440×900 / 834×900 / 390×842 (842 puts the phone's fixed register bar where the frames draw it), reduced motion, `moa.theme` set before load. The Google Maps embed is served as an empty page, so the map tile shows its own fill (Figma's Map Placeholder). A page shorter than its frame is re-captured in a window as tall as the frame (the site's `min-height: 100vh` puts the footer at the bottom, as the frame does); anything still short is padded with the page background (QUALITY_BAR_PIXEL §5). This alone took W11.2 light from 79.9 to 7.4.
- **Compare:** `pixel_compare.py`, copied from the clubs lane with its `--edges` check (`PX_EDGES=1`): ref box edges (straight colour steps ≥ 48px) with no capture edge within ±1px are listed; pass = mean ≤ 2.0 and no unmatched edge. Needs Pillow + numpy: `pixel_all.sh` runs `~/.pyenv/versions/3.11.11/bin/python3 -E` by its full path (`PY=` to change; plain `python3` on this Mac is a Framework 3.13 that prints nothing and exits 0), and a compare that prints no numbers is reported as FAIL. `boxes.mjs` prints element boxes.
- **References:** `e2e/figma-refs/<state>-<width>-<theme>.png`, exported at 1x from the frame ids in §1 (get_screenshot at natural size).
- **Masks:** `e2e/tools/pixel_masks.txt`, owner-approved differences only, each with its reason: Q3 seats bar fill and Q4 card menu on W10.01; Q6 Figma slips on W1.1 834/390 and the same tablet-footer slip on W10.01 834; Q13 extras (seats left, PARALLEL, "Similar events") on W10.01; `cut:` rows for the FAQ section (Q15, pending) and the phone's wrapped seats line.

### 6.2 Results (9 Dec, third session: after the owner's Q15–Q19 decisions and the DM Sans opsz fix)

| State | Built | Pixel light (1440 / 834 / 390) | Pixel dark (1440 / 834 / 390) | Mean diff L / D | What still blocks a pass |
|---|---|---|---|---|---|
| W10.01 Event — Upcoming, free | B | **PASS / PASS / PASS** | **PASS / PASS / PASS** | 1.37 · 1.43 · 1.99 / 1.32 · 1.33 · 1.88 | Nothing: **state passes**. The phone uses the FAQ cut (Q15), the seats-line cut, `keep:` for the fixed bar, the Q13 PARALLEL / heading masks and a 1-row dark mask (Figma's last row at y 3347.6 is a half-pixel blend). |
| W2.1 Events — All upcoming | B | **PASS / PASS** / fail | **PASS / PASS** / fail | 1.55 · 1.37 · ~27 / 1.59 · 1.36 · ~23 | 390 not yet worked (phone head, chip row scroll, alert stack, pager). 834 uses the Q6 tablet-footer mask. |
| W1.1 Home — Signed out | B | fail / fail / fail | fail / fail / fail | unchanged from the second session | Not reworked (see the second session's notes in git history). |
| W11.2 Register — Your details | B | fail / fail / fail | fail / fail / fail | unchanged | Not reworked (G16 flow, sign-in line, "Back to event", sponsor tickbox G21). |

**Measured passes: 10 of 24 frames — light 5, dark 5** (W10.01 at all three widths, W2.1 1440 and 834, each light and dark). **States fully passing: 1 (W10.01).** The W10.01 passes rely on the FAQ cut (Q15, approved).

**Third session (9 Dec):**
- DM Sans opsz: tokens synced from clubs-redesign 2a70910 (`--dc-font-sans-variation: normal`, checksum test passes); `font-optical-sizing: auto` on the body; next/font loads the `opsz` axis. Nothing that passed before fails now.
- Batch 5 builds: W10.03/.05/.08 cards as Figma ("Closed on {day}", "Get told about the next one", cadence foot from `club.events_per_month`; cancelled "Tell me the new date") with the club_next alert button (POST /event-alerts `{kind: "club_next"}`; signed out asks for an email; an older API says alerts aren't here yet); the waitlist line "You'd be #N." and " · N on the waitlist" (`next_position`, `waitlist.waiting`); "Moved from …" in the date fact (`event.rescheduled.from`).
- Q19 placeholder pages (noindex): /run-a-hackathon, /customer-stories, /guides, /compare, /hackathons; the footer points at them.
- Batch 9 item 5: the feedback form caps written answers at `max_length` → `text_max_length` → 1000 (older servers), with a counter, `maxlength`, and a 422 ANSWER_TOO_LONG shown under the question; "Finishing unlocks your certificate." when `certificate_after_feedback`.
- Phone rhythm for W10.01 (tabs, sections, organiser card, rails, chips, bar) and the tablet head/footer for W2.1; the footer's store buttons use Figma's download glyph (Q20).

**Built this session (batch 5 contracts, waits on deploy; every field optional, so an older API reads as before):**
- Q1 (corrected): no price/going foot row on the Event Card (kept on the sideways row and on the phone list item's pills). The card ends 19px under the place line, as Figma.
- Q10: city crumb (`event.city`, a link only when `known`; the topic stands there on an older API); Verified pill (`club.verified`); " · 14 from your college" read in the browser after the page draws, signed in only (`GET /discover/events/{ref}/viewer`, one call per page view, the cached page never carries it); FAQ tab + section (`faq`, hidden when empty; questions open their answers); venue address · notes under the map (`venue_address`, `venue_notes`); organiser card "Organiser · 9 events · 1,240 followers" (`events_count`) with Follow (the club page's follow state; signed out it opens sign-in and follows after) and "Message the club" (`mailto:` `club.message.address`, hidden when null).
- Q11: footer link for link as Figma. /refund-policy and /grievance-officer are real pages, plain-language drafts marked "Draft for owner review" (src/content/legal.js). /partners, /careers, /press, /changelog are placeholders (noindex). Run a hackathon and Customer stories → /for-clubs, Guides → /help, Compare → /pricing, Hackathons → /events?q=hackathon (no pages of their own). LinkedIn · Instagram · X show once NEXT_PUBLIC_SOCIAL_* are set (Q16); the pixel server sets placeholders.
- Q13: PARALLEL tags, "· 86 seats left" (now after "14 from your college") and the "Similar events" heading kept; masked with reasons.
- Q14: the events list head as Figma W2.1: "Upcoming events near you" when the API knows the area, the lede "124 events in Kerala and online · updated every hour", search + "More filters" (the sheet now holds When/Topic/Type/Price/Distance, the place and List/Calendar), one chip row (quick filters, then the types), "Showing 1–12 of 124" and "Sort: Soonest first", the email alert box (POST /event-alerts; signed out asks for an address and says "Check your email to confirm"; an older API says alerts aren't here yet), "Load 12 more" and the numbered pager (?page=N → batch 5 `page`, offset on an older API; "42+" when capped).
- O25: /e/{slug} → 301 /events/{slug} (next.config.mjs redirects).
- Not built: the W10.03/.05/.08 club_next alert buttons, the waitlist position line and the reschedule notice (the API calls exist in src/api/discover.js: `eventAlert`); the W10 variant fixtures (step 3).

**Harness changes:** `cut:y0,y1` in pixel_masks.txt takes capture rows out before comparing (a section the site has and no frame draws); mask boxes are then in the frame's numbers. The desk poster art for fixtures is cut from W10.01's frames (`public/dev-preview/band-1440-{theme}.png`, as the tablet/phone bands already were). The dev server must be able to reach fonts.googleapis.com (sandboxed runs fall back to system fonts and every mean jumps by ~5). Use a scratch folder of your own for captures: the shared scratchpad was cleared by the other lane mid-run. Third session: `keep:y0,y1[,y2]` keeps a fixed element's rows (the phone's register bar and its shadow) where a `cut:` would move it, taking the rows under it from a second shot with fixed elements hidden (`capture.mjs` writes `.nofixed.png`); `PX_TOPICS=1` (dev_server.sh) makes the footer's Topics link show without waiting on the API (a slow API dropped it and failed a dark frame); `PX_ALL=1` prints every unmatched edge; `PX_PORT` picks the port.

Not measured yet (50 built states; the W10 variant fixtures were not started this session and the Figma tools were unavailable after a restart, so no new refs were exported): W2.2–W2.5, W3.1, W3.3, W3.4, W5.1–W5.3, W6.1–W6.4, W7.2, W8.1, W8.2, W9.1, W9.2, W10.02–W10.11, W11.1, W11.3–W11.7, W12.1, W12.2, W12.5, W12.6, W14.1–W14.5, W15.1, W15.2, W15.5, W0.1a, W0.2a, W0.3a, W0.4a, W0.4b. Refs on disk besides the four above: W10.02, 03, 04, 05, 06, 08, 09 at all six frames, W10.11 1440 light. W10 variants still need fixtures (their needs are listed in the previous session's notes in git history, 0c3e48d).

### 6.2b Results (10 Dec, fourth session)

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W10.01 Upcoming, free | 1.35 / 1.25 | 1.38 / 1.29 | 1.99 / 1.71 | **passes** (desk body 50 under the tabs; FAQ cut now 1682,1845) |
| W10.03 Sold out | 1.29 / 1.18 | 1.30 / 1.21 | 1.95 / 1.69 | **passes**; Q22 line masked |
| W10.05 Registration closed | 1.32 / 1.21 | 1.31 / 1.22 | 1.92 / 1.64 | **passes** |
| W2.1 All upcoming | 1.53 / 1.49 | 1.34 / 1.34 | 1.73 / 1.58 | all 6 meet mean + edges; **390 not counted**: one copy difference, Figma's "From ₹299" vs the site's "₹299" (Q26) |

**States fully passing: 3 (W10.01, W10.03, W10.05). Frames passing: 22 of 36 measured** (W10.01, W10.03, W10.05 ×6 each; W2.1 1440/834 ×4). W2.1 390 light/dark meet mean and edges but are held on Q26; W1.1 and W11.2 (12 frames) not reworked.

Built this session:
- W2.1 phone (334:7774): title 36, "Filters" Bebas 20 / 93 wide, a 15px placeholder with its ellipsis (the empty field's cancel button no longer takes its room), chips This weekend / Free / Online / first type (the rest in Filters; an "on" chip always shows), "Showing …" and "Sort: Soonest first ▾" on one row, alert field and "Alert me" side by side, no numbered pager, footer 48 under "Load 12 more". The sort reads in one weight with a small triangle (desk too). The phone frame draws five events, so its preview (`w2-1-phone`) gives five.
- Dark footer store buttons keep Figma's #15181a and hairline (every dark frame).
- Q23: online events use the pin on cards.
- Hero pills as the W10 frames: Live first; type; while open Online / Free / "🔥 Paid" / "🔥 Apply"; else "● Sold out", an ink "Registration closed" (#242a28 in dark) or "● Cancelled".
- Panel cards (sold out / closed / cancelled): title Display 30, line 14, foot 13. The phone bar says it short: "Sold out · 38 on the waitlist · Join waitlist", "Closed · Next one: Jan · Alert me" (lime; the month of the club's next event among its other or similar events, hidden when none), "Cancelled · Refunds sent · New date" (ghost; "Refunds sent" when `cancellation.refunds === "sent"`).
- One sold-out ticket: the Tickets section shows once "Join the waitlist" is pressed (Figma W10.03 draws none).
- Tests: listing-routes and topic-routes were stale since Q14 (count now in the lede, Topic in the More filters sheet); fixed the tests, not the code.
- Masks added (owner-approved): Q25 last-row on W2.1 390 and the W10 phones; the map tile's inside on W10.03/.05; Q22 on W10.03; Q4/Q13/Q15 as W10.01.

Not done: W10.02, .04, .06, .08, .09 fixtures (W10.06 reuses the Gemini poster and is next; .02/.04/.08/.09 need their poster art cut from the frames as `band-*` PNGs, and capture.mjs to serve per-state art); W1.1 and W11.2 rework.

New owner question:
- **Q26 "From ₹299"** (W2.1 phone, the Flutter Forward row): the list API has one `fee` per event, so the site writes "₹299". Add a lowest-price / several-prices field (e.g. `fee_from: true`) so the row can say "From ₹299", or approve "₹299" (mask)?

### 6.2c Results (10 Dec, fifth session)

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W2.1 All upcoming | 1.53 / 1.49 | 1.34 / 1.34 | 1.69 / 1.54 | **passes**: Q26 built, cards say "From ₹299" when `has_multiple_prices` (batch 13 `fee_from`, waits on deploy) |
| W10.06 Live now | 1.36 / 1.25 | 1.34 / 1.25 | 1.95 / 1.72 | **passes**; W10.01/.03/.05 re-measured after it, unchanged |

**States fully passing: 5 (W10.01, W10.03, W10.05, W10.06, W2.1). Frames passing: 30 of 42 measured.**

Built: the live band (agenda's current row + the room's banner + "Open live room", shown whenever `status` is live),
the agenda's lime "Now" row (LiveAgenda), "Today · …" in the hero, "288 checked in" (`checked_in`, **new field, waits on
backend**), the card "You're here? / Live room" with "Not registered? Walk-ins welcome at the desk until {reg_closes_at}"
(in-person events only; the online "Register" link stays for online events), phone bar "Live now / Hacking until 17:00 /
Live room". Harness: per-preview browser clock in capture.mjs (`clocks`), per-state poster art
`public/dev-preview/band-<state>-<width>-<theme>.png` (W10.06 cut; .02/.04/.08/.09 still to cut), `PX_SAVE` in
pixel_compare.py. Masks (reasons in pixel_masks.txt): Q4, Q13 heading, Q15 FAQ cut, Q25 last row, map inside, and a
Figma slip — the W10.06 390 frame draws no second tab row (FAQ · Organiser) that W10.01/.03/.05 390 draw.

Stopped early: `df -h /` showed 0.6–0.8 GB free (rule: stop under 5 GB). Not done: W10.02/.04/.08/.09, W1.1, W11.2,
the W11.1 sign-in card ("Continue as guest") and the W12.3 transfer UI. Pre-existing test failure, not this lane:
src/components/me/mepages.test.jsx expects "1.2K" (formatCount gives "1.2k").

### 6.2d Results (10 Dec, sixth session)

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W10.08 Cancelled | 1.55 / 1.48 | fail | fail | desk passes; tablet/phone blocked on Q31 |

**States fully passing: 5** (unchanged: W10.01, W10.03, W10.05, W10.06, W2.1). Frames passing: 32 of 48 measured.

Built for W10.08 (all widths): band "Cancelled by the club on Tue 15 Dec", the reason in quotes, "Refunds of ₹99 are on
their way to everyone (3–5 working days)." for a paid event; "Was: Sat 23 Jan 2027 · 11:00 IST"; no Directions; "Paid ₹99 ·
refunds sent" (`cancellation.refunds`, now kept by parseCancellation); a borderless "● Cancelled" pill; the card title in
ink; the page body keeps only the organiser card and the similar events (Figma draws no About/Agenda/Speakers/Venue/FAQ
sections for a cancelled event, but keeps the tab bar — Q32). Poster art band-W10.08-*. mepages.test fixed (the club card
shows "1,241", not "1.2K").

Owner questions:
- **Q31 W10.08 834/390 band:** Figma draws the band's words at x 120 on the tablet and phone too (the desk's column),
  so they wrap into 3 lines (tablet) and 6 narrow lines (phone) and the band is taller. Looks like a slip; the site keeps
  the page margin (48 / 20). A mask cannot absorb the height change. Fix the frames, or approve matching the narrow column?
- **Q32 cancelled page sections:** Figma keeps the tab bar (About, Agenda, …) on a cancelled event but draws none of
  those sections. Built as drawn (sections hidden, tabs kept), so the tabs point at nothing. Hide the tabs too (frames
  change), or keep the sections?

### 6.2e Results (10 Dec, seventh session)

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W10.02 Paid, ticket types | 1.08 / 1.01 | 1.48 / 1.38 | 1.91 / 1.64 | **passes** |
| W10.08 Cancelled | 1.55 / 1.41 | 1.00 / 0.92 | 1.92 / 1.60 | **passes** (Q31 built) |
| W10.01 / .03 / .05 / .06 | unchanged | 1.53 / 1.42 · 1.45 / 1.34 · 1.46 / 1.35 · 1.43 / 1.33 | unchanged | still pass after the tablet About change |

**States fully passing: 7** (W10.01, W10.02, W10.03, W10.05, W10.06, W10.08, W2.1). **Frames passing: 42 of 54
measured** (W1.1 and W11.2, 12 frames, not reworked).

W10.08 tablet/phone (Q31): the cancelled Status Banner keeps its 120 sides below 1024 (title 19px lines, words 1.5), so it
wraps as drawn (87 tall on a tablet, 169 on a phone); the lone "● Cancelled" pill is 26 tall below 1024; the tablet title
sits 1px higher on a cancelled page. Masks: Q4, Q13 heading, Q6 tablet footer, Q25 last row, and the phone tab bar's
missing second row (Figma slip, as W10.02/.06 390).

Built for W10.02: the register card chooses one of several tickets (Register Card kind Tickets, Radio Card 46:298;
`src/components/register/ticketchoice.jsx`): "TICKETS / From ₹299", a radio card per ticket ("Student · ₹299",
description · "12 left" when 20 or fewer), "Have a code? Add it at checkout" (the form with that ticket), "Get tickets —
₹299" (RegisterGo, so a signed-in reader still gets their own button; `state.typeId` carries the choice), and the foot
"Price includes taxes. Pay by UPI or card through Razorpay. Free cancellation until 2 Jan — refund policy." from
`paid_self_cancel` / `paid_self_cancel_until` (already on the backend's event schema; now parsed). Read in the browser
from /ticket-types; the server's card stays until then, for one ticket, or when none is on sale. Phone bar: "From ₹299 /
12 student tickets left / Get tickets". The facts line uses formatCardPrice ("From ₹299"). The "Tickets" list under the
card is not repeated while the card chooses (eventtickets.test.jsx rewritten for it).

Rhythm: Figma's tablet frames disagree by ~1.6px on About's words (24 under the label in W10.02, 25.6 in W10.01/.06);
`#about` gap 9 on a tablet puts all of them within a pixel, and the tablet FAQ cuts were shortened by 1 row. The W10.06
tablet "Now" pill sits 1px lower (top: 1px). Masks for W10.02 as the other W10 states (Q4, Q13, Q15, Q25, map inside,
tablet footer Q6) plus the W10.06 phone slip: Figma draws the phone tab bar without its second row.

Harness: refs exported this session (all 1x, light + dark): W10.07, W10.11 (390 light, 1440/390 dark), W11.1, W11.3,
W12.1–W12.6. Poster art cut for W10.02/.04/.09 (`public/dev-preview/band-<state>-*`). `boxes.mjs` now serves the
api-stubs, so client islands (tickets, live) draw as in the capture. Note: boxes.mjs runs at 09:00 (capture's
per-preview clock is not applied there).

Owner decisions this session (coordinator, 10 Dec):
- **Q31 (W10.08 tablet/phone band): copy Figma exactly.** The band's words sit in the narrow column at x 120 on the
  tablet and phone too, wrapping as drawn. Built; W10.08 passes all 6.
- **Q32 (cancelled page sections): exactly as Figma.** Keep the tab bar, leave the sections out. Already so.

#### Resume notes (end of seventh session; superseded by 6.2f)
- Done: W10.02 and W10.08 (all 6 each). Refs for W10.07, W10.11, W11.1, W11.3, W12.x on disk.
- Machine rule now (owner, 10 Dec): three slots `scratchpad/visual.slot{1,2,3}` replace visual.lock; take one with mkdir,
  hold it for the batch, check memory ≥ 20% / disk ≥ 8 GB / swap used < 16 GB every ~10 min; one dev server, one browser.
- Next, in order: W10.04 Needs approval (fixture: Civic Tech
  Hackathon, Kochi Devs, Sat 30 Jan – Sun 31 Jan 2027 · starts 09:00, Kerala Startup Mission Kalamassery, "Free ·
  applications reviewed by the club", pills HACKATHON / 🔥 APPLY / 48 HOURS, card "APPLICATIONS OPEN / Apply to join /
  The club picks 120 people from applications. You'll hear by Mon 25 Jan. / • 3 short questions — about 2 minutes /
  • Apply alone or as a team of up to 4 / Apply / Applications close Fri 22 Jan, 23:59.", agenda rows with the day
  over the time); W10.09 Online; then W1.1, W11.1 (sign-in optional: step-1 card with "Continue as guest"), W11.2,
  W11.3, the W12 pages and the batch 14 transfer page.
- W10.04 build list (worked out, not started): (1) the approval card as a panel while open + `requires_approval`:
  eyebrow "Applications open", title "Apply to join", line "The club picks {capacity} people from applications. You'll
  hear by {decide_by}.", bullets "{n} short questions — about {m} minutes" and "Apply alone or as a team of up to
  {team_max}", button "Apply", foot "Applications close {Fri 22 Jan, 23:59}."; (2) facts "Free · applications reviewed
  by the club"; (3) a multi-day date "Sat 30 Jan – Sun 31 Jan 2027 · starts 09:00 IST" (today: "… · Starts 09:00 · ends
  … IST"); (4) a "48 hours" pill for a multi-day event; (5) the agenda's day word above each row's time ("Sat / 09:00")
  instead of day headings. Speakers Imran K. (Judge), Dr. Lakshmi N. (Mentor); venue "Kerala Startup Mission,
  Kalamassery, Kochi 683503 · Overnight stay allowed on campus". Needs Q34.
- Open questions: Q33, Q34 below.

### 6.2f Results (10 Dec, eighth session)

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W10.04 Needs approval | 1.15 / 1.06 | 1.66 / 1.60 | 1.90 / 1.64 | **passes** |
| W10.09 Online | 1.45 / 1.25 | 1.12 / 1.05 | **2.08 fail** / 1.80 | 5 of 6; no edges off anywhere |
| W10.01 / .02 / .03 / .05 / .06 / .08, W2.1 | re-measured | after the phone chrome nudges | all still pass | phones improved (W10.01 390 L 1.99 → 1.93) |

**States fully passing: 8** (W10.01, .02, .03, .04, .05, .06, .08, W2.1). **Frames passing: 53 of 66 measured**
(W1.1 and W11.2 not reworked, 12 frames; W10.09 390 light).

Built for W10.04 (Q33/Q34 owner decisions, 10 Dec):
- `approvalPanel` (eventparts.jsx): while open + `requires_approval`, the card is "Applications open / Apply to join /
  The club picks {capacity} people from applications. You’ll hear by {decide_by}." with the bullets "• {n} short
  questions — about {ceil(n/2)} minutes" and "• Apply alone or as a team of up to {team_max}" (each only when its Q34
  field is sent), the button "Apply", foot "Applications close {Fri 22 Jan}, {23:59}." Phone bar: price / "Apply by 22
  Jan" / "Apply". The old "reviews every registration" note under the button stays only for a live event's link.
- parse.js reads `decide_by` (iso), `team_max` (int > 1), `questions_count` (int > 0); all optional.
- Facts: "Free · applications reviewed by the club" ("108 applied · …" when `applied_count` is sent); no seats left
  while applications are open.
- Multi-day date line: "Sat 30 Jan – Sun 31 Jan 2027 · starts 09:00 IST"; an overnight event under 24 hours keeps
  "starts 22:30 · ends 01:30 IST".
- "48 hours" pill for an event over more than one day (`duration_hours` when sent, else the span).
- Agenda over 2–3 days: one list, the day word over each row's time ("Sat / 09:00"); longer runs keep day headings.
  A row with no meta line is 61 tall; on the desk an open event with a panel card has its Agenda label 2 higher.
- TicketChoice does not replace the approval card (an approval event with several tickets keeps "Apply to join").

Built for W10.09:
- Online card panel: "Online / {price} / The join link is sent in your ticket and shown here 15 minutes before it
  starts. / Register / Times shown in India Standard Time. We’ll remind you 1 hour before." Phone bar: price /
  "Online · 17:30" / "Register". No "takes 30 seconds" or QR line on any panel card.
- Facts: "Online · {platform} link in your ticket" from `online_platform` (Q36, new) or the public link's host (Meet,
  Zoom, Teams, YouTube); "Join link in your ticket" otherwise. "(your time)" after the time for a reader in India; in
  another zone, " · 13:00–14:30 your time" (YourTime island, browser only).
- Crumb "Events › Online › This event" (to /events?type=online). The tab reads "Venue" for online events too, and
  lands on the organiser card (no Online section is drawn, as Figma). "Speakers" is always plural (Figma W10.09 with one).

Phone chrome (every W10 phone frame measured): the wordmark (header and footer) 1px lower, the footer store buttons'
glyph and words 1px lower, the bar's line under the price 1px higher, the organiser name 1.5px lower.

Harness: capture.mjs and boxes.mjs run in Asia/Kolkata (for "(your time)"). Masks for W10.04/.09 as the other W10
states (Q4 menu, Q15 FAQ cut, map inside on W10.04, Q13 heading, Q6 tablet footer, the phone tab bar's second row,
Q25 last row). FAQ cuts are capture rows `faq.top → organiser.top` (boxes.mjs), adjusted by a row where the
following content lands half a pixel off.

W10.09 390 light (2.08): everything is within a pixel, no edges off; the footer starts at y .8 in our layout
(fractional line heights above it), so its text rounds a pixel differently from Figma's whole-pixel frame, and the
footer alone is 0.9 of the 2.08. Not fixed: a per-state nudge would not be real. A later pass could make the
section heads' heights whole pixels (the rail eyebrow is 16.9, Figma 17).

### 6.2g Results (11 Dec, ninth session)

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W1.1 Home — Signed out | 1.35 / 1.23 | 1.32 / 1.35 | 1.62 / 1.51 | **passes**, no edges off |
| W10.01–.08, W2.1 | re-measured | | all still pass | no regressions |
| W10.09 | | | **2.08 fail** / 1.80 | unchanged |

**States fully passing: 9** (W1.1, W10.01, .02, .03, .04, .05, .06, .08, W2.1). **Frames passing: 59 of 66 measured**
(W11.2 not reworked, 6 frames; W10.09 390 light).

Finding: **Figma lays text out on whole-pixel line heights** (eyebrow 13 × 1.3 → 17, hero 104 × 0.88 → 92 a line,
Display/S 26 × 1.02 → 27, FAQ answer 15 × 1.5 → 23, FAQ question 15 × 1.4 → 21 on a phone, club card lines 20).
Where a frame drifts by a pixel, try the rounded line first.

Built for W1.1:
- Hero: one 4:5 poster (the home's first event, poster first) with its type tag, in place of the fan; with no event,
  a cover and "Hackathons". Chips: "Near me" (pressed once placed; otherwise asks the browser), up to 4 cities (5+
  events first, not the visitor's own), "Online". The place line is plain ("Thiruvananthapuram · Change").
- "This week near you / Happening near {city} / Free and paid events in the next 7 days": this week's near events,
  topped up to a row of 3 in the API's order (Q38). Signed-out with no place: "This week / Happening this week".
- Browse by type keeps the API's order and adds "Online {n}" from `stats.online_upcoming` (new, optional).
- Clubs sub: "Follow a club to hear about its next event first — by email or in the app" (Q39).
- Club card 271 (93 cover, avatar ring in the page colour), FAQ 61 rows, for-clubs band on `--dc-hero`, app band
  with download glyphs; the footer sits right under the app band.
- Tablet: bands 72 / 64, heads 32 under, rails 20 apart, How it works 96. Phone: stacked heads (10 / 24), the 170
  search card, compact city tiles, two week cards and two club cards 16 apart, band 48, footer 24 under its last line
  (every phone frame; W2.1's capture was 8 taller and passed only because it is cropped to Figma's height).
- Section titles track 1% (Display/M) below 1024 and 2% (Display/L) on a desk; this also took W1.1 834 from 1.8 to 1.3.

Harness:
- `pad:y,n` (new, pixel_masks.txt): n copies of capture row y put in at y, for a Q6 slip where Figma's section is
  taller than ours (W1.1 834 How it works, +21). `cut:` and `pad:` rows are applied together, bottom first.
- W1.1 390: the Q6 empty app band takes a `cut:5196,5283` (87 rows of our band's middle); the last row is the Q25
  half-blended row.
- Edge check: capture runs now count from 60% of the 48px run (a ref run needs 60% cover anyway). Chrome antialiases
  a 16px corner a pixel further along than Figma, so a 75-tall city tile's side was 43 rows (Figma 49) and missed.
- api-stubs.json "w1-1": /api/near (Thiruvananthapuram, 3 cards); capture.mjs and boxes.mjs route `/api/near`.

#### Resume here (end of ninth session)
- Done: W1.1 (6/6). Every previously passing state re-measured: no regressions.
- Next, in order: W11.1 (step-1 card with "Continue as guest"; ref on disk), W11.2, W11.3; then the W12 ticket
  pages and the batch 14 transfer page (/tickets/transfer?t=…; spec moa_be_wt/scale-clubs-v2/docs/scale/BATCH14.md;
  owner rules: once only, by email, club can switch off, cutoff final, no speaker/staff tickets, a transferred paid
  ticket can't be self-cancelled — 409 `transferred_paid` → say the organiser can cancel it); then the Q37 join link
  (BATCH17.md). W10.09 390 light last (try the whole-pixel section heads).
- W11.1 is blocked on Q41 (no passwordless sign-in in the API); W11.2 can go first.
- Open questions: Q38–Q41 below.

### 6.2h Results (11 Dec, tenth session)

| State | 1440 L / D | 834 L / D | 390 L / D | Notes |
|---|---|---|---|---|
| W11.1 Register — Sign in first | 1.18 / 1.03 | 0.35 / 0.36 | 1.86 / 1.65 | **passes**, no edges off (Q41 guest line cut) |
| W11.2 Register — Your details | 0.98 / 0.84 | 0.59 / 0.53 | 1.86 / 1.62 | **passes**, no edges off, with the Q42 / Q43 cuts (pending the owner) |

**States fully passing: 11** (W1.1, W10.01, .02, .03, .04, .05, .06, .08, W2.1, W11.1, W11.2; W11.2 counts once Q42 and
Q43 are approved). **Frames passing: 71 of 78 measured** (W10.09 390 light; W11.3 not measured yet, 6 frames).

The register flow is now Figma's (G16, G17 closed by Q41):
- Steps: **Sign in** (when sign-in is on) → [Ticket, when there is a choice] → **Details** → [Add-ons, when the club
  has a shelf] → **Pay** (anything costing something before a code; not under review) or **Done** (drawn only: the
  details or add-ons step registers). The Review step is gone; its order lines are on the card.
- Sign in (W11.1): email → "Email me a code" → the six boxes → signed in, and the flow moves on to the details by
  itself; "Continue with Google" opens the sheet; "Continue as guest" under the card (G16, masked). Back from the
  details undoes the guest choice; a signed-in reader's "Sign in" step is done and can't be reopened.
- Details (W11.2): "Filled in from your profile — check and continue." when signed in; Full name, Email (read-only
  when signed in, "Your ticket goes here"), "Phone (WhatsApp)" ("Only for event-day updates"; the account's phone is
  shown "+91 98••• ••210" until the field is used), "College or company" (optional, unmarked), "FROM THE CLUB" and
  the club's questions ("(optional)" after the ones that are; no stars anywhere), "Keep me posted about {club}
  events" (ticked to start with), "Share my name and email with this event's sponsors" (only for an event with
  sponsors) and its note under the button.
- Pay (W11.3, not yet measured): "Pay ₹N", UPI / Card / Net banking radios (Razorpay opens on the one picked,
  `prefill.method`), the discount code, "Pay ₹N with UPI", "Payments are handled by Razorpay. We never see your
  card or UPI PIN."
- The checkout header is the desk's; below 1024 the site's own header shows (as the 834 / 390 frames). The "Back to
  event" link is gone (no frame draws it); the card's "event page" link stays.
- Cloudflare Turnstile (owner, batch 19) renders before "Email me a code" only when NEXT_PUBLIC_TURNSTILE_SITE_KEY
  is set; its token goes as `turnstile_token`. The pixel server blanks the key, so no capture draws it. CSP
  (report-only) allows challenges.cloudflare.com for scripts and frames.

#### Register contract (for the backend; batch 19 landed the sign-in half)
- `POST /api/v1/auth/email/login-code` `{email, turnstile_token?}` → **204, no body**, for any address. The site
  keeps its own 60-second "Send again" timer (a resend inside a minute is silent on the server).
- `POST /api/v1/auth/email/login` `{email, code, full_name?, totp_code?}` → the same tokens / cookies as
  `/auth/token`. `full_name` is the details' name when typed. Refusals read as the other doors: `CODE_INVALID`
  (`errors.attempts_left`), `CODE_LOCKED`, `CODE_EXPIRED`, 401 `TOTP_REQUIRED` / `TOTP_INVALID` (the step then asks
  for the authenticator code and sends it as `totp_code` with the same mailed code), 403 `ACCOUNT_SUSPENDED`, 429.
  A 404 (an API without it) says signing in by code isn't available and offers Google or the guest path.
- `GET /user/profile/me` may send `organisation` (string): it fills "College or company".
- `POST /events/registration/{id}/register` gains three optional fields, each sent only when there is something to
  say: `organisation` (string, ≤ 120, trimmed), `follow_club: true` (the "Keep me posted" box; follow the club for
  the email if signed out), `share_with_sponsors: true` (the sponsor box). Unknown fields must be ignored by an older
  API (they are today).

Harness: `focus` map in capture.mjs (a field the frame draws focused, focused without scrolling); `probe.mjs` prints
any expression on a preview; RegisterPreview (dev-preview) gives a fake signed-in Meera (or nobody) and seeds the
tab's draft. The W11 band art (`band-W11.{1,2}-{834,390}-*.png`) is the card's poster cut from the frames.

Findings: Figma's phone footer store buttons are a pixel lower on W11.1 (as W10) — the site-wide nudge stays. The
card's 15/700 name sits a pixel lower in its 19px line than Chrome sets it (nudged on every width).

#### Resume here (end of tenth session)
- Done: W11.1, W11.2 (6/6 each). Not re-measured this session: W1.1, W2.1, W10 (no shared CSS changed except the
  header split, which only applies on register pages).
- Next: W11.3 (fixture: Flutter Forward Kochi, student ticket ₹299, code EARLYGDG −₹100; title and card lines per
  the frame; "Free cancellation until … — refund policy" needs the cancel cutoff), then the W12 pages and the batch
  14 transfer page, the Q37 join link, Q38/Q40 on W1.1 (stats.online_upcoming is live in batch 19), W10.09 390 light.
- Open questions: Q42, Q43 below.

#### W11.3 Pay (eleventh session, 11 Dec) — PASS 6/6
| Frame | light | dark |
|---|---|---|
| 1440 | 1.09 | 0.93 |
| 834 | 0.36 | 0.32 |
| 390 | 1.80 | 1.58 |
All 0 edges off. Masks: the tablet footer (Q6) and the phone's last dark row (Q25), nothing else. Fixture:
`w11-3?step=pay&ticket_type=21&code=EARLYGDG` (the link's ticket param is `ticket_type`), Flutter Forward Kochi,
student ₹299, code −₹100 (capture settles 1.5s for the auto check). Built: Pay title from the subtotal (Q45 keeps
Figma's "Pay ₹299"), UPI/Card/Net banking radio cards (`prefill.method` to Razorpay), the code behind "Have a
discount code?", the card's lines ("Student ticket", "Code EARLYGDG", "Total (incl. GST)"), the cancel cutoff line
from `paid_self_cancel_until`. The bar's Back button is gone on every step (Figma W11 draws none): the stepper's done
steps go back (buttons, as before). W11.1 and W11.2 re-measured after: still 6/6. Full suite 2786/2786.

#### Resume here (end of eleventh session)
- Done: W11.1, W11.2, W11.3 (6/6 each).
- Next: the W12 pages and the batch 14 transfer page, the Q37 join link, Q38/Q40 on W1.1 (stats.online_upcoming is
  live in batch 19), W10.09 390 light, then every remaining state.
- Open questions: Q42, Q43, Q46 below.

#### Twelfth session (11 Dec) — Q42–Q46 applied; W12.1 and W12.3 PASS 6/6
| Frame | W11.1 L / D | W11.2 L / D | W11.3 L / D | W12.1 L / D | W12.3 L / D |
|---|---|---|---|---|---|
| 1440 | 1.18 / 1.03 | 0.98 / 0.84 | 1.04 / 0.89 | 0.77 / 0.67 | 0.87 / 0.90 |
| 834 | 0.35 / 0.36 | 0.59 / 0.53 | 0.35 / 0.32 | 0.48 / 0.43 | 0.29 / 0.44 |
| 390 | 1.86 / 1.65 | 1.86 / 1.62 | 1.79 / 1.57 | 1.94 / 1.70 | 1.83 / 1.81 |
All 0 edges off.

Built:
- **Q45** the Pay title is what is paid after the code ("Pay ₹199"), masked; **Q46** a small "Remove" beside the
  card's "Code …" line (Pay step only, idle), masked; Q42/Q43 masks marked approved.
- **Signed-in desk header** (every W12/W15 frame): theme, a 40px round My tickets link (ticket icon), the avatar
  alone (32, grey `--dc-sunken` with a `--dc-line` ring, initials 12/700); no "Get the app". Below 1024 unchanged.
  The avatar shows the reader's own initials; Figma's sample says "AR" (masked by the owner's sample-data rule).
- **W12.1** `/tickets/{id}`: crumb "My tickets › {name up to its colon}"; the card (title 30 linking to the event
  page, when · where 14/21, the QR on white 240/200 with 24/20 inside, "Meera Iyer · #GH-0412" 15/700 on 19,
  a Works offline pill with Figma's 0 1 2 shadow); Add to calendar / Apple Wallet (`GET /events/tickets/{id}/
  wallet.pkpass` as a blob) / Directions in Button/S (18, 4%, r4); one card of Link Rows (70 + their rule): Bring
  a friend (the poster offer), Transfer to someone / Transfer sent (`transfer`), Cancel my ticket (`can_cancel`;
  `cancel_refusal: transferred_paid` → "only the organiser can cancel it", not a link). A ticket type, or a paid /
  pending ticket, is said under the holder line; a plain free one says nothing (as the frame). The club's rendered
  design keeps its PDF button and the guidelines row (no frame draws that view). Masks: Q47 the real QR, the
  initials, Q6, Q25.
- **W12.3** `/tickets/{id}/transfer` (signed in, or the emailed link's `?s=`): the form, refusals in words (once
  only, cutoff final, club switch, speaker/staff `role`, checked in, started, unpaid), SAME_HOLDER / CLUB_EMAIL /
  RECIPIENT_REGISTERED under the field, `client_ref` so a double press is one offer, "Transfer sent" with "Take it
  back". Masks: Q49 lede, Q6, Q25.
- **Accept** `/tickets/transfer?t=` (no frame; W12.3's column): who sent it, name / phone / the event's questions,
  accept signed in or as a guest (guest session kept via storeGuestTokens), SIGNED_IN_AS_OTHER → "Take it as a
  guest", expired / taken back / accepted / cutoff in words.
- **Holder cancel** `/tickets/{id}/cancel`: ticketcancel.jsx on `/tickets/cancel/mine/{code}`; `transferred_paid`
  and `deadline` refusals with "Write to {organiser}". Its layout is still the old card, not W12.2's (next).

Harness: api-stubs entries take an optional `status` (a 404 for the ticket's rendered image); `PX_WAIT` in
boxes.mjs; previews `w12-1`, `w12-3` (TicketPreview / TransferPreview in registerPreview.jsx, Meera signed in);
capture focuses W12.3's email field.

#### Resume here (end of twelfth session)
- Done: W12.1, W12.3 (6/6); W11.1–W11.3 re-measured with Q42–Q46 (6/6 each). Full re-measure of every state:
  see 6.2i below.
- Next, in order: W12.2 in the frame's layout (the holder route exists; "Cancel your ticket?", the refund box, the
  reason select, "Cancel ticket and refund ₹199" / "Keep my ticket"), W12.4–W12.6, then the Q37 join link
  (BATCH17: the ticket page reads `s` and calls `/events/tickets/{id}/join`; `online_join` on the payload), Q38/Q40
  on W1.1, W10.09 390 light, every remaining state.
- Open questions: Q47, Q48, Q49 below.

### 6.2i Full re-measure (11 Dec, twelfth session, after the signed-in header)
Every state in frames.txt, PX_EDGES=1: **14 states fully pass** (W1.1, W2.1, W10.01, .02, .03, .04, .05, .06, .08,
W11.1, W11.2, W11.3, W12.1, W12.3). **89 of 90 frames pass**, all with 0 edges off; the one fail is still W10.09 390
light (mean only, as in 6.2f). No regressions from the header split or the signed-in header.

#### Thirteenth session (11 Dec) — W12.2, W12.5, W12.6 PASS 6/6; W1.1 Q38/Q40; W10.09 390 light passes; Q37; offline
| Frame | W12.2 L / D | W12.5 L / D | W12.6 L / D | W1.1 L / D | W10.09 L / D |
|---|---|---|---|---|---|
| 1440 | 0.85 / 0.75 | 1.02 / 0.89 | 0.94 / 0.81 | 1.30 / 1.17 | 1.43 / 1.23 |
| 834 | 0.32 / 0.30 | 0.29 / 0.26 | 0.28 / 0.25 | 1.30 / 1.33 | 1.12 / 1.05 |
| 390 | 1.85 / 1.63 | 1.86 / 1.62 | 1.89 / 1.63 | 1.59 / 1.48 | 1.91 / 1.66 |
All 0 edges off.

**Harness fix (urgent, 12 Dec):** plain `python3` on this Mac is a Framework 3.13 that prints nothing and exits 0.
`pixel_all.sh` now runs `~/.pyenv/versions/3.11.11/bin/python3` by its full path, and a compare that prints no
numbers is reported as `FAIL no measurement`. Checked both ways: a wrong capture prints FAIL (mean 180), and the
broken Python prints FAIL. Every number in this session came from runs that printed means.

Built:
- **W12.2** `/tickets/{id}/cancel` and the email's `/tickets/cancel?t=` in the W12 column: "Cancel your ticket?",
  "{event} · {day} · {type} ticket" (`ticket_label`, optional), the green card "You get ₹199 back / Free cancellation
  until {cancel_deadline}. The refund goes to the {UPI} account you paid from in 5–7 working days." (`refund.refund`,
  `refund.method` optional; a kept gateway fee is said; a free ticket: "Your seat goes to someone else"), the reason
  select (field-sizing: content, 160 at its value; "Rather not say" sends none), "Cancel ticket and refund ₹199" /
  "Cancel my ticket", "Keep my ticket" (back to the ticket). One press cancels: the page is the question. 502
  REFUND_FAILED keeps the ticket and says so. Masked (owner's correctness rule): "5–7 working days" (Razorpay's stated
  time; Figma "3–5") and "only seen by you and the organisers" (the club's alert carries the reason; Figma "our support
  team"). Q6, Q25.
- **W12.5** `/claim/{token}` in the W12 column: "Spot open" pill, "A spot opened up — it’s yours", "{event} · {day} ·
  {place}", the hold card ("Held for you for 11 h 42 min / If you don’t claim it by {day}, {time}, it goes to the next
  person."), "Claim my spot" (or "Claim and pay ₹299"), "I can’t go — pass it on" (asks once more, in place). The name
  field only when the line has no name; email, code and the order only when the offer needs them. The club-confirmed
  pay link keeps its words. Masked: the hold line's date (sample-data rule: Figma's "Thu 17 Dec, 22:10" doesn't fit
  its own 11 h 42 min on Mon 14 Dec 09:00), Q6, Q25.
- **W12.6** `/requests/{token}` in the W12 column: "Your application", "{event} · {club}", three choice cards (sent
  "Fri 18 Dec, 21:04"; "Club is reviewing" with "Decisions by {decide_by}" (Q34) or "You’ll hear by email"; "Decision
  emailed to you / Accepted → ticket attached"), "Edit my answers" (only with `answers_url`, backend ask) and
  "Withdraw" (asks first). Other statuses keep their words in the same column. Button/S labels set 1.7px narrower in
  Chrome: 15 in each side keeps both buttons' edges on Figma's. Masks: Q6, Q25 only.
- **Q38 / Q40 (W1.1):** "Near you · Coming up near {city} · Free and paid events coming up near you"; the app band
  shows the stores' official badges (public/brand/stores: Apple's SVG unchanged, Google's PNG with its clear space
  trimmed), 52 tall, stacked on a phone; "Online 53" from `stats.online_upcoming`. Both masked as approved.
- **W10.09 390 light:** the rail eyebrow is 13/17 (Figma's box; was 16.9), which puts the footer on a whole row.
  Rounding the crumb and agenda lines too was tried and reverted: it moves every W10 state's capture-row FAQ cuts.
- **Q37 join link:** the ticket page shows an online event's join card from `online_join`, else GET
  `/events/tickets/{id}/join` (signed in, or the emailed link's `?s=`): the link while open (new tab, http(s) only),
  when it opens otherwise (asked again as it opens), or that the club set none. A visitor with only the emailed link
  gets the join card.
- **Works offline (owner, 11 Dec):** `public/ticket-sw.js`, scope /tickets/ only: ticket pages network-first, kept by
  path (never the `?s=`), and the hashed build files; never the API. The page keeps only what the drawn ticket shows
  (`utils/ticketoffline.js`), per id, dropped two days after the event; with no network it opens that copy with "You’re
  offline. This is the copy saved on this device…". Sign-out (`clearSession`) deletes every kept ticket and the cache.
  Checked in a real browser on a production build (`e2e/tools/offline.mjs`; needs `next build` + `next start`, as dev
  pages don't hydrate offline): online once, then API and network cut → the ticket, its QR and the offline line.

### 6.2j Full re-measure (11–12 Dec, thirteenth session, pyenv Python, after the rail eyebrow change)
Every state in frames.txt (54 rows × light/dark), PX_EDGES=1, every line printed a mean: **18 states fully pass,
108 of 108 frames**, all 0 edges off: W1.1, W2.1, W10.01, .02, .03, .04, .05, .06, .08, .09, W11.1, W11.2, W11.3,
W12.1, W12.2, W12.3, W12.5, W12.6. No regressions. (The twelfth session's 14 states / 89 of 90 were from runs that
printed means, so that count stands.)

#### Resume here (end of thirteenth session)
- Done: W12.2, W12.5, W12.6, W10.09 (6/6 each); W1.1 re-measured with Q38/Q40 (6/6); Q37 join link; ticket offline
  cache. Full re-measure 6.2j: 18 states, 108/108 frames.
- Next, in order: W12.4 once Q52 is answered; then the remaining inventory states not in frames.txt, starting with
  the ones on the event/register path (W10.07, W10.10, W10.11, W11.4–W11.7), then W13–W15, W2.2–W2.5, W1.2, W3–W9,
  W16+ and W0.x. For each: preview + api-stubs entry + frames.txt row, measure with
  `PY=~/.pyenv/versions/3.11.11/bin/python3`.
- Open questions: Q50–Q56 below.

#### Fourteenth session (12 Dec) — W11.4, W11.5, W11.6, W11.7 PASS 6/6 (stopped early on the owner's word)
| Frame | W11.4 L / D | W11.5 L / D | W11.6 L / D | W11.7 L / D |
|---|---|---|---|---|
| 1440 | 0.96 / 0.83 | 1.17 / 0.98 | 0.98 / 0.84 | 1.34 / 1.14 |
| 834 | 0.35 / 0.32 | 0.45 / 0.40 | 0.34 / 0.31 | 0.38 / 0.35 |
| 390 | 1.88 / 1.66 | 1.79 / 1.56 | 1.86 / 1.63 | 1.96 / 1.73 |
All 0 edges off. W11.1–W11.3 and W12.6 re-measured after the shared changes: still 6/6 (W12.6 a little better).

Built:
- **W11.5** success.jsx rewritten as the frame: "Registered", "You’re going!", "Your ticket is in your email[ and under My
  tickets]. Show the QR at {entry_point | the entrance}." (`entry_point`, new optional event field, backend ask), the
  ticket card (140 white QR box, links to /tickets/{id}, "Works offline once opened."), Add to Google Calendar (direct
  link) / Add to Apple Wallet (signed in) / Get the app (the app dialog), "Bring a friend" (poster offer; the referral
  clause only when the poster sends `referral`, Q52). Old "You're in" CSS removed. Masks: Q47 real QR, Q6, Q25.
- **W11.6** requested.jsx rewritten: "Application sent" (teal), "We’ll let you know by {decide_by}" (else "by email"),
  "The club picks {capacity} people. You’ll get an email either way.", the three steps, "See my request" (else "Back to
  the event"). Paid: step 2 says the pay link. registerEvent now passes `decide_by`.
- **W11.7** onwaitlist.jsx: a signed-in reader already waiting (viewer_waitlist status waiting) gets the frame's page
  from Closed: "On the waitlist" (amber), "You’re #39 on the waitlist", the lede's "— usually 20–40 before the day"
  only with `waitlist.typical_openings {low, high}` (Q22 → backend ask, optional), "If a spot opens" card (WhatsApp
  only when the club sends updates; hold from offer_hours), "Leave the waitlist" (asks once).
- **W11.4** a try Razorpay reports failed (`payment.failed`, then the window closes) → outcome "failed": the Pay step
  becomes "Payment didn’t go through", the red alert (reason by method; "5–7 working days" copy), "Your ticket is held
  for N minutes." (`hold_expires_at` on the registration response, backend ask, optional), "Try again with UPI",
  "Pay by card instead" (switches method and pays), "Still stuck? Help → Payments, or message the club."
- Summary: start-only date line (Figma W11, also multi-day), lines listed only for more than one line (W11.4), a
  `price` override for the end states.
- Site-wide: DM Sans's own arrows (public/fonts/dm-sans-arrows.woff2, U+2190–2199 cut from DM Sans, OFL) first in
  --dc-font; next/font's latin subset has none, so Chrome drew Arial's →.

Harness: capture.mjs `click` map + a stand-in Razorpay that fails the try (W11.4); previews w11-4…w11-7; stubs w11-4,
w11-5, w11-7 (api-stubs.json was rewritten by json.dump with indent 2 — content unchanged otherwise); band art
band-W11.{4,5,6,7}-*.png (W11.6's cut from its frames). Lesson: never run `prettier --write` here — there is no
prettier config, so it reformats whole files to 80 columns (reverted this session by a 3-way merge).

#### Resume here (end of fourteenth session)
- Done: W11.4–W11.7 (6/6 each). States fully passing: 22 (the 18 of 6.2j + W11.4–W11.7), 132 frames. No full
  re-measure this session (stopped by the owner); W11.1–3 and W12.6 re-measured.
- Next, in order: **W12.4 (Q52 decided: build as drawn, referral + hoodie)** — refs on disk; `parseReferral` reads
  `referral {url, top_n, reward}` on the poster (match BATCH24_REFERRALS.md in moa_be_wt/scale-clubs-v2 once it exists);
  keep the poster maker reachable. Then W10.07, W10.10 (refs on disk), W10.11, W13–W15, W2.2–W2.5, W1.2, W3–W9, W16+,
  W0.x; full re-measure at the end.

#### Fifteenth session (11 Dec) — W12.4 PASS 6/6; referrals wired (BATCH24); /requests/{token}/answers (BATCH23)
| Frame | W12.4 L / D |
|---|---|
| 1440 | 0.90 / 0.78 |
| 834 | 0.43 / 0.38 |
| 390 | 1.94 / 1.67 |
All 0 edges off. Re-measured after the shared changes: W11.3, W11.5, W12.1 still 6/6 (means unchanged).

Built:
- **W12.4** /posters/{ticket} opens on the share page (posterpage.jsx `ShareView`, styles/ticket.css `.ps`): crumb,
  "Tell your friends", the referral line (`referralLine`: "… credited to you." + "Top N sharers get {reward}." only with
  both; without referrals "Share your poster — it carries your own link to the event."), the poster card (kicker
  "I’m going to", event name, the photo circle with initials or the photo, name, "Sun 20 Dec · {venue}", the holder's
  link without https://), chips WhatsApp status / Instagram story / LinkedIn / Copy link / Download, the photo line.
  The chips share the server's drawing (story size when offered, read in the background so a phone's sheet opens on
  the tap); no file sheet: WhatsApp opens wa.me with the caption, Instagram story / Download save the PNG. The maker
  (photo, framing, sizes; G49) opens from the photo circle or `?edit=1`, and has "Back to sharing". Three card texts
  sit 1px lower (`top: 1px`, measured) and the kicker / note lines are rounded as Figma's text boxes (17, 20).
- **Referrals (BATCH24, final shapes)**: `api/referrals.js` GET /referrals/tickets/{ticket}?s=&device_id= and
  GET /me/wallet; `parseReferral` takes `link`/`reward_text` (tickets route) and `url`/`reward` (the poster's own
  `referral`). W11.5's "friends who sign up from it get credited" reads either. `utils/ref.js`: `ref` kept 30 days in
  the `moa_ref` cookie, first touch wins (a club site's `sref` only when nothing is kept, and a real link replaces
  it); `moa_did` random device id (1 year) sent as `device_id` on every registration and on the referral read. Pay
  step: "Use my ₹N credit from {club}" (ticked) when /me/wallet has credit at the club (registerClub now carries
  `id`); spent on the ticket only, up to its price; "Your credit −₹N" line; `use_wallet: true` on register.
- **/requests/{token}/answers** (requestanswers.jsx; Q51 / BATCH23): GET|PUT /registration-requests/{token}/answers,
  every question prefilled through QuestionField with the conditional rules; 400 field errors on the fields; 409
  REQUEST_NOT_EDITABLE reasons (not_pending, decided, no_questions, event_closed) in words; saved → "Your answers are
  saved" + View your registration. Token-page headers (next.config.mjs). The cancel preview's `ticket_label` /
  `refund.method` were already built.

Harness: preview `w12-4` (PosterSharePreview), stubs `w12-4` (+ w11-5's referral moved to the tickets route), masks
W12.4 (header initials, Q6 tablet footer, Q25 phone last row). The pixel server ran on port 3011 this session
(`PX_PORT=3011`, `PX_BASE=http://localhost:3011`): something else was calling port 3007.

W10.10 (next) spec, from 343:51161 / 343:51889: signed-in holder of a paid-or-free ticket (client: GET /events/info →
`myRegistration`). Chips: "You’re going" (lime, the FREE pill's style) then the category only (Free and interests
hidden). Card (792, pad 20, gap 12, r16): eyebrow "YOU’RE GOING"; "Ticket #GH-0412" Bebas 30/30; "Show the QR at
{entry_point}. It works offline once opened." 14/21; QR box 120 (white, r12, 96 code; real code, Q47 mask); chips Add
to calendar / Bring a friend (→ /posters/{id}) / Transfer / Cancel (38, gap 8); lime "Open ticket" 44 full width;
"Need to change something? Your ticket page has every option." 13/19.5 muted; tabs at y 820. Phone bar (390):
"You’re going" Bebas 26 + "Sun 20 Dec · 09:00" 13/19.5, "Open ticket" 225×44. Facts unchanged from W10.01.
W10.07 needs public recap data that doesn't exist (backend ask below) — leave it until the backend answers.

#### Resume here (end of fifteenth session)
- Done: W12.4 (6/6), referrals wiring, request answers page. States fully passing: **23** (22 + W12.4), **138 frames**.
  No full re-measure this session.
- Lane B (feat/event-pixel-b) owns W5.1–W5.3, W6.1–W6.4, W7.2, W9.1, W9.2: skip them here.
- Next, in order: **W10.10** (spec above), W10.11, W13–W15, W2.2–W2.5, W1.2, W3, W4, W7.1/W7.3+, W8, W16+, W0.x;
  W10.07 when the backend has public recap; full re-measure at the end.

#### Sixteenth session (11 Dec) — W10.10 PASS 6/6 (stopped by the owner during W10.11)
| Frame | W10.10 L / D |
|---|---|
| 1440 | 1.24 / 1.15 |
| 834 | 1.60 / 1.52 |
| 390 | 1.96 / 1.70 |
All 0 edges off. W10.01–W10.09 re-measured after the shared change: still 6/6 each (means within ±0.05 of before).

Built:
- **W10.10** (register/going.jsx): signed in with a paid-or-free ticket for an event still to come (open, full, closed,
  soon; live keeps the live card), `GoingChips` swaps the pills for "You’re going" (the Free pill's lime, 26 tall, no
  rule) + the type, and `GoingCard` swaps the register card for the ticket: eyebrow, "Ticket #GH-0412", "Show the QR at
  {entry_point | the entrance}. It works offline once opened.", the white 120 tile with the real 96 QR (links to the
  ticket), Add to calendar (CalendarButton) / Bring a friend (/posters/{id}) / Transfer / Cancel (38 pills), lime Open
  ticket, the muted "Need to change something?" line. Phone bar: "You’re going", "Sun 20 Dec · 09:00", Open ticket.
  No card menu on the going card (Add to calendar is in it; the phone keeps the poster-corner menu, Q4).
- `useMine` (going.jsx): one GET /events/info per page shared by the card, the pills and RegisterGo (kept only while
  it runs; a paid-now re-read tells the others). `myRegistration` also reads `entry_point` (BATCH25 puts it on
  /events/info), used when the event page has none.
- Harness: preview `w10-10` (SignedInPreview + W10.01's fixture with `entry_point: "Gate 2"`), stub `w10-10`
  (/events/info/501). Masks W10.10: W10.01's (Q4/Q6/Q10/Q13/Q15) shifted by the card's +162, Q47 (the 96 pattern
  only, the white tile is compared), header initials, and **Q65** (phone: the tabs' second row cut).

W10.11 (started, NOT committed): `git stash list` → "W10.11 every-section WIP (session 16)". It holds: parse
`prizes [{label, prize}]`, `tags [..]`, `contact_role` (optional); eventpage.jsx — High demand moved from a chip to the
facts line, topic pills plain (no dot/tone), the prize chip only without a prizes list, co-hosts as one face + "A + B"
+ the host's tag, `ClubTag` (Verified, else the followers in the Tag style), tabs/body in Figma's order (prizes after
speakers, sponsors + partners one tab, contact before organiser, no team tab); fixture `everySection()`, preview
`w10-11` with a share row, games stub `w10-11`. Still to do (the `Prizes`/`Backers`/`Contact` calls in the stash pass
new props the components don't take yet): Prizes grid by place, one "Sponsors & partners" section with horizontal
tiles, guidelines "- " lines as • bullets, speakers' bios behind a tap + the hint line, Play-on-the-day teaser in
PlayEntry (games on, not playable yet), tags pills under About, Read more style, Team / Contact / Share restyles,
tabs on one row (no wrap) at ≥768, then masks/pads (Q4 Share/Calendar row, Q66–Q69 below) and the 390 frame.

#### Resume here (end of sixteenth session)
- Done: W10.10 (6/6). States fully passing: **24** (23 + W10.10), **144 frames**. No full re-measure.
- Lane B owns W5.1–W5.3, W6.1–W6.4, W7.2, W9.1, W9.2: skip them here.
- Next, in order: **W10.11** (`git stash pop` the WIP above, finish the list), W10.07 (build against BATCH25's names:
  `event.recap {attended_count, demos_count, rating_avg, rating_count, winners [{place, name, team}], photos}`, agenda
  `slides_url` / `recording_url`, the viewer's `certificate_url` on GET /discover/events/{ref}/viewer — not the event),
  W13–W15, W2.2–W2.5, W1.2, W3, W4, W7.1/W7.3+, W8, W16+, W0.x; full re-measure at the end.

### 6.3 §5.7 visual checks (P5 components), 8 Dec
1. Dark gate: W10.01, W1.1, W2.1 and W11.2 take `tokens-dark.css` in dark at all three widths; checked side by side with the dark frames.
2. Sign-in sheet in dark: not opened (needs a click flow in the capture).
3. Header (W1.1/W10.01 at 1440): 64 tall, wordmark, nav, search, theme, Sign in, Get the app at the frame's positions (±1–2px; nav x off by up to 2px). Sign in shows only with `NEXT_PUBLIC_GOOGLE_CLIENT_ID` set (the pixel server sets a dummy). Fixed: Events is the current tab on an event page.
4. Buttons: lime on register (Continue), hero Search, clubs band; ghost elsewhere. No regression seen on the ink bands checked (home clubs band, app band).
5–6. Fields/register: register fields, stepper and title render at the frame's column; numeric field check pending (the box tool doesn't stub the API yet).
7. Event card: two meta lines with icons OK; media now 325 tall (Figma, every width); date badge OK light and dark; the dashed foot row is the main remaining card difference.
8. Footer: five columns, 290 brand column, store buttons side by side at 1440 now match; phone footer not checked.
9. Old pages on `--dc-slate`: not checked.
10. DM Sans opsz 14 / Plex Mono: agenda times in Plex Mono match the frame's glyph widths at 1440.
11. Motion: captures run with reduced motion; not checked.

### 6.4 Questions for the owner

Answered 8 Dec (MASTER_PLAN "Owner decisions made"), built 9 Dec on feat/event-page-redesign:
- **Q1 Card foot row: KEEP** (superseded 9 Dec: DROP, below) the dashed price/going row. Built as before. Note: Figma's Event Card (331:4005) and every frame draw the card *without* it, so keeping it means each card row stays 44px taller than its frame and W1, W2, W3, W5, W6 and W10 cannot pass while it stays (a mask cannot absorb a height change). → Q12.
- **Q2 Register copy: Figma word for word.** The open card's button reads "Register — takes 30 seconds" with "You'll get a QR ticket by email and in the app." under it (desk/tablet; the phone bar keeps "Register", as its frame does). Not on events that review each registration (no ticket straight away): the approval line shows there instead.
- **Q3 Seats bar fills by seats taken.** Already so; the bar's fill is masked on W10.01 (Figma fills by spots left).
- **Q4 Share / Add to calendar in the register card's menu.** A "⋯" in the card's top-right corner (desk/tablet) opens Share, Add to Google Calendar and the .ics file; on a phone it sits on the poster band's corner so the CTA bar keeps Figma's layout. The +50px row under the facts is gone. Masked (36×36) on W10.01.
- **Q5 Crop posters on phone and tablet.** `.ep-poster` uses object-fit: cover below 1024 (no blurred copy); the desk keeps the whole poster.
- **Q6 Figma slips on W1.1 834/390:** masked with reasons in pixel_masks.txt — How it works at x 60, the clipped app-band title and the footer at x 8 (834); the empty app band (390).
- **Q7 Phone row-card list: built.** `EventCard phoneList` turns into Figma's Event List Item below 768 (84×105 thumbnail; club, name 15/700, when, where; price and status pills; padding 12, gap 14, radius 14, 10 apart) on the events finder, topic pages and the event page's rails (two items on a phone, two across on a tablet, as the frames). "Few spots left" now shows while an event fills (ten or fewer seats, or the last 15%), on the card's poster and the row.
- **Q8 Dates "Sun 20 Dec · 09:00" site-wide:** `formatWhen`/`formatTime`/`formatDay` are 24-hour with no comma; the event hero is "Sun 20 Dec 2026 · 09:00–18:00 IST" and the card's deadline "closes Sat 19 Dec, 18:00", as the frames write them. The RSS feed's RFC dates are unchanged.
- **Q9 Home copy word for word:** "Your details fill in for you. Paid tickets go through UPI or card.", "Your ticket works offline. Your certificate arrives after." and "Pro free for 14 days." (the old test that forbade "offline" now checks Figma's line).

Answered 9 Dec (MASTER_PLAN "Owner decisions made"), built 9 Dec (second session):
- **Q1 CORRECTED: DROP the dashed foot row.** Figma's card has none. Built (styles/cards-hero.css).
- **Q10: BUILD ALL** — city crumb, Verified, "N from your college", FAQ tab, venue address/notes, organiser event count + Follow / Message the club. Built on the batch 5 contracts (waits on deploy).
- **Q11: footer exactly as Figma**; Refund policy + Grievance officer real pages (drafts for owner review); Partners, Careers, Press, Changelog placeholders. Built.
- **Q12:** settled by Q1 corrected.
- **Q13: KEEP** PARALLEL, "· N seats left" and "Similar events"; masked as approved on W10.01 (1440, 834, 390).
- **Q14: rebuild the events-list head as Figma.** Built; W2.1 1440 passes.
- **O25 (club): /e/{slug} → 301.** Built in the website.

Answered 9 Dec, built 9 Dec (third session):
- **Q15: cut the FAQ from the comparison.** Approved; the `cut:` rows stay on W10.01 (all widths).
- **Q16 / Q18: placeholders stay.** Social links hidden until NEXT_PUBLIC_SOCIAL_* are set; the refund / grievance drafts stay marked for review.
- **Q17: the weekly copy stays** ("once a week"); the backend's digest cadence is the backend lane's to match.
- **Q19: placeholder pages (noindex)** for Run a hackathon, Customer stories, Guides, Compare and Hackathons. Built.

Open (new, 9 Dec, third session):
- **Q20 Footer store buttons:** Figma's footer draws a download glyph on both store buttons (not the Apple / Play logos); built as Figma. The store logos stay on the app band.
- **Q21 W10.05 copy:** Figma's button reads "Get told about the next one" (the brief said "Tell me about the next one"); built as Figma.
- **Q22 W10.03 "usually 20–40 before the day":** no field carries it; left out. Add an API field, or drop it?
- **Q23 "Online" icon:** Figma's card uses a pin for online events; the site uses a monitor. Keep the monitor?
- **Q24 "Moved from …":** no frame draws the reschedule notice; built as a line in the date fact. Send a frame if it should look different.
- **Q25 W10.01 390 dark last row:** Figma's frame ends at y 3347.6, so its last row is a half-pixel blend; masked (1 row). Approve.
- Pre-existing test failures not from this lane: listing-routes and topic-routes (they were failing before this session; they look tied to the Q14 head changes and need a look).

Older open questions:
- Masks still only candidates: the map tile's inner area (Figma's placeholder text vs a real map).

Open (new, 10 Dec, seventh session):
- **Q33 W10.02 card copy:** (a) "Price includes taxes." is Figma's words on every paid event; it is only true if clubs'
  prices are tax-inclusive (GST). Keep it for every paid event, or only when the club says so? Recommendation: keep it
  (prices are shown as charged) and have the backend lane confirm no tax is added at checkout. (b) A ticket's "N left"
  shows when 20 or fewer are left (Figma's "12 left"); the phone bar says "12 student tickets left" for the chosen
  ticket. Recommendation: keep 20.
- **Q34 W10.04 "Needs approval" card data:** the frame's card needs three things the API doesn't send: when applicants
  hear back ("You'll hear by Mon 25 Jan"), the team size ("Apply alone or as a team of up to 4") and the question count
  ("3 short questions — about 2 minutes"). Recommendation: backend adds `decide_by` (date) and `team_max` (int) to the
  event, and `questions_count` (the registration questions shown to applicants); the site shows each line only when its
  field is there (as batch 5), and the fixture carries Figma's values. Alternative: drop those lines (mask them).

Answered 10 Dec (coordinator), built 10 Dec (eighth session):
- **Q33a keep "Price includes taxes."** (backend confirming nothing is added at checkout). **Q33b "N left" at 20 or
  fewer.** Both already built.
- **Q34:** `decide_by`, `team_max`, `questions_count` read from the event (backend building them); each line only
  when present; the fixture carries Figma's values. Built.

Open (new, 10 Dec, eighth session):
- **Q35 W10.09 tabs on an online event:** Figma draws a "Venue" tab but no venue section. Built as drawn: the tab
  lands on the organiser card. Recommendation: keep (it matches the frames); or hide the tab for online events
  (frames change).
- **Q36 online platform:** "Google Meet link in your ticket" needs the platform's name without its link. Built from a
  new optional `online_platform` (backend) or the public link's host; else "Join link in your ticket".
  Recommendation: backend adds `online_platform` derived from the meeting link's host at save time.
- **Q37 W10.09 card promises:** "shown here 15 minutes before it starts" and "We’ll remind you 1 hour before" are
  Figma's words. The page does not yet show the join link to ticket holders, and the reminder timing is the
  backend's. Recommendation: keep the copy and have the backend lane confirm a 1-hour reminder for online events;
  the site shows the link on the page for signed-in ticket holders from 15 minutes before (a follow-up), or change
  the line to "The join link is sent in your ticket."
- **Q38 W1.1 "Happening near {city}":** the frame's row holds an event 26 days out (9 Jan) under "Free and paid
  events in the next 7 days". Built: this week's near events, topped up to three from the near list.
  Recommendation: keep the top-up (the row never shows one lonely card) and change the line to "Free and paid events
  coming up near you", or keep the line and show only this week's events.
- **Q39 W1.1 clubs line "— by email or in the app":** Figma's words. Followers get an in-app inbox row and a push for
  a club's new event today, not an email (backend notifications/triggers.py). Built with Figma's words.
  Recommendation: keep the words and have the backend email followers about a new event (a digest is fine).
- **Q40 W1.1 data and badges:** "Online 53" needs `stats.online_upcoming` on the home payload (read as optional;
  the chip shows without a count until then) — backend to add it. The app band draws download glyphs, as the frame
  does, though Figma's own note asks for the official store badges. Recommendation: backend adds the count; swap to
  the official badges in the frames and on the site together.
- **Q41 W11.1 "Sign in to register — No password, we email you a code":** the API has no passwordless sign-in: /auth
  offers Google, Apple and email + password; /auth/email/send-code and /email/verify only verify a signed-in
  account's address. Building the frame as drawn needs a login code (send a code to any address, sign in or create
  the account with it). Recommendation: the backend adds `POST /auth/email/login-code` and `POST /auth/email/login`
  (reusing the verification-code machinery: 6 digits, 10 minutes, once a minute, ten a day); the site then builds
  W11.1 with "Continue as guest" under the card (G16 keeps sign-in optional; that line is masked with its reason).
  Until then W11.1 stays unbuilt and the register page keeps its quiet sign-in line.

Open (new, 11 Dec, tenth session):
- **Q42 WhatsApp opt-in box on the details:** Figma labels the phone "Phone (WhatsApp) — Only for event-day updates"
  and draws no box; the site keeps "Send my ticket and event reminders on WhatsApp" (unticked) under the phone once a
  number is in, because WhatsApp needs an explicit opt-in. Cut from the comparison (W11.2, all widths).
  Recommendation: keep the box (consent), approve the cut; or treat the label as consent and drop it.
- **Q43 W11.2 390 checkbox labels:** Figma's two box labels run past the phone frame and are clipped at 390 ("…Trivandrum
  event"). The site wraps them to a second line (21 rows each, cut and masked). Recommendation: approve as a Figma slip.
- **Q44 "College or company":** drawn without "(optional)", but nothing says it's needed. Built optional and unmarked,
  sent as `organisation`, filled from the profile. Recommendation: keep it optional; the backend stores it on the
  registration and the profile.
- **Q45 W11.3 title "Pay ₹299" over a ₹199 total:** the frame's title is the ticket's price while the button and the
  card say ₹199 after the code. Recommendation: title shows what is paid (₹199) and the card keeps the ₹299 line and
  the code; approve as a difference (masked) — or build the frame's words.
- **Q42–Q46: answered 11 Dec** (approved as recommended) and built in the twelfth session.
- **Q46 No way to take an applied code off:** Figma W11.3 draws the applied code only as a card line, so the code
  field (and its Remove) goes once applied. Recommendation: a small "Remove" beside the card's "Code …" line, masked
  as an approved difference.

Open (new, 11 Dec, twelfth session):
- **Q47 W12.1 QR:** Figma's QR is a placeholder pattern; the page draws the ticket's real code (what the door
  scans). Masked (the 192 / 160 pattern box). Recommendation: approve.
- **Q48 W12.1 PDF download:** the frame's three buttons are Add to calendar, Apple Wallet, Directions; the old page
  also had "Download" (the PDF). Built as the frame for the drawn ticket (the email carries the PDF; Wallet and the
  app cover offline); a club-designed (rendered) ticket keeps its PDF button. Recommendation: keep as built; or add
  "Download PDF" as a fourth button (the row then differs from the frame).
- **Q49 W12.3 lede:** Figma says "Yours stops working straight away"; batch 14 moves the ticket (and kills the old
  code) only when the recipient accepts, and the holder can take a pending offer back. Built "Yours stops working
  once they accept." (masked). Recommendation: approve; the alternative is changing the backend to void the
  ticket on offer, which would strand it if they never accept.
- **Works offline pill (W12.1): answered 11 Dec** (keep the words and make them true). Built in the thirteenth
  session: a service worker scoped to /tickets/ plus a per-ticket copy on the device, cleared on sign-out.
- **Q47–Q49: answered 11 Dec** (approved as recommended).
- **Q50 W12.2 copy (masked):** "5–7 working days" (Razorpay's stated refund time; Figma "3–5") and "Your reason is
  only seen by you and the organisers" (the club's cancel alert carries it; Figma "our support team").
  Recommendation: approve both; the alternative for the second is the backend dropping the reason from the club's
  alert.
- **Q51 Backend asks (built to read them, optional today):** the cancel preview's `ticket_label` and
  `refund.method` (else the lede drops the type and the card says "the account you paid from"); the request
  payload's `answers_url` plus an edit-answers route for pending applications (else "Edit my answers" is hidden).
  Recommendation: add all three in the next backend batch.
- **Q52 W12.4 (poster / share after registering):** not built. The frame promises a referral credit and a hoodie,
  which no backend has, and it replaces the G49 poster maker the owner kept. Recommendation: restyle the G49 poster
  maker into the W12 column and leave out the referral/hoodie line; build referral credit later as its own feature.
- **Q53 W12.5 hold date (masked):** Figma's "Thu 17 Dec, 22:10" contradicts its own "11 h 42 min" on Mon 14 Dec;
  the page writes the real expiry. Recommendation: approve.
- **Q54 Store badges on a phone (W1.1 390):** the official badges are wider than Figma's drawn buttons, so they
  stack in two rows (masked). Recommendation: approve (Apple/Google brand rules forbid shrinking them below 40 tall).
- **Q55 Online reminder email:** W10.09's copy ("we'll email the link an hour before") assumes a 1-hour reminder
  that batch 17 says does not exist. Recommendation: the backend adds it (the join endpoint it links to is ready);
  until then the copy over-promises.
- **Q56 Join link after the event:** the ticket page hides the join card once the endpoint says `ended`.
  Recommendation: keep (a recording link can be a later field).

Answered 12 Dec (coordinator), recorded in the fourteenth session:
- **Q50 approved:** "5–7 working days" and "only by you and the organisers" stay, masked with reasons.
- **Q51:** the backend adds the cancel preview's `ticket_label` + `refund.method`, the application's `answers_url` and
  an edit-answers route; the site keeps reading them as optional.
- **Q52 decided (owner):** build W12.4 as drawn, including the referral credit and the hoodie reward; the backend builds
  referral credit (contract docs/scale/BATCH24_REFERRALS.md, not written yet). Site reads `referral` as optional; the
  poster maker stays reachable. W11.5's "friends who sign up from it get credited to you" shows only with `referral`.
- **Q53, Q54 approved** (real expiry, masked; official badges stack on phones, masked).
- **Q55:** the online reminder email 1 hour before is being built by the backend; the copy stays.
- **Q56:** the join card stays hidden after the event ends.

Open (new, 12 Dec, fourteenth session):
- **Q57 W11.5 "Show the QR at Gate 2":** no field says where tickets are scanned. Built from a new optional event
  `entry_point` ("Gate 2"; else "the entrance"). Recommendation: backend adds `entry_point` (short text the club sets).
- **Q58 W11.4 hold:** "Your ticket is held for 10 minutes." needs the unpaid registration's hold end. Read from
  `hold_expires_at` on the register response; the line is left out without it. Recommendation: backend sends it.
- **Q59 W11.7 / Q22 "usually 20–40 before the day":** read from `waitlist.typical_openings {low, high}`; left out
  without it. Recommendation: backend derives it from the club's past events (or drop the clause).
- **Q60 W11.5 buttons:** Share and the .ics option are gone (Figma draws Calendar / Wallet / Get the app; the poster
  covers sharing); Apple Wallet shows only signed in (a guest can't fetch the pass). Recommendation: keep as built.
- Backend fields asked this session: `entry_point` (event), `hold_expires_at` (register response),
  `waitlist.typical_openings` (ticketing), `referral {url, top_n, reward}` (poster, BATCH24).

Coordinator decisions (12 Dec), recorded in the fifteenth session:
- **Q52 (owner):** W12.4 built as Figma incl. referral credit + hoodie (contract BATCH24_REFERRALS.md): wallet credit
  optional per club (off by default), top N per event, the club provides the prize, links are
  https://myotherapp.in/l/<code>. Built against the contract's field names, read as optional; fixtures carry Figma's
  values (the card's link is Figma's sample `myo.app/e/gemini-hack/meera`). `ref` first-touch cookie (30 days),
  `device_id` on registration, `use_wallet` at checkout: built.
- **Q57 entry_point, Q58 hold_expires_at, Q59 waitlist.typical_openings:** the backend adds all three; read as optional
  (copy left out when missing). **Q60:** kept as built.
- **Q51:** done on the backend (BATCH23); the /requests/{token}/answers page is built.

Open (new, 11 Dec, fifteenth session):
- **Q61 W12.4 way into the maker:** Figma draws no "edit" control; the photo circle on the card (tooltip "Add your
  photo" / "Change your photo") opens the maker, as does `?edit=1`. Recommendation: keep (no pixel change); if it should
  be easier to find, add a small "Add your photo" link under the chips (masked).
- **Q62 W12.4 chips without a share sheet:** desktop browsers can't share a file: WhatsApp status opens WhatsApp with
  the caption and link, Instagram story saves the picture ("Add it to your Instagram story from your photos").
  Recommendation: keep.
- **Q63 Credit at checkout (no frame):** "Use my ₹N credit from {club}" box on the Pay step, ticked by default, and a
  "Your credit −₹N" line. Recommendation: keep; send a frame if it should look different.
- **Q64 W10.07 recap:** the frame needs public data the API doesn't send (recap is the signed-in guest's own, BATCH8 D9).
  Recommendation: backend adds a public `recap` on the event page payload once ended (below); W10.07 waits for it.
- Backend asks this session: poster read `event.venue` (short venue name, as the designs' `venue` slot; the card's
  "Sun 20 Dec · Technopark"); public event `recap {came, demos, rating {avg, count}, winners [{position, team}],
  photos [url], talks_with_material}` and agenda items' `slides_url` / `recording_url`, plus the viewer's
  `certificate_url` on the event payload (W10.07).

Open (new, 11 Dec, sixteenth session):
- **Q65 W10.10 390 tabs:** Figma's W10.10 phone draws the tab row clipped at the frame's edge (About, Agenda, Speakers,
  Venue), while W10.01 390 wraps FAQ and Organiser to a second row. The site wraps (as W10.01); the second row is cut
  from W10.10's comparison. Recommendation: keep wrapping (every tab reachable without a sideways scroll).
- **Q66 W10.11 new event fields (backend ask, read as optional):** `prizes [{label, prize}]` (the prizes by place),
  `tags [string]` (the pills under About; Figma's sample differs from the hero's interests/topics), `contact.role`
  ("Event lead"). Recommendation: add all three to the event payload; without them the page shows the total-in-prizes
  card, no pills, and the contact's name alone.
- **Q67 W10.11 Share / Add to calendar row:** Figma W10.11 draws two buttons under the facts; the owner's Q4 put them in
  the card's "⋯" menu (W10.01 has no row). Recommendation: keep Q4 (pad + mask the row in W10.11).
- **Q68 W10.11 share row "Instagram":** Instagram has no web share link. Recommendation: leave it out (masked), or
  send ticket holders to the poster maker's Instagram story.
- **Q69 W10.11 sample-data slips:** "Read more ↓" under a one-line About (the site folds only long text), the team
  avatars all "G", "Arjun Menon" wrapped in a 79px box, and no co-host organiser card (the site keeps IEEE CET's card).
  Recommendation: approve as Figma slips (masked/padded).


Coordinator decisions (11 Dec), recorded in the sixteenth session:
- **Q61:** keep the photo circle as the way into the poster maker. **Q62:** keep the share fallbacks. **Q63:** keep the
  credit box as built. **Q64:** W10.07 is built against the backend's new optional fields (BATCH25 names above), with
  fixtures carrying Figma's values, rather than skipped.
