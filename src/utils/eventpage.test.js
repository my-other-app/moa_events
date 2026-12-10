import { describe, expect, it } from "vitest";
import { agendaNow, agendaNowLine, eventEnd, eventPath, eventUrl, registerState, scheduleLines, seatsLeft, summary } from "./eventpage";

const event = (over = {}) => ({
  id: 123,
  slug: "hack-night-04",
  starts_at: "2026-10-18T18:00:00+05:30",
  ends_at: null,
  duration_hours: null,
  capacity: null,
  going: 0,
  seats_left: null,
  status: "upcoming",
  registration_open: true,
  reg_opens_at: null,
  reg_closes_at: null,
  ...over,
});
const NOW = new Date("2026-10-16T12:00:00Z").getTime();

describe("the event page's arithmetic", () => {
  it("addresses an event by its slug, or its id while it has none", () => {
    expect(eventPath(event())).toBe("/events/hack-night-04");
    expect(eventPath(event({ slug: null }), "register")).toBe("/events/123/register");
    expect(eventUrl(event())).toBe("https://myotherapp.in/events/hack-night-04");
  });

  it("works out the end from the duration when there is no end", () => {
    expect(eventEnd(event({ duration_hours: 3 })).toISOString()).toBe("2026-10-18T15:30:00.000Z");
    expect(eventEnd(event())).toBeNull();
  });

  it("says when in India time, over one day or several", () => {
    const now = new Date("2026-10-16T12:00:00Z");
    expect(scheduleLines(event({ ends_at: "2026-10-18T21:00:00+05:30" }), now)).toEqual({ day: "Sun 18 Oct 2026", time: "18:00–21:00 IST" });
    expect(scheduleLines(event({ ends_at: "2026-10-19T13:00:00+05:30" }), now)).toEqual({ day: "Sun 18 Oct – Mon 19 Oct 2026", time: "starts 18:00 · ends 13:00 IST" });
    expect(scheduleLines(event({ ends_at: "2026-10-20T18:00:00+05:30" }), now)).toEqual({ day: "Sun 18 Oct – Tue 20 Oct 2026", time: "starts 18:00 IST" });
    expect(scheduleLines(event(), new Date("2025-06-01T00:00:00Z")).day).toBe("Sun 18 Oct 2026");
    expect(scheduleLines(event({ starts_at: null }), now)).toBeNull();
  });

  it("counts seats only when there is a limit", () => {
    expect(seatsLeft(event())).toBeNull();
    expect(seatsLeft(event({ capacity: 60, going: 40 }))).toBe(20);
    expect(seatsLeft(event({ capacity: 60, going: 40, seats_left: 5 }))).toBe(5);
  });

  it("picks the register button's state from the status and whether registration is open", () => {
    const kind = (over) => registerState(event(over), NOW);
    expect(kind({})).toMatchObject({ kind: "open", label: "Register", href: "/events/hack-night-04/register" });
    expect(kind({ status: "closing_soon", reg_closes_at: "2026-10-17T23:59:00+05:30" })).toMatchObject({ kind: "open", tone: "warn", note: "Closing soon · closes Sat 17 Oct · 23:59" });
    expect(kind({ capacity: 60, seats_left: 3 })).toMatchObject({ kind: "open", note: "Only 3 seats left", tone: "warn" });
    expect(kind({ registration_open: false, reg_opens_at: "2026-10-25T10:00:00+05:30" })).toMatchObject({ kind: "soon", label: "Registration opens 25 Oct" });
    expect(kind({ registration_open: false, reg_opens_at: "2026-10-01T10:00:00+05:30" })).toMatchObject({ kind: "closed", label: "Registration closed" });
    expect(kind({ registration_open: false })).toMatchObject({ kind: "closed" });
    expect(kind({ status: "full" })).toMatchObject({ kind: "full", label: "Event full" });
    expect(kind({ capacity: 60, seats_left: 0 })).toMatchObject({ kind: "full" });
    expect(kind({ status: "live" })).toMatchObject({ kind: "live", eyebrow: "Happening now", href: "/events/hack-night-04/live", also: { label: "Register" } });
    expect(kind({ status: "live", registration_open: false }).also).toBeNull();
    expect(kind({ status: "ended" })).toMatchObject({ kind: "ended", label: "This event has ended", note: "Ended 18 Oct 2026" });
  });

  it("says Register on an event whose club reviews every registration, exactly as on any other", () => {
    const kind = (over) => registerState(event({ requires_approval: true, ...over }), NOW);
    expect(kind({})).toMatchObject({ kind: "open", label: "Register", href: "/events/hack-night-04/register" });
    expect(kind({ capacity: 60, seats_left: 3 })).toMatchObject({ kind: "open", label: "Register", note: "Only 3 seats left" });
    expect(kind({ status: "live" }).also).toEqual({ label: "Register", href: "/events/hack-night-04/register" });
    // Not open: the button says what it always said.
    expect(kind({ status: "full" })).toMatchObject({ kind: "full", label: "Event full" });
    expect(kind({ registration_open: false })).toMatchObject({ kind: "closed", label: "Registration closed" });
    // Without the setting (an older server, or the club's off), it is Register.
    expect(registerState(event({ requires_approval: false }), NOW).label).toBe("Register");
  });

  it("shortens text for previews at a word", () => {
    expect(summary("short")).toBe("short");
    expect(summary("one two three four five six", 15)).toBe("one two three…");
    expect(summary("  lines\n\nand   spaces ")).toBe("lines and spaces");
  });
});

describe("what is on now (Figma W10.06)", () => {
  const event = { status: "live", starts_at: "2026-12-14T09:00:00+05:30", ends_at: "2026-12-14T18:00:00+05:30" };
  const items = [
    { id: "a", starts_at: "2026-12-14T09:00:00+05:30", title: "Doors" },
    { id: "e", starts_at: "2026-12-14T13:00:00+05:30", title: "Hacking" },
    { id: "f", starts_at: "2026-12-14T17:00:00+05:30", title: "Demos" },
  ];
  const at = (hm) => Date.parse(`2026-12-14T${hm}:00+05:30`);
  it("names the row on and when it runs until", () => {
    expect(agendaNowLine(agendaNow(items, event, at("15:00")))).toBe("Hacking until 17:00");
    expect(agendaNowLine(agendaNow(items, event, at("17:30")))).toBe("Demos until 18:00");
  });
  it("is nothing before the event or after it", () => {
    expect(agendaNow(items, event, at("08:00"))).toBeNull();
    expect(agendaNow(items, event, at("18:30"))).toBeNull();
  });
  it("says Today for a one-day event that is on", () => {
    expect(scheduleLines(event).day).toBe("Today");
  });
});
