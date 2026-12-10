import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { fullEvent } from "@/test/eventFixture";

vi.mock("@/api/client", () => ({ default: { get: vi.fn(() => Promise.reject(new Error("offline"))), post: vi.fn() } }));
vi.mock("@/api/live", () => ({ liveApi: { fetchFeed: vi.fn(() => Promise.reject(new Error("no room"))), fetchBanner: vi.fn(() => Promise.reject(new Error("no room"))) } }));
vi.mock("@/api/competition", () => ({ competitionApi: { leaderboard: vi.fn(() => Promise.reject(new Error("none"))) } }));

const { parseEventPage } = await import("@/api/discover");
const { EventView } = await import("./eventpage.jsx");

/*
 * An event whose club reviews every application (Figma W10.04 "Needs approval"): while applications are open the
 * card says how the club picks — "Applications open / Apply to join", who it picks and when applicants hear, the
 * form's questions and the team size (Q34: `decide_by`, `questions_count`, `team_max`, each only when sent), "Apply",
 * and when applications close. The facts say "applications reviewed by the club", with no seats left.
 */
const show = (event = {}, club = undefined) => {
  const base = fullEvent();
  const page = parseEventPage({ ...base, event: { ...base.event, ...event }, ...(club !== undefined ? { club } : {}) });
  return render(
    <MemoryRouter initialEntries={[`/events/${page.event.slug}`]}>
      <EventView page={page} />
    </MemoryRouter>,
  );
};
const card = () => screen.getByRole("region", { name: "Registration" });
const facts = () => document.querySelector(".ep-facts");
const OPEN = { requires_approval: true, status: "upcoming", registration_open: true, reg_closes_at: "2099-01-22T23:59:00+05:30" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("an event whose club reviews every application", () => {
  it("says Apply to join, the club's numbers and the questions, and Apply goes to the form", () => {
    show({ ...OPEN, capacity: 120, going: 0, seats_left: 120, decide_by: "2099-01-25T18:00:00+05:30", team_max: 4, questions_count: 3 });
    const c = card();
    expect(within(c).getByText("Applications open")).toBeInTheDocument();
    expect(c).toHaveTextContent("Apply to join");
    expect(c).toHaveTextContent(/The club picks 120 people from applications\. You’ll hear by \w{3} 25 Jan\./);
    expect(c).toHaveTextContent("• 3 short questions — about 2 minutes");
    expect(c).toHaveTextContent("• Apply alone or as a team of up to 4");
    expect(within(c).getByRole("link", { name: /^Apply$/ })).toHaveAttribute("href", "/events/hack-night-04/register");
    expect(c).toHaveTextContent(/Applications close \w{3} 22 Jan, 23:59\./);
    expect(c).not.toHaveTextContent(/takes 30 seconds|QR ticket/);
  });

  it("leaves out each line whose field the API doesn't send", () => {
    show(OPEN);
    const c = card();
    expect(c).toHaveTextContent("Apply to join");
    expect(c).not.toHaveTextContent(/hear by|short question|team of up to/);
  });

  it("says applications are reviewed in the facts, with no seats left", () => {
    show({ ...OPEN, going: 0, capacity: 120, seats_left: 120 });
    expect(facts()).toHaveTextContent("applications reviewed by the club");
    expect(facts()).not.toHaveTextContent(/seats left/);
  });

  it("keeps its own card once it is full", () => {
    show({ requires_approval: true, status: "full" });
    expect(screen.queryByText("Apply to join")).toBeNull();
  });
});

describe("an event without the setting", () => {
  it("registers, as it always did", () => {
    show({ status: "upcoming", registration_open: true });
    expect(within(card()).getByRole("link", { name: /^Register(—? ?takes 30 seconds| — takes 30 seconds)?$/ })).toHaveAttribute("href", "/events/hack-night-04/register");
    expect(screen.queryByText("Apply to join")).toBeNull();
  });

  it("still says Be the first to register", () => {
    show({ status: "upcoming", registration_open: true, going: 0, capacity: 120, seats_left: 120 });
    expect(document.querySelector(".ep-meter-text")).toHaveTextContent("Be the first to register · 120 seats left");
  });
});

describe("the High demand chip", () => {
  const chips = () => document.querySelector(".ep-chips");

  it("shows when the club has its label on, with no number", () => {
    show({ high_demand: true, requires_approval: true, status: "upcoming", registration_open: true });
    const chip = within(chips()).getByText("High demand");
    expect(chip).toHaveClass("ep-chip", "ep-chip--demand");
    expect(chip.textContent).toBe("High demand");
  });

  it("isn't there without the label", () => {
    show({ high_demand: false, status: "upcoming", registration_open: true });
    expect(screen.queryByText("High demand")).toBeNull();
  });

  it("isn't there once the event has ended", () => {
    show({ high_demand: true, status: "ended", registration_open: false });
    expect(screen.queryByText("High demand")).toBeNull();
  });
});
