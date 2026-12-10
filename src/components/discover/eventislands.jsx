"use client";

/**
 * The event page's client islands: the small parts that need the browser.
 * Everything else on the page is server-rendered (eventparts.jsx). Each
 * takes only plain data, so the page sends little besides its HTML.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "@/lib/router";
import { liveApi } from "@/api/live";
import { subscribe } from "@/api/liveStream";
import { competitionApi } from "@/api/competition";
import { roomIsActive } from "@/utils/live";
import { calendarLinks } from "@/utils/calendar";
import { agendaNow, agendaNowLine, eventPath } from "@/utils/eventpage";
import { Agenda } from "./agenda";
import { EpIcon, RichText } from "./eventbits";
import { discoverApi } from "@/api/discover";
import { useAuth } from "@/auth/context";
import { useClubFollow } from "./clubislands";

/* ---------- share and calendar ---------- */

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* no clipboard API, or not allowed: try the old way */
  }
  try {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  } catch {
    return false;
  }
}

/** "Copy link" in the share row: the row's own tracking link for it, copied, and said so. */
export function CopyLinkButton({ url }) {
  const [said, setSaid] = useState({ line: "", on: false });
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    const ok = await copyText(url);
    setSaid({ line: ok ? "Link copied" : `Copy this link: ${url}`, on: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid((x) => ({ ...x, on: false })), 2600);
  };
  return (
    <span className="ep-actionwrap">
      <button type="button" className="ep-sharebtn" onClick={copy}>
        <EpIcon name="link" size={17} />
        <span>Copy link</span>
      </button>
      <span className={`ep-toast${said.on ? " is-on" : ""}`} role="status" aria-live="polite">
        {said.line ? (
          <>
            <EpIcon name="check" size={14} />
            {said.line}
          </>
        ) : null}
      </span>
    </span>
  );
}

/** Share through the phone's own sheet; where there is none, copy the link and say so. */
export function ShareButton({ title, text, url }) {
  // The line stays while the toast fades away (styles/motion.css), then goes, so the next one is announced again.
  const [said, setSaid] = useState({ line: "", on: false });
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (line) => {
    setSaid({ line, on: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setSaid((x) => ({ ...x, on: false }));
      timer.current = setTimeout(() => setSaid({ line: "", on: false }), 400);
    }, 2600);
  };
  const share = async () => {
    const data = { title, text, url };
    if (typeof navigator !== "undefined" && typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }
    say((await copyText(url)) ? "Link copied" : `Copy this link: ${url}`);
  };
  return (
    <span className="ep-actionwrap">
      <button type="button" className="ep-action" onClick={share}>
        <EpIcon name="share" size={17} />
        Share
      </button>
      <span className={`ep-toast${said.on ? " is-on" : ""}`} role="status" aria-live="polite">
        {said.line ? (
          <>
            <EpIcon name="check" size={14} />
            {said.line}
          </>
        ) : null}
      </span>
    </span>
  );
}

/** "Add to calendar": Google Calendar, or an .ics file for Apple Calendar, Outlook and the rest. */
export function CalendarButton({ event, url, links = null }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  const menuId = useId();
  const cal = useMemo(() => links || calendarLinks(event, url), [links, event, url]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  if (!cal) return null;
  return (
    <div className="ep-cal" ref={box}>
      <button ref={button} type="button" className="ep-action" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((o) => !o)}>
        <EpIcon name="calendarPlus" size={17} />
        Add to calendar
      </button>
      <div id={menuId} className="ep-cal-menu" hidden={!open}>
        {/* Made when opened: the .ics travels as a long data: link, worth sending only to someone who asks. */}
        {open ? (
          <>
            <a href={cal.google} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
              Google Calendar
            </a>
            <a href={cal.ics} download={cal.filename} onClick={() => setOpen(false)}>
              Apple, Outlook and others (.ics)
            </a>
          </>
        ) : null}
      </div>
    </div>
  );
}

/**
 * The register card's menu (owner, Q4 8 Dec): Share and Add to calendar live
 * behind a "⋯" in the card's corner (a desk or tablet) or beside the button
 * in the phone's bar, so the hero reads as the frame draws it.
 */
export function CardMenu({ title, text, url, event = null }) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState({ line: "", on: false });
  const box = useRef(null);
  const button = useRef(null);
  const timer = useRef(null);
  const menuId = useId();
  const cal = useMemo(() => (event ? calendarLinks(event, url) : null), [event, url]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const say = (line) => {
    setSaid({ line, on: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid((x) => ({ ...x, on: false })), 2600);
  };
  const share = async () => {
    setOpen(false);
    const data = { title, text, url };
    if (typeof navigator !== "undefined" && typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }
    say((await copyText(url)) ? "Link copied" : `Copy this link: ${url}`);
  };
  return (
    <div className="ep-cardmenu" ref={box}>
      <button
        ref={button}
        type="button"
        className="ep-cardmenu-btn"
        aria-label="Share or add to calendar"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        <EpIcon name="more" size={18} />
      </button>
      <div id={menuId} className="ep-cal-menu ep-cardmenu-list" hidden={!open}>
        <button type="button" onClick={share}>
          <EpIcon name="share" size={16} />
          Share
        </button>
        {open && cal ? (
          <>
            <a href={cal.google} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
              <EpIcon name="calendarPlus" size={16} />
              Add to Google Calendar
            </a>
            <a href={cal.ics} download={cal.filename} onClick={() => setOpen(false)}>
              <EpIcon name="calendarPlus" size={16} />
              Add to Apple, Outlook and others (.ics)
            </a>
          </>
        ) : null}
      </div>
      <span className={`ep-toast${said.on ? " is-on" : ""}`} role="status" aria-live="polite">
        {said.line ? (
          <>
            <EpIcon name="check" size={14} />
            {said.line}
          </>
        ) : null}
      </span>
    </div>
  );
}

/* ---------- in-page navigation ---------- */

/** The tab bar under the hero: one link per section that has something in it; the one in view is marked. */
export function SectionNav({ items }) {
  const [active, setActive] = useState(items[0]?.id || null);
  const ids = items.map((i) => i.id).join(",");
  const bar = useRef(null);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const order = ids.split(",");
    let frame = 0;
    // The section being read is the last one whose top has passed under the tab bar.
    const look = () => {
      frame = 0;
      const line = (bar.current?.getBoundingClientRect().bottom || 0) + 24;
      let current = order[0];
      for (const id of order) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      // At the very bottom, the last section is the one being read, however short.
      const root = document.documentElement;
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 4) {
        const last = [...order].reverse().find((id) => document.getElementById(id));
        if (last) current = last;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(look);
    };
    look();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ids]);
  if (items.length < 2) return null;
  return (
    <nav ref={bar} className="ep-tabs" aria-label="On this page">
      <ul>
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} className={active === i.id ? "is-on" : undefined} aria-current={active === i.id ? "location" : undefined}>
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ---------- the room and the competition ---------- */

/**
 * The strips over the page while something is on: the live room and the
 * competition, if any. The room's strip is its small `banner` view (a few
 * hundred bytes, the same for everyone; the feed on an API from before it).
 * While the event is live it is pushed (src/api/liveStream.js; polled every
 * half minute where there is no stream); before, it is polled every half
 * minute, so readers of upcoming events hold no stream; once the event has
 * ended it is read once.
 */
export function LiveStrips({ event, agenda = null, serverNow = null }) {
  const [live, setLive] = useState(null);
  const [competition, setCompetition] = useState(null);
  const id = event.id;
  const ended = event.status === "ended";
  const happening = event.status === "live";

  useEffect(() => {
    let alive = true;
    competitionApi
      .leaderboard(id)
      .then((b) => alive && setCompetition(b))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (happening) return subscribe("banner", { eventId: id, interval: 30000 }, setLive);
    let alive = true;
    const look = () =>
      liveApi
        .fetchBanner(id)
        .then((f) => alive && setLive(f))
        .catch(() => {});
    look();
    const t = ended ? null : setInterval(look, 30000);
    return () => {
      alive = false;
      if (t) clearInterval(t);
    };
  }, [id, ended, happening]);

  const roomOn = roomIsActive(live);
  const now = useNow(serverNow);
  // Figma W10.06: while the event is on, the band says what is on ("Happening now — Hacking until 17:00"), the club's
  // banner under it, and "Open live room", whether or not the room has anything yet.
  const onNow = happening ? agendaNowLine(agendaNow(agenda?.items, event, now)) : null;
  if (!happening && !roomOn && !competition?.enabled) return null;
  return (
    <div className="ep-strips">
      {happening ? (
        <div className="ep-strip ep-strip--live ep-strip--now" role="status">
          <div className="ep-strip-text">
            <span className="ep-strip-tag ep-strip-tag--now">{onNow ? `Happening now — ${onNow}` : "Happening now"}</span>
            {roomLine(live) ? <p>{roomLine(live)}</p> : null}
          </div>
          <Link className="dc-btn dc-btn--ghost dc-btn--sm" to={eventPath(event, "live")}>
            Open live room
          </Link>
        </div>
      ) : roomOn ? (
        <div className="ep-strip ep-strip--live" role="status">
          <div className="ep-strip-text">
            <span className="ep-strip-tag">Live now</span>
            <p>{roomLine(live)}</p>
          </div>
          <Link className="dc-btn dc-btn--accent dc-btn--sm" to={eventPath(event, "live")}>
            Open the live room
          </Link>
        </div>
      ) : null}
      {competition?.enabled ? (
        <div className="ep-strip" role="status">
          <div className="ep-strip-text">
            <span className="ep-strip-tag ep-strip-tag--plain">Competition</span>
            <p>{competition.public && competition.rows?.length ? `${competition.rows[0].name} leads the board` : "Form a team from your ticket, pick a track, and hand in your work here."}</p>
          </div>
          <Link className="dc-btn dc-btn--ghost dc-btn--sm" to={eventPath(event, "compete")}>
            Your team
          </Link>
        </div>
      ) : null}
    </div>
  );
}

/** The room's line under the band: the club's banner, else what the room is doing; null when it has nothing. */
function roomLine(live) {
  if (!live) return null;
  if (live.banner) return live.banner.text;
  if (live.quiz?.live) return "The quiz is on — join with the code on the screen";
  if (live.poll) return live.poll.prompt;
  return roomIsActive(live) ? "Questions are being taken from the floor" : null;
}

/** The time, for what is on now: the server's while the page hydrates (so the HTML matches), then the browser's. */
function useNow(serverNow, every = 30000) {
  const [now, setNow] = useState(serverNow ?? 0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

/** The agenda of an event that is on now, its current row marked "Now" (Figma W10.06). */
export function LiveAgenda({ agenda, event, serverNow = null }) {
  const on = agendaNow(agenda.items, event, useNow(serverNow));
  return <Agenda agenda={agenda} nowId={on ? on.item.id : null} />;
}

/** The phone bar's line under "Live now": "Hacking until 17:00" (Figma W10.06 390). */
export function LiveNowLine({ event, agenda = null, serverNow = null }) {
  const line = agendaNowLine(agendaNow(agenda?.items, event, useNow(serverNow)));
  return line ? <p className="ep-cta-note ep-cta-note--bar">{line}</p> : null;
}

const LONG_ABOUT = 900;

/** The about, folded after a screenful when it runs long. */
export function About({ text }) {
  const long = text.length > LONG_ABOUT;
  const [open, setOpen] = useState(false);
  const id = "ep-about-text";
  return (
    <>
      <div id={id}>
        <RichText text={text} className={`ep-about${long && !open ? " is-clamped" : ""}`} />
      </div>
      {long ? (
        <button type="button" className="ep-more-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? "Show less" : "Read more"}
        </button>
      ) : null}
    </>
  );
}

/* ---------- batch 5: the reader's own lines, the organiser card's buttons (waits on deploy) ---------- */

const viewers = new Map();
/** One viewer read per event per page view, shared by the islands that need it. */
function viewerOnce(ref) {
  if (!viewers.has(ref)) viewers.set(ref, discoverApi.viewer(ref));
  return viewers.get(ref);
}

/**
 * " · 14 from your college" in the facts line: read in the browser after the page draws, signed in only, so the
 * cached page never carries the reader's data. Nothing on an older API (the call fails quietly) or a zero count.
 * `preview` is the dev-preview fixture's Figma sample ({count}), never set on a real page.
 */
export function FromYourCollege({ eventRef, preview = null }) {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const [count, setCount] = useState(preview?.count || 0);
  useEffect(() => {
    if (preview || !signedIn || !eventRef) return undefined;
    let alive = true;
    viewerOnce(eventRef).then((v) => alive && setCount(v.from_your_college?.count || 0));
    return () => {
      alive = false;
    };
  }, [eventRef, signedIn, preview]);
  if (!count) return null;
  return <span className="ep-fact-college">{` · ${count.toLocaleString("en-IN")} from your college`}</span>;
}

/**
 * The organiser card's Follow and "Message the club" (Figma W10). Follow works signed in (the club page's follow
 * state); signed out it opens sign-in and follows once done. "Message the club" mails the club's @myotherapp.in
 * mailbox or contact address (`club.message`, batch 5), and is left out when the API gives none.
 */
export function OrganiserActions({ club }) {
  const auth = useAuth();
  const signedIn = auth.status === "signed-in";
  const follow = useClubFollow(club.id ?? null, signedIn);
  const onFollow = () => {
    if (follow.busy) return;
    if (!signedIn) {
      if (auth.enabled) auth.openSignIn({ reason: "follow", onDone: () => follow.set(true) });
      return;
    }
    follow.set(!follow.on);
  };
  return (
    <span className="ep-org-actions">
      {club.id !== null && club.id !== undefined ? (
        <button type="button" className="dc-btn dc-btn--ghost dc-btn--sm ep-org-btn" aria-pressed={follow.on} aria-busy={follow.busy || undefined} onClick={onFollow}>
          {follow.on ? "Following" : "Follow"}
        </button>
      ) : null}
      {club.message ? (
        <a className="dc-btn dc-btn--ghost dc-btn--sm ep-org-btn" href={`mailto:${club.message.address}`}>
          Message the club
        </a>
      ) : null}
    </span>
  );
}

const IST_ZONES = new Set(["Asia/Kolkata", "Asia/Calcutta"]);

/**
 * Figma W10.09: an online event's time line ends "(your time)" for a reader in India; elsewhere it adds the reader's
 * own clock (" · 13:00–14:30 your time"). Read in the browser (the server can't know the reader's zone): nothing in
 * the HTML.
 */
export function YourTime({ startsAt, endsAt = null }) {
  const [text, setText] = useState(null);
  useEffect(() => {
    let zone = null;
    try {
      zone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    } catch {
      zone = null;
    }
    if (!zone || !startsAt) return;
    if (IST_ZONES.has(zone)) {
      setText(" (your time)");
      return;
    }
    const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone });
    const start = new Date(startsAt);
    const end = endsAt ? new Date(endsAt) : null;
    if (Number.isNaN(start.getTime())) return;
    setText(` · ${f.format(start)}${end && !Number.isNaN(end.getTime()) ? `–${f.format(end)}` : ""} your time`);
  }, [startsAt, endsAt]);
  return text ? <span className="ep-fact-sub ep-yourtime">{text}</span> : null;
}
