import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/*
 * Figma W10.10 "You're going": a signed-in reader holding a ticket for an event still to come sees the ticket in
 * place of the register card, and "You're going" over the title; anyone else, the server's card and pills.
 */
vi.mock("@/api/events", () => ({ eventsApi: { fetchEvent: vi.fn() } }));
const get = vi.fn();
vi.mock("@/api/client", () => ({ default: { get, post: vi.fn(), delete: vi.fn(() => Promise.resolve({ data: {} })) } }));

const { eventsApi } = await import("@/api/events");
const { AuthProvider } = await import("@/auth/AuthProvider");
const { GoingCard, GoingChips, goingTicket } = await import("./going.jsx");
const { PROFILE, enableSignIn, resetAuth, signInAs } = await import("@/test/auth");

const EVENT = { id: 501, slug: "gemini-hack", name: "Build with AI", starts_at: "2026-12-20T09:00:00+05:30", ends_at: "2026-12-20T18:00:00+05:30" };
const HOLDER = { id: 501, is_registered: true, is_paid: true, registration_id: 9001, ticket_id: "GH-0412" };

const show = (kind = "open") =>
  render(
    <MemoryRouter>
      <AuthProvider>
      <GoingChips eventId="501" kind={kind} category="Hackathon">
        <p>server pills</p>
      </GoingChips>
      <GoingCard eventId="501" kind={kind} event={EVENT} url="https://myotherapp.in/events/gemini-hack" when="Sun 20 Dec · 09:00" entry="Gate 2">
        <p>server card</p>
      </GoingCard>
      </AuthProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  resetAuth();
  get.mockImplementation(async (url) => (url === "/api/v1/user/profile/me" ? { data: PROFILE } : { data: {} }));
});
afterAll(() => {
  resetAuth();
  vi.unstubAllEnvs();
});

describe("goingTicket", () => {
  it("is the ticket for a paid or free registration to an event still to come", () => {
    expect(goingTicket({ state: "registered", ticketId: "A1" }, "open")).toBe("A1");
    expect(goingTicket({ state: "registered", ticketId: "A1" }, "closed")).toBe("A1");
    expect(goingTicket({ state: "unpaid", ticketId: "A1" }, "open")).toBeNull();
    expect(goingTicket({ state: "registered", ticketId: "A1" }, "live")).toBeNull();
    expect(goingTicket({ state: "registered", ticketId: null }, "open")).toBeNull();
    expect(goingTicket(null, "open")).toBeNull();
  });
});

describe("signed out", () => {
  it("keeps the server's card and pills, and asks nothing", () => {
    enableSignIn();
    show();
    expect(screen.getByText("server card")).toBeInTheDocument();
    expect(screen.getByText("server pills")).toBeInTheDocument();
    expect(eventsApi.fetchEvent).not.toHaveBeenCalled();
  });
});

describe("signed in", () => {
  beforeEach(() => {
    enableSignIn();
    signInAs();
  });

  it("holding a ticket: the ticket, its options and Open ticket, from one read", async () => {
    eventsApi.fetchEvent.mockResolvedValue(HOLDER);
    show();
    expect(await screen.findByText("Ticket #GH-0412")).toBeInTheDocument();
    expect(screen.getByText("Show the QR at Gate 2. It works offline once opened.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open ticket" })).toHaveAttribute("href", "/tickets/GH-0412");
    expect(screen.getByRole("link", { name: "Bring a friend" })).toHaveAttribute("href", "/posters/GH-0412");
    expect(screen.getByRole("link", { name: "Transfer" })).toHaveAttribute("href", "/tickets/GH-0412/transfer");
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/tickets/GH-0412/cancel");
    expect(screen.getByRole("button", { name: /Add to calendar/ })).toBeInTheDocument();
    expect(screen.getByText("Hackathon")).toBeInTheDocument();
    expect(screen.queryByText("server card")).toBeNull();
    expect(screen.queryByText("server pills")).toBeNull();
    expect(eventsApi.fetchEvent).toHaveBeenCalledTimes(1);
  });

  it("not registered, or the event is on now: the server's card", async () => {
    eventsApi.fetchEvent.mockResolvedValue({ id: 501, is_registered: false });
    show();
    await waitFor(() => expect(eventsApi.fetchEvent).toHaveBeenCalled());
    expect(screen.getByText("server card")).toBeInTheDocument();
  });

  it("an event on now is the live card's (not asked here)", () => {
    eventsApi.fetchEvent.mockResolvedValue(HOLDER);
    show("live");
    expect(screen.getByText("server card")).toBeInTheDocument();
    expect(eventsApi.fetchEvent).not.toHaveBeenCalled();
  });

  it("the door from /events/info when the page has none", async () => {
    eventsApi.fetchEvent.mockResolvedValue({ ...HOLDER, entry_point: "Gate 4" });
    render(
      <MemoryRouter>
        <AuthProvider>
          <GoingCard eventId="501" kind="open" event={EVENT} url="https://myotherapp.in/events/gemini-hack">
            <p>server card</p>
          </GoingCard>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText("Show the QR at Gate 4. It works offline once opened.")).toBeInTheDocument();
  });

  it("no entry point: the entrance", async () => {
    eventsApi.fetchEvent.mockResolvedValue(HOLDER);
    render(
      <MemoryRouter>
      <AuthProvider>
        <GoingCard eventId="501" kind="open" event={EVENT} url="https://myotherapp.in/events/gemini-hack">
          <p>server card</p>
        </GoingCard>
        </AuthProvider>
    </MemoryRouter>,
    );
    expect(await screen.findByText("Show the QR at the entrance. It works offline once opened.")).toBeInTheDocument();
  });
});
