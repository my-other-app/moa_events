"use client";

import { Suspense, lazy, useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useNavigate, usePathname } from "@/lib/router";
import { discoverApi } from "@/api/discover";
import { CITIES, CITIES_PATH, cityEventsPath } from "@/seo/cities";
import { HeaderAccount } from "../auth/account";
import { useAuth } from "@/auth/context";
import Icon from "./icons";
import { ThemeButton, ThemeSwitch } from "./theme";
import { useTopicsNav } from "./topicsnav";
import { Suggestions, useSuggestions } from "./searchsuggest";

// "Get the app" opens a dialog: its code comes the first time it is opened.
const AppPrompt = lazy(() => import("./dialog").then((m) => ({ default: m.AppPrompt })));

/** The cities the menus name first (Figma W0.1), in this order; each has a page. */
const MENU_CITIES = ["thiruvananthapuram", "kochi", "bengaluru", "chennai", "hyderabad"]
  .map((slug) => CITIES.find((c) => c.slug === slug))
  .filter(Boolean);
const SHEET_CITIES = MENU_CITIES.slice(0, 4);

/*
 * The events menu's first column. The design lists event types (hackathons,
 * workshops...), which events don't have yet (docs/EVENT_PAGE_PARITY.md,
 * G13); these are the finder's own filters, each a page of its own.
 */
const EVENT_KINDS = [
  { to: "/events?type=in_person", label: "In person" },
  { to: "/events?type=online", label: "Online" },
  { to: "/events?price=free", label: "Free" },
  { to: "/events?when=this_week", label: "This week" },
];

/** Whether the page is scrolled past its top: the bar (sticky on a desk) then casts a soft shadow. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      setScrolled(window.scrollY > 4);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(look);
    };
    look();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  return scrolled;
}

/** The topics for the events menu, read the first time it opens; [] until then, or without topics. */
function useMenuTopics(wanted) {
  const has = useTopicsNav();
  const [topics, setTopics] = useState([]);
  const asked = useRef(false);
  useEffect(() => {
    if (!wanted || !has || asked.current) return;
    asked.current = true;
    discoverApi.topics().then(
      (t) => setTopics(t.slice(0, 4)),
      () => {},
    );
  }, [wanted, has]);
  return { has, topics };
}

/** Closes on Escape and on a click outside `refs`; hands focus back to `back` on Escape. */
function useDismiss(open, close, refs, back) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      close();
      back.current?.focus();
    };
    const onDown = (e) => {
      if (refs.some((r) => r.current?.contains(e.target))) return;
      close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
    // refs and back are refs: stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, close]);
}

/** The Events menu on a desk: by type, by city, by topic (Figma W0.1a). */
function EventsMenu({ id, open, onPick, topics, hasTopics }) {
  return (
    <div id={id} className={`dc-mega${open ? " is-open" : ""}`} hidden={!open}>
      <div className="dc-mega-col">
        <p className="dc-mega-label">By type</p>
        <ul>
          {EVENT_KINDS.map((k) => (
            <li key={k.to}>
              <Link to={k.to} onClick={onPick}>
                {k.label}
              </Link>
            </li>
          ))}
          <li>
            <Link to="/events" className="dc-mega-all" onClick={onPick}>
              All events <Icon name="arrowRight" size={14} />
            </Link>
          </li>
        </ul>
      </div>
      <div className="dc-mega-col">
        <p className="dc-mega-label">By city</p>
        <ul>
          {MENU_CITIES.map((c) => (
            <li key={c.slug}>
              <Link to={cityEventsPath(c)} onClick={onPick}>
                {c.name}
              </Link>
            </li>
          ))}
          <li>
            <Link to={CITIES_PATH} className="dc-mega-all" onClick={onPick}>
              All cities <Icon name="arrowRight" size={14} />
            </Link>
          </li>
        </ul>
      </div>
      {hasTopics ? (
        <div className="dc-mega-col">
          <p className="dc-mega-label">By topic</p>
          <ul>
            {topics.map((t) => (
              <li key={t.slug}>
                <Link to={`/topics/${encodeURIComponent(t.slug)}`} onClick={onPick}>
                  {t.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/topics" className="dc-mega-all" onClick={onPick}>
                All topics <Icon name="arrowRight" size={14} />
              </Link>
            </li>
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** The phone and tablet menu: a sheet from the top with big links, cities, signing in, the app and the theme. */
function MenuSheet({ id, open, onClose, onApp, hasTopics }) {
  const links = [
    { to: "/events", label: "Events" },
    { to: "/clubs", label: "Clubs" },
    ...(hasTopics ? [{ to: "/topics", label: "Topics" }] : []),
    { to: "/threads", label: "Threads" },
    { to: "/for-clubs", label: "For clubs" },
    { to: "/pricing", label: "Pricing" },
    { to: "/help", label: "Help" },
  ];
  if (!open) return null;
  return (
    <div id={id} className="dc-sheet" role="dialog" aria-modal="true" aria-label="Menu">
      <nav aria-label="Menu">
        <ul className="dc-sheet-links">
          {links.map((l) => (
            <li key={l.to}>
              <Link to={l.to} onClick={onClose}>
                {l.label}
                <Icon name="arrowRight" size={20} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="dc-mega-label">Popular cities</p>
      <ul className="dc-sheet-cities">
        {SHEET_CITIES.map((c) => (
          <li key={c.slug}>
            <Link to={cityEventsPath(c)} onClick={onClose}>
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
      <div className="dc-sheet-account">
        <HeaderAccount />
      </div>
      <button type="button" className="dc-sheet-app" onClick={onApp}>
        Get the app
      </button>
      <ThemeSwitch />
    </div>
  );
}

function Lock() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** Registering and paying (Figma W11): the wordmark, "Secure checkout", help and the theme. */
function CheckoutHeader() {
  return (
    <header className="dc-header dc-header--checkout dc-scope">
      <div className="dc-wrap dc-header-row">
        <Link to="/" className="dc-brand" aria-label="MyOtherApp home">
          <span className="dc-word" aria-hidden="true">
            MyOtherApp
          </span>
          <span className="dc-word-dot" aria-hidden="true" />
        </Link>
        <p className="dc-checkout-safe">
          <Lock />
          Secure checkout
        </p>
        <Link to="/help" className="dc-checkout-help">
          Need help?
        </Link>
        <ThemeButton className="dc-header-theme" />
      </div>
    </header>
  );
}

/**
 * The bar on top of every public page (Figma W0.1). On a desk: the wordmark
 * home, Events (a menu of ways in: kind, city, topic), Clubs, Threads, For
 * clubs, a search with suggestions that lands on /search, the theme, signing in and the
 * way to the app. Below 1024px: the wordmark, search and a menu sheet with
 * the same ways in, popular cities, signing in, the app and dark mode.
 * `checkout`: the quiet bar of registering and paying (CheckoutHeader).
 */
export function SiteHeader({ checkout = false }) {
  // Figma W11: the quiet bar on a desk; on a tablet or phone the frames draw the site's own header.
  if (checkout)
    return (
      <>
        <CheckoutHeader />
        <div className="dc-checkout-alt">
          <FullHeader />
        </div>
      </>
    );
  return <FullHeader />;
}

function FullHeader() {
  const navigate = useNavigate();
  // Signed in (Figma W12, W15 headers): My tickets and the avatar in place of "Get the app".
  const auth = useAuth();
  const signedIn = auth.ready && auth.status === "signed-in" && Boolean(auth.user);
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  // The suggestions under the box (W0.2a): shown while it has the focus and words.
  const [suggesting, setSuggesting] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = useSuggestions(q);
  const shown = suggesting ? suggestions : [];
  const suggestId = useId();
  const [mega, setMega] = useState(false);
  const [sheet, setSheet] = useState(false);
  // The app prompt's code comes the first time it is opened; after that it stays, so it can fade away.
  const [app, setApp] = useState({ loaded: false, open: false });
  const scrolled = useScrolled();
  const input = useRef(null);
  const eventsBtn = useRef(null);
  const megaBox = useRef(null);
  const menuBtn = useRef(null);
  const sheetBox = useRef(null);
  const inputId = useId();
  const formId = useId();
  const megaId = useId();
  const sheetId = useId();
  const { has: hasTopics, topics } = useMenuTopics(mega);

  const closeMega = useCallback(() => setMega(false), []);
  const closeSheet = useCallback(() => setSheet(false), []);
  useDismiss(mega, closeMega, [megaBox, eventsBtn], eventsBtn);
  useDismiss(sheet, closeSheet, [sheetBox, menuBtn], menuBtn);

  // A new page closes whatever was open.
  useEffect(() => {
    setMega(false);
    setSheet(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) input.current?.focus();
  }, [searchOpen]);

  const pick = (s) => {
    setSuggesting(false);
    setActive(-1);
    setSearchOpen(false);
    navigate(s.href);
  };
  const onSearchKey = (e) => {
    if (e.key === "Escape") {
      setSuggesting(false);
      setActive(-1);
    } else if (e.key === "ArrowDown" && shown.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % shown.length);
    } else if (e.key === "ArrowUp" && shown.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? shown.length - 1 : a - 1));
    } else if (e.key === "Enter" && active >= 0 && shown[active]) {
      e.preventDefault();
      pick(shown[active]);
    }
  };
  const submit = (e) => {
    e.preventDefault();
    setSuggesting(false);
    setActive(-1);
    const term = q.trim();
    navigate(term ? `/search?q=${encodeURIComponent(term)}` : "/search");
    setSearchOpen(false);
  };
  const openApp = () => {
    setSheet(false);
    setApp({ loaded: true, open: true });
  };
  // Figma W0/W10: Events is the current tab on the finder, the city pages and an event's own page.
  const onEvents = pathname === "/events" || pathname.startsWith("/events/");

  return (
    <header className={`dc-header dc-scope${scrolled ? " is-scrolled" : ""}${mega || sheet ? " is-menu" : ""}`}>
      <div className="dc-wrap dc-header-row">
        <Link to="/" className="dc-brand" aria-label="MyOtherApp home">
          <span className="dc-word" aria-hidden="true">
            MyOtherApp
          </span>
          <span className="dc-word-dot" aria-hidden="true" />
        </Link>
        <nav className="dc-nav" aria-label="Discover">
          <div className="dc-nav-events" ref={megaBox}>
            <button
              ref={eventsBtn}
              type="button"
              className={`dc-nav-btn${onEvents ? " active" : ""}`}
              aria-expanded={mega}
              aria-controls={megaId}
              onClick={() => setMega((o) => !o)}
            >
              Events
            </button>
            <EventsMenu id={megaId} open={mega} onPick={closeMega} topics={topics} hasTopics={hasTopics} />
          </div>
          <NavLink to="/clubs">Clubs</NavLink>
          <NavLink to="/threads">Threads</NavLink>
          {/* The clubs' page and its pricing are one place to a visitor. */}
          <NavLink to="/for-clubs" className={({ isActive }) => (isActive || pathname === "/pricing" ? "active dc-nav-clubs" : "dc-nav-clubs")}>
            For clubs
          </NavLink>
        </nav>
        <form id={formId} className={`dc-header-search${searchOpen ? " is-open" : ""}`} role="search" onSubmit={submit}>
          <div className="dc-searchbox">
            <Icon name="search" size={18} />
            <label className="dc-sr" htmlFor={inputId}>
              Search events, clubs and topics
            </label>
            <input
              ref={input}
              id={inputId}
              type="search"
              placeholder="Search events, clubs, topics"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSuggesting(true);
                setActive(-1);
              }}
              onFocus={() => setSuggesting(true)}
              onBlur={() => setSuggesting(false)}
              onKeyDown={onSearchKey}
              enterKeyHint="search"
              role="combobox"
              autoComplete="off"
              aria-autocomplete="list"
              aria-expanded={shown.length > 0}
              aria-controls={suggestId}
              aria-activedescendant={active >= 0 && shown[active] ? `${suggestId}-${active}` : undefined}
            />
            <button type="submit">Search</button>
          </div>
          <Suggestions id={suggestId} items={shown} active={active} onPick={pick} />
        </form>
        <button
          type="button"
          className="dc-header-searchtoggle"
          aria-label={searchOpen ? "Close search" : "Search"}
          aria-expanded={searchOpen}
          aria-controls={formId}
          onClick={() => setSearchOpen((o) => !o)}
        >
          <Icon name={searchOpen ? "close" : "search"} size={20} />
        </button>
        <ThemeButton className="dc-header-theme" />
        {signedIn && !sheet ? (
          <Link to="/me/tickets" className="dc-header-tickets" aria-label="My tickets">
            <Icon name="ticket" size={20} />
          </Link>
        ) : null}
        <div className="dc-header-account">{sheet ? null : <HeaderAccount />}</div>
        {sheet || signedIn ? null : (
          <button type="button" className="dc-header-app" onClick={openApp}>
            Get the app
          </button>
        )}
        <button
          ref={menuBtn}
          type="button"
          className="dc-header-menu"
          aria-label={sheet ? "Close menu" : "Menu"}
          aria-expanded={sheet}
          aria-controls={sheetId}
          onClick={() => setSheet((o) => !o)}
        >
          <Icon name={sheet ? "close" : "menu"} size={20} />
        </button>
      </div>
      <div ref={sheetBox}>
        <MenuSheet id={sheetId} open={sheet} onClose={closeSheet} onApp={openApp} hasTopics={hasTopics} />
      </div>
      {mega || sheet ? <div className="dc-scrim" aria-hidden="true" /> : null}
      {app.loaded ? (
        <Suspense fallback={null}>
          <AppPrompt open={app.open} onClose={() => setApp({ loaded: true, open: false })} />
        </Suspense>
      ) : null}
    </header>
  );
}
