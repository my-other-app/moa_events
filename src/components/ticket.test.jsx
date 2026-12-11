import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/*
 * The ticket page (/tickets/{id}), once the ticket has come: what it says,
 * the QR the door scans, the way to the event's guidelines and, when the
 * event runs a competition, to the team's page. The API is mocked; the QR is
 * the real component, watched for what it encodes.
 */
vi.mock("@/api/events", () => {
  const fetchTicketDetails = vi.fn();
  // The page asks fetchTicket, which also says why nothing came. Most tests
  // give the details; a null from them reads as no answer at all.
  const fetchTicket = vi.fn(async (id) => {
    const data = await fetchTicketDetails(id);
    return data ? { ticket: data, problem: null } : { ticket: null, problem: "unreachable" };
  });
  return { eventsApi: { fetchTicketDetails, fetchTicket, fetchTicketImage: vi.fn(), fetchJoin: vi.fn(async () => null) } };
});
vi.mock("@/api/competition", () => ({ competitionApi: { leaderboard: vi.fn() } }));
// Whether the ticket has an "I'm attending" poster to make: none unless a test says so.
vi.mock("@/api/posters", () => ({ postersApi: { availability: vi.fn() } }));
// The event's quest for the holder: none unless a test says so.
vi.mock("@/api/quests", () => ({ questsApi: { card: vi.fn(), code: vi.fn(), size: vi.fn(), leaderboard: vi.fn() } }));
// The event's public page, which says whether it was cancelled: not found unless a test says otherwise.
vi.mock("@/api/discover", () => ({ discoverApi: { event: vi.fn(() => Promise.reject(Object.assign(new Error("No such event"), { notFound: true }))) } }));
vi.mock("qrcode.react", async (importOriginal) => {
  const real = await importOriginal();
  const { createElement } = await import("react");
  return { ...real, QRCodeCanvas: vi.fn((props) => createElement(real.QRCodeCanvas, props)) };
});

const { eventsApi } = await import("@/api/events");
const { competitionApi } = await import("@/api/competition");
const { postersApi } = await import("@/api/posters");
const { parsePoster } = await import("@/utils/poster");
const { questsApi } = await import("@/api/quests");
const { parseQuestCard } = await import("@/utils/quests");
const { questCard } = await import("@/test/questFixture");
const { QRCodeCanvas } = await import("qrcode.react");
const { default: Ticket, SHOW_AT_VENUE, TICKET_PROBLEMS, ticketKind } = await import("./ticket.jsx");
const { AuthContext } = await import("@/auth/context");

/** GET /events/tickets/{id} (TicketDetailsResponse): the time as the API writes it, in UTC. */
const ticket = (over = {}, event = {}) => ({
  ticket_id: "MOA77",
  event: {
    id: 68,
    name: "Hack Night 04",
    slug: "hack-night-04",
    poster: { original: "https://cdn.example/p.jpg" },
    event_datetime: "2026-10-18T12:30:00+00:00",
    duration: 3,
    location_name: "Lab 3B, COEP",
    has_fee: false,
    is_online: false,
    ...event,
  },
  is_paid: true,
  actual_amount: null,
  paid_amount: null,
  payment_receipt: null,
  is_attended: false,
  attended_on: null,
  user: { id: 7, full_name: "Asha Rao" },
  created_at: "2026-10-10T10:00:00+00:00",
  ...over,
});

const open = (id = "MOA77", auth = null) => {
  const page = (
    <MemoryRouter initialEntries={[`/tickets/${id}`]}>
      <Ticket ticketid={id} />
    </MemoryRouter>
  );
  return render(auth ? <AuthContext.Provider value={auth}>{page}</AuthContext.Provider> : page);
};

/** The value under a label on the ticket. */
const field = (label) => screen.getByText(label).closest(".ticket-info").querySelector(".ticket-info-value").textContent;

// The visitor's clock is far from India's: what the ticket says must not follow it.
const TZ = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "America/New_York";
});
afterAll(() => {
  process.env.TZ = TZ;
});

/*
 * jsdom has no object URLs. The page shows the club's rendered design from
 * one, so the tests that expect it stand these in; the rest leave them
 * alone, which is itself a case worth covering -- a browser that can't make
 * one falls back to the ticket the page draws.
 */
const madeUrls = [];
const withObjectUrls = () => {
  URL.createObjectURL = vi.fn((blob) => {
    const url = `blob:ticket-${madeUrls.length}`;
    madeUrls.push({ url, blob });
    return url;
  });
  URL.revokeObjectURL = vi.fn((url) => madeUrls.push({ url, revoked: true }));
};

beforeEach(() => {
  vi.clearAllMocks();
  madeUrls.length = 0;
  delete URL.createObjectURL;
  delete URL.revokeObjectURL;
  // jsdom draws no canvases; the QR's drawing is skipped, its element stays.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  competitionApi.leaderboard.mockResolvedValue({ event_id: 68, enabled: false, public: false, rows: [] });
  /*
   * No rendered design unless a test gives one: every test below that reads
   * the drawn ticket is reading the fallback, which is what a browser gets
   * from an older server, a failed render, or a ticket it may not read.
   */
  eventsApi.fetchTicketImage.mockResolvedValue(null);
  postersApi.availability.mockResolvedValue(null);
  questsApi.card.mockResolvedValue(null);
});

describe("the ticket page", () => {
  it("shows the event, its date and time in India time, the venue, the holder and the ticket id", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    expect(await screen.findByRole("heading", { level: 1, name: "Hack Night 04" })).toBeInTheDocument();
    expect(eventsApi.fetchTicketDetails).toHaveBeenCalledWith("MOA77");
    expect(field("Date")).toBe("18 Oct 2026");
    // 12:30 UTC is 6 PM in India (and 08:30 on the visitor's clock): never the "12:30" cut from the text.
    expect(field("Time")).toBe("18:00 IST");
    expect(field("Location")).toBe("Lab 3B, COEP");
    expect(field("Ticket ID")).toBe("MOA77");
    expect(field("Ticket Holder Name")).toBe("Asha Rao");
  });

  it("reads a time already in India's offset as it is", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({}, { event_datetime: "2026-10-18T18:00:00+05:30" }));
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(field("Date")).toBe("18 Oct 2026");
    expect(field("Time")).toBe("18:00 IST");
  });

  it("puts a late-night start on India's date, not UTC's", async () => {
    // 19:00 UTC on the 18th is half past midnight on the 19th in India.
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({}, { event_datetime: "2026-10-18T19:00:00Z" }));
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(field("Date")).toBe("19 Oct 2026");
    expect(field("Time")).toBe("00:30 IST");
  });

  it("leaves out a time and a name it doesn't have, and says Online for an online event", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ user: { id: 7, full_name: "" } }, { event_datetime: null, is_online: true, location_name: null }));
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(screen.queryByText("Date")).toBeNull();
    expect(screen.queryByText("Time")).toBeNull();
    expect(field("Location")).toBe("Online");
    expect(screen.queryByText("Ticket Holder Name")).toBeNull();
    expect(field("Ticket ID")).toBe("MOA77");
    expect(screen.queryByText("N/A")).toBeNull();
  });

  it("an online event's join link (Q37): from the ticket's online_join while it is open, opened in a new tab", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(
      ticket(
        {
          online_join: {
            online: true,
            platform: "Google Meet",
            opens_at: "2026-12-20T08:45:00+05:30",
            ends_at: "2026-12-20T18:00:00+05:30",
            status: "open",
            join_url: "https://meet.google.com/abc-defg-hij",
          },
        },
        { is_online: true, location_name: null },
      ),
    );
    open();
    const go = await screen.findByRole("link", { name: "Join on Google Meet" });
    expect(go).toHaveAttribute("href", "https://meet.google.com/abc-defg-hij");
    expect(go).toHaveAttribute("target", "_blank");
    expect(eventsApi.fetchJoin).not.toHaveBeenCalled();
  });

  it("offline: the copy kept on this device the last time it opened, with its QR", async () => {
    // An event still to come (a copy is dropped two days after its event).
    eventsApi.fetchTicketDetails.mockResolvedValueOnce(ticket({}, { event_datetime: "2099-01-01T12:30:00+00:00" }));
    const first = open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    first.unmount();
    eventsApi.fetchTicket.mockResolvedValueOnce({ ticket: null, problem: "unreachable" });
    open();
    expect(await screen.findByText(/You’re offline\. This is the copy saved on this device/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Hack Night 04" })).toBeInTheDocument();
    localStorage.clear();
  });

  it("the online reminder's link (?s=): a visitor who can't read the ticket still gets the join link", async () => {
    window.history.pushState({}, "", "/tickets/MOA77?s=sig_abcdef123456");
    eventsApi.fetchTicket.mockResolvedValueOnce({ ticket: null, problem: "not_yours" });
    eventsApi.fetchJoin.mockResolvedValueOnce({ platform: "Google Meet", opensAt: null, endsAt: null, status: "open", joinUrl: "https://meet.google.com/x" });
    open();
    expect(await screen.findByRole("link", { name: "Join on Google Meet" })).toHaveAttribute("href", "https://meet.google.com/x");
    expect(eventsApi.fetchJoin).toHaveBeenCalledWith("MOA77", "sig_abcdef123456");
    window.history.pushState({}, "", "/");
  });

  it("an online event not open yet says when; a link that isn't a web address is never drawn", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ online_join: null }, { is_online: true, location_name: null }));
    eventsApi.fetchJoin.mockResolvedValueOnce({ platform: "Zoom", opensAt: "2026-12-20T08:45:00+05:30", endsAt: null, status: "not_yet", joinUrl: null });
    open();
    expect(await screen.findByText(/The join link shows here from Sun 20 Dec, 08:45/)).toBeInTheDocument();
    expect(eventsApi.fetchJoin).toHaveBeenCalledWith("MOA77", null);
    const { parseOnlineJoin } = await import("@/utils/onlinejoin");
    expect(parseOnlineJoin({ online: true, status: "open", join_url: "javascript:alert(1)" })).toMatchObject({ status: "no_link", joinUrl: null });
    expect(parseOnlineJoin({ online: false })).toBeNull();
  });

  it.each([
    ["a free event's", ticket(), null],
    ["a paid one's", ticket({ is_paid: true, actual_amount: 250, paid_amount: 250 }, { has_fee: true }), "Paid · ₹250"],
    ["one still waiting for its payment", ticket({ is_paid: false, actual_amount: 250, paid_amount: null }, { has_fee: true }), "Payment pending"],
  ])("says what kind of ticket it is: %s", async (_, data, kind) => {
    eventsApi.fetchTicketDetails.mockResolvedValue(data);
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    // Figma W12.1: a plain free ticket says only who holds it; anything else is said under that.
    if (kind === null) expect(screen.queryByText("Ticket Type")).toBeNull();
    else expect(field("Ticket Type")).toBe(kind);
    expect(screen.queryByText("BASIC")).toBeNull();
  });

  it("links the title to the event's own page, never to #", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    const title = await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(within(title).getByRole("link")).toHaveAttribute("href", "/events/hack-night-04");
  });

  it("links the title by the event's id when the ticket has no slug", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({}, { slug: null }));
    open();
    const title = await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(within(title).getByRole("link")).toHaveAttribute("href", "/68");
  });

  it("offers transfer and cancel from the API's flags, and says when the organiser must cancel (W12.1, batch 14)", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ can_cancel: true, transfer: { can_transfer: true, refusal: null, pending: null } }));
    open();
    expect(await screen.findByRole("link", { name: /Transfer to someone/ })).toHaveAttribute("href", "/tickets/MOA77/transfer");
    expect(screen.getByRole("link", { name: /Cancel my ticket/ })).toHaveAttribute("href", "/tickets/MOA77/cancel");
    expect(screen.getByRole("button", { name: "Apple Wallet" })).toBeInTheDocument();
  });

  it("a transferred paid ticket: no cancel link, the organiser's to do", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ can_cancel: false, cancel_refusal: "transferred_paid", transfer: { can_transfer: false, refusal: "already_transferred", pending: null } }));
    open();
    expect(await screen.findByText("This paid ticket was transferred, so only the organiser can cancel it.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Cancel my ticket/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Transfer to someone/ })).toBeNull();
  });

  it("a pending transfer is said, with the way back to it", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ transfer: { can_transfer: false, refusal: "transfer_pending", pending: { id: 4, to_email_masked: "a***@example.com" } } }));
    open();
    expect(await screen.findByRole("link", { name: /Transfer sent/ })).toHaveTextContent("Waiting for a***@example.com to accept");
  });

  it("draws the QR the door scans: the ticket's id", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    expect(await screen.findByRole("img", { name: "QR code for ticket MOA77" })).toBeInTheDocument();
    expect(QRCodeCanvas.mock.lastCall[0]).toMatchObject({ value: "MOA77", level: "H" });
  });

  it("asks again when the ticket didn't load, and shows it once it does", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValueOnce(null).mockResolvedValueOnce(ticket());
    open();
    expect(await screen.findByText(/Failed to load ticket details/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Hack Night 04" })).toBeInTheDocument();
    expect(eventsApi.fetchTicketDetails).toHaveBeenCalledTimes(2);
  });
});

/*
 * Why the ticket didn't come (eventsApi.fetchTicket): someone else's ticket
 * is not a connection problem, and is told how to open their own. None of
 * them shows a QR, nor asks for the club's render a second time.
 */
describe("a ticket that didn't come", () => {
  const SIGNED_OUT = { enabled: true, ready: true, status: "signed-out", user: null, openSignIn: vi.fn() };
  const SIGNED_IN = { ...SIGNED_OUT, status: "signed-in", user: { email: "ravi@example.org" } };
  const answer = (problem) => eventsApi.fetchTicket.mockResolvedValueOnce({ ticket: null, problem });
  const noQr = () => {
    expect(screen.queryByRole("img", { name: /QR code/ })).toBeNull();
    expect(QRCodeCanvas).not.toHaveBeenCalled();
  };

  it("someone else's (401 / 403): another account's, with the way to their own, and no talk of the connection", async () => {
    answer("not_yours");
    open();
    const note = await screen.findByRole("alert");
    expect(note).toHaveTextContent(TICKET_PROBLEMS.not_yours.title);
    expect(note).toHaveTextContent("This ticket belongs to another account");
    expect(note).toHaveTextContent(/Sign in with the account you registered with, or use the ticket in your registration email/);
    expect(note).not.toHaveTextContent(/connection/);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(screen.getByRole("link", { name: "My tickets" })).toHaveAttribute("href", "/me/tickets");
    noQr();
  });

  it("someone else's, signed out: signing in is on My tickets", async () => {
    answer("not_yours");
    open("MOA77", SIGNED_OUT);
    expect(await screen.findByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/me/tickets");
    expect(SIGNED_OUT.openSignIn).not.toHaveBeenCalled();
  });

  it("someone else's, signed in: says which account this is", async () => {
    answer("not_yours");
    open("MOA77", SIGNED_IN);
    expect(await screen.findByRole("alert")).toHaveTextContent("You’re signed in as ravi@example.org.");
    expect(screen.getByRole("link", { name: "My tickets" })).toHaveAttribute("href", "/me/tickets");
  });

  it("no such ticket (404): says so, with no Retry", async () => {
    answer("missing");
    open();
    const note = await screen.findByRole("alert");
    expect(note).toHaveTextContent("No such ticket");
    expect(note).not.toHaveTextContent(/connection/);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(screen.getByRole("link", { name: "My tickets" })).toHaveAttribute("href", "/me/tickets");
    noQr();
  });

  it("no answer, or the server's error: the connection, and Retry", async () => {
    answer("unreachable");
    open();
    const note = await screen.findByRole("alert");
    expect(note).toHaveTextContent("Failed to load ticket details");
    expect(note).toHaveTextContent("Please check your connection and try again.");
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "My tickets" })).toBeNull();
    noQr();
  });
});

describe("the way to the competition from the ticket", () => {
  it("is there when the event runs one", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    competitionApi.leaderboard.mockResolvedValue({ event_id: 68, enabled: true, public: false, rows: [] });
    open();
    expect(await screen.findByRole("link", { name: /^Your team and submission/ })).toHaveAttribute("href", "/68/compete");
    expect(competitionApi.leaderboard).toHaveBeenCalledWith(68);
  });

  it("isn't there when the event runs none, or the API can't say", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    await waitFor(() => expect(competitionApi.leaderboard).toHaveBeenCalled());
    expect(screen.queryByRole("link", { name: /^Your team and submission/ })).toBeNull();

    competitionApi.leaderboard.mockRejectedValue(new Error("offline"));
    open("MOA78");
    await waitFor(() => expect(competitionApi.leaderboard).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("link", { name: /^Your team and submission/ })).toBeNull();
  });
});

describe("what kind of ticket", () => {
  it("is free, paid for what was paid, or waiting for its payment", () => {
    expect(ticketKind(ticket())).toBe("Free");
    // A fee on the registration makes it a paid ticket even when the event's flag says nothing.
    expect(ticketKind(ticket({ actual_amount: 99, paid_amount: 99 }))).toBe("Paid · ₹99");
    expect(ticketKind(ticket({ paid_amount: 1499.5 }, { has_fee: true }))).toBe("Paid · ₹1,499.5");
    expect(ticketKind(ticket({ paid_amount: null }, { has_fee: true }))).toBe("Paid");
    expect(ticketKind(ticket({ is_paid: false, actual_amount: 250 }, { has_fee: true }))).toBe("Payment pending");
    expect(ticketKind(null)).toBe("Free");
  });
});

const { discoverApi } = await import("@/api/discover");

describe("ticket types and a cancelled event", () => {
  const CANCELLED = { event: { id: 68, slug: "hack-night-04", status: "cancelled", cancellation: { reason: "The venue flooded.", cancelled_at: "2026-10-12T10:00:00+05:30" } } };

  beforeEach(() => {
    sessionStorage.clear();
  });

  it("names the ticket's type when the ticket says it", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ is_paid: true, actual_amount: 499, paid_amount: 499, ticket_label: "VIP" }, { has_fee: true }));
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(field("Ticket Type")).toBe("VIP · Paid · ₹499");
  });

  it("names it from the registration just made when the ticket doesn't (yet) say it", async () => {
    sessionStorage.setItem("moa.register.done.68", JSON.stringify({ eventId: "68", ticket_id: "MOA77", name: "Asha Rao", ticket_type: "Early bird" }));
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(field("Ticket Type")).toBe("Early bird · Free");
  });

  it("asks the event's own page whether it is still on, and says nothing new when it is", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    await waitFor(() => expect(discoverApi.event).toHaveBeenCalledWith("hack-night-04"));
    expect(screen.queryByText("This event was cancelled")).toBeNull();
    expect(QRCodeCanvas).toHaveBeenCalled();
  });

  it("a cancelled event's paid ticket: the reason, the refund, and no QR to scan", async () => {
    discoverApi.event.mockResolvedValueOnce(CANCELLED);
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ is_paid: true, actual_amount: 250, paid_amount: 250 }, { has_fee: true }));
    open();
    expect(await screen.findByText("This event was cancelled")).toBeInTheDocument();
    expect(screen.getByText("The venue flooded.", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Your payment is being refunded.")).toBeInTheDocument();
    expect(screen.getByText(/Cancelled on 12 Oct 2026. This ticket is no longer valid./)).toBeInTheDocument();
    expect(field("Ticket Type")).toBe("Cancelled");
    expect(screen.queryByLabelText("QR code for ticket MOA77")).toBeNull();
  });

  it("a cancelled event's free ticket says nothing of refunds", async () => {
    discoverApi.event.mockResolvedValueOnce(CANCELLED);
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    expect(await screen.findByText("This event was cancelled")).toBeInTheDocument();
    expect(screen.queryByText("Your payment is being refunded.")).toBeNull();
  });
});

/*
 * The ticket page shows the ticket the club actually designed: the server's
 * render of the same template, payload and engine as the emailed PDF (GET
 * /events/tickets/{id}/image), as the app has shown for a while. The ticket
 * this page draws from the raw fields is the fallback, so the page never
 * shows nothing.
 */
describe("the club's own design", () => {
  const png = () => new Blob(["not really a png"], { type: "image/png" });

  beforeEach(() => {
    withObjectUrls();
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ ticket_label: "VIP" }));
  });

  it("shows it in place of the ticket the page draws", async () => {
    eventsApi.fetchTicketImage.mockResolvedValue(png());
    const { container } = open();
    const img = await screen.findByRole("img", { name: /as the club designed it/i });
    expect(eventsApi.fetchTicketImage).toHaveBeenCalledWith("MOA77");
    expect(img).toHaveAttribute("src", "blob:ticket-0");
    // The page's own ticket, and its QR, are not drawn beside it.
    expect(container.querySelector(".tk-card")).toBeNull();
    expect(screen.queryByLabelText("QR code for ticket MOA77")).toBeNull();
  });

  it("keeps the ticket's id, its type and the guidelines beside it, which a design needn't print", async () => {
    eventsApi.fetchTicketImage.mockResolvedValue(png());
    open();
    await screen.findByRole("img", { name: /as the club designed it/i });
    expect(screen.getByText("MOA77")).toBeInTheDocument();
    expect(screen.getByText("VIP · Free")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Check Out Guidelines/ })).toHaveAttribute("href", "/events/hack-night-04#guidelines");
  });

  it("still offers the download", async () => {
    eventsApi.fetchTicketImage.mockResolvedValue(png());
    open();
    await screen.findByRole("img", { name: /as the club designed it/i });
    expect(screen.getByRole("button", { name: "Download" })).toBeInTheDocument();
  });

  it("lets the picture go when the page is left", async () => {
    eventsApi.fetchTicketImage.mockResolvedValue(png());
    const { unmount } = open();
    await screen.findByRole("img", { name: /as the club designed it/i });
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:ticket-0");
  });

  it("waits with a ticket-shaped space rather than flashing the fallback", async () => {
    let hand;
    eventsApi.fetchTicketImage.mockReturnValue(new Promise((resolve) => (hand = resolve)));
    const { container } = open();
    expect(await screen.findByLabelText("Loading your ticket")).toBeInTheDocument();
    expect(container.querySelector("#ticket")).toBeNull();
    hand(png());
    await screen.findByRole("img", { name: /as the club designed it/i });
  });
});

describe("when the rendered design can't be had", () => {
  beforeEach(() => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
  });

  it("falls back to the ticket the page draws, with its QR: an older server, or a render that failed", async () => {
    withObjectUrls();
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(screen.getByLabelText("QR code for ticket MOA77")).toBeInTheDocument();
    expect(field("Ticket ID")).toBe("MOA77");
    expect(screen.queryByRole("img", { name: /as the club designed it/i })).toBeNull();
  });

  it("falls back when the request itself fails -- refused, or no connection", async () => {
    withObjectUrls();
    eventsApi.fetchTicketImage.mockRejectedValue(Object.assign(new Error("Forbidden"), { response: { status: 403 } }));
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(screen.getByLabelText("QR code for ticket MOA77")).toBeInTheDocument();
  });

  it("falls back where the browser can make no object URL at all", async () => {
    eventsApi.fetchTicketImage.mockResolvedValue(new Blob(["png"], { type: "image/png" }));
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(screen.getByLabelText("QR code for ticket MOA77")).toBeInTheDocument();
  });

  it("tells the holder to show the ticket at the venue, not to generate it", async () => {
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    // Figma W12.1's pill; the old line is its title.
    expect(screen.getByText("Works offline")).toHaveAttribute("title", SHOW_AT_VENUE);
    expect(screen.queryByText(/Generate this ticket at the venue/)).toBeNull();
  });
});

describe("a called-off event", () => {
  it("drops the rendered design once it knows: no QR of any kind, whichever way it would have come", async () => {
    withObjectUrls();
    discoverApi.event.mockResolvedValueOnce({
      event: { id: 68, slug: "hack-night-04", status: "cancelled", cancellation: { reason: "The venue flooded.", cancelled_at: "2026-10-12T10:00:00+05:30" } },
    });
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    // The server would gladly draw one -- it carries a QR, and a cancelled
    // ticket must show none.
    eventsApi.fetchTicketImage.mockResolvedValue(new Blob(["png"], { type: "image/png" }));
    open();
    expect(await screen.findByText("This event was cancelled")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("img", { name: /as the club designed it/i })).toBeNull());
    expect(screen.queryByLabelText("Loading your ticket")).toBeNull();
    expect(screen.queryByLabelText("QR code for ticket MOA77")).toBeNull();
    expect(document.querySelector(".qr-section--void")).toBeInTheDocument();
  });
});

/*
 * A ticket the organiser revoked (GET /events/tickets/{id}:
 * `ticket_revoked`). The door refuses it, so the page must show no QR by
 * either route -- not the club's rendered design, not the one it draws
 * itself -- and must not offer the PDF, which is drawn from whichever of
 * those is on screen.
 */
describe("a revoked ticket", () => {
  const revoked = (over = {}, event = {}) => ticket({ ticket_revoked: true, ...over }, event);

  it("says what happened, where to go about it, and draws no QR", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(revoked());
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    expect(await screen.findByText("This ticket was revoked by the organiser")).toBeInTheDocument();
    expect(screen.getByText("Hack Night 04 · MOA77")).toBeInTheDocument();
    expect(screen.getByText("If you think this is a mistake, contact the organiser of the event.")).toBeInTheDocument();
    expect(screen.queryByLabelText("QR code for ticket MOA77")).toBeNull();
    expect(QRCodeCanvas).not.toHaveBeenCalled();
    expect(document.querySelector(".qr-section--void")).toBeInTheDocument();
    expect(screen.getByText("Revoked", { selector: ".ticket-void" })).toBeInTheDocument();
    expect(field("Ticket Type")).toBe("Revoked");
  });

  it("drops the club's design once it knows, design or no design: it carries a QR", async () => {
    withObjectUrls();
    eventsApi.fetchTicketDetails.mockResolvedValue(revoked());
    eventsApi.fetchTicketImage.mockResolvedValue(new Blob(["png"], { type: "image/png" }));
    open();
    await screen.findByText("This ticket was revoked by the organiser");
    await waitFor(() => expect(screen.queryByRole("img", { name: /as the club designed it/i })).toBeNull());
    expect(screen.queryByLabelText("Loading your ticket")).toBeNull();
    expect(screen.queryByLabelText("QR code for ticket MOA77")).toBeNull();
  });

  it("offers no download: the PDF is drawn from the ticket on screen", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(revoked());
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    await screen.findByText("This ticket was revoked by the organiser");
    expect(screen.queryByRole("button", { name: "Download" })).toBeNull();
  });

  it("keeps the way to the team's page shut, as a called-off event does", async () => {
    competitionApi.leaderboard.mockResolvedValue({ event_id: 68, enabled: true, public: true, rows: [] });
    eventsApi.fetchTicketDetails.mockResolvedValue(revoked());
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    await screen.findByText("This ticket was revoked by the organiser");
    expect(screen.queryByRole("link", { name: /^Your team and submission/ })).toBeNull();
  });

  it("leaves a working ticket alone -- its QR, its type and its download", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ ticket_revoked: false, ticket_label: "VIP" }));
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    expect(screen.getByLabelText("QR code for ticket MOA77")).toBeInTheDocument();
    expect(field("Ticket Type")).toBe("VIP · Free");
    expect(screen.getByRole("button", { name: "Apple Wallet" })).toBeInTheDocument();
    expect(screen.queryByText("This ticket was revoked by the organiser")).toBeNull();
  });
});

/*
 * Details the club asked for since sign-up (`answers_needed`:
 * feature-register/missing-answers-contract.md §2.4): noted above the
 * ticket, with the way to add them. The ticket works either way, so its QR
 * and its download stay; the note is outside #ticket, so the PDF never
 * carries it.
 */
describe("details the club asked for", () => {
  const LINK = "https://myotherapp.in/answers/68/0b6e1f9a-4c1d-4d7e-9a51-1f2b3c4d5e6f?k=3f2a9c0d4e5b6a7f8091a2b3c4d5e6f7";
  const needed = { count: 2, url: LINK, deadline: "2026-11-14T12:30:00Z" };

  it("notes them, with the deadline and the link, and leaves the ticket as it is", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ answers_needed: needed }));
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    const note = (await screen.findByText(/2 details needed/)).closest(".cx-note");
    expect(note).toHaveClass("cx-note--needed", "ticket-answers");
    expect(screen.getByRole("link", { name: "Add them" })).toHaveAttribute("href", "/answers/68/0b6e1f9a-4c1d-4d7e-9a51-1f2b3c4d5e6f?k=3f2a9c0d4e5b6a7f8091a2b3c4d5e6f7");
    expect(note).toHaveTextContent("Add them by Sat 14 Nov · 18:00 IST.");
    expect(note).toHaveTextContent("Your ticket stays as it is.");
    expect(document.getElementById("ticket")).not.toContainElement(note);
    expect(screen.getByLabelText("QR code for ticket MOA77")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apple Wallet" })).toBeInTheDocument();
  });

  it("says nothing from an older API, or with nothing asked", async () => {
    for (const over of [{}, { answers_needed: null }, { answers_needed: { count: 0, url: LINK } }]) {
      eventsApi.fetchTicketDetails.mockResolvedValue(ticket(over));
      eventsApi.fetchTicketImage.mockResolvedValue(null);
      const page = open();
      await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
      expect(screen.queryByText(/details? needed/)).toBeNull();
      page.unmount();
    }
  });

  it("never on a revoked ticket", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ ticket_revoked: true, answers_needed: needed }));
    eventsApi.fetchTicketImage.mockResolvedValue(null);
    open();
    await screen.findByText("This ticket was revoked by the organiser");
    expect(screen.queryByText(/details needed/)).toBeNull();
  });
});

/*
 * "Make your poster" ("I'm attending" posters, feature-register/posters/
 * CONTRACT.md §6.1): under the ticket only when the API says this ticket
 * has a poster to make.
 */
describe("the poster button", () => {
  const available = (over = {}) =>
    parsePoster({
      available: true,
      reason: null,
      key: "3f9a0c1d2e3f4a5b6c7d8e9f0a1b2c3d",
      event: { id: 68, name: "Hack Night 04", slug: "hack-night-04" },
      guest: { name: "Asha Rao", first_name: "Asha", initials: "AR", role: "attendee", role_label: "Attendee" },
      moment: { key: "before", phrase: "I'm attending", caption: "I'm attending Hack Night 04!" },
      share_url: "https://api.myotherapp.in/l/x7k2m9pq",
      photo: null,
      formats: [{ key: "square", width: 1080, height: 1080, variant: "default", frame: null, framing: { zoom: 1, x: 0.5, y: 0.5 }, render: { status: "none" } }],
      ...over,
    });

  it("is offered when the API says the ticket has a poster to make", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    postersApi.availability.mockResolvedValue(available());
    open();
    const link = await screen.findByRole("link", { name: /Bring a friend/ });
    expect(link).toHaveAttribute("href", "/posters/MOA77");
    expect(link).toHaveTextContent("Make your “I'm attending” poster");
    expect(postersApi.availability).toHaveBeenCalledWith("MOA77");
  });

  it("says “Your poster” once one is made", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    postersApi.availability.mockResolvedValue(available({ photo: { width: 1600, height: 2000, uploaded_at: "2026-11-22T10:01:00+05:30" } }));
    open();
    expect(await screen.findByRole("link", { name: /Your “I'm attending” poster/ })).toHaveAttribute("href", "/posters/MOA77");
  });

  it("isn't there when posters are off or not open, or the API has none to say", async () => {
    for (const answer of [parsePoster({ available: false, reason: "off" }), parsePoster({ available: false, reason: "not_sent", event: { id: 68, name: "Hack Night 04" } }), null]) {
      eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
      postersApi.availability.mockResolvedValue(answer);
      const page = open();
      await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
      await waitFor(() => expect(postersApi.availability).toHaveBeenCalled());
      expect(screen.queryByRole("link", { name: /poster/i })).toBeNull();
      page.unmount();
      postersApi.availability.mockClear();
    }
  });

  it("is never asked for on a revoked ticket or a called-off event", async () => {
    postersApi.availability.mockResolvedValue(available());
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ ticket_revoked: true }));
    const page = open();
    await screen.findByText("This ticket was revoked by the organiser");
    expect(screen.queryByRole("link", { name: /poster/i })).toBeNull();
    expect(postersApi.availability).not.toHaveBeenCalled();
    page.unmount();
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({}, { status: "cancelled", cancellation: { reason: "Rain.", cancelled_at: "2026-10-12T10:00:00+05:30" } }));
    open();
    await screen.findByText("This event was cancelled");
    expect(screen.queryByRole("link", { name: /poster/i })).toBeNull();
    expect(postersApi.availability).not.toHaveBeenCalled();
  });
});

/*
 * The holder's quest for the event (feature-register/quests/CONTRACT.md §8),
 * under the ticket and the poster button: only when the event runs one.
 */
describe("the quest card", () => {
  it("is under the ticket, beside the poster button, when the event runs a quest", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    postersApi.availability.mockResolvedValue(
      parsePoster({
        available: true,
        reason: null,
        key: "3f9a0c1d2e3f4a5b6c7d8e9f0a1b2c3d",
        event: { id: 68, name: "Hack Night 04", slug: "hack-night-04" },
        guest: { name: "Asha Rao", first_name: "Asha", initials: "AR", role: "attendee", role_label: "Attendee" },
        moment: { key: "before", phrase: "I'm attending", caption: "I'm attending Hack Night 04!" },
        share_url: "https://api.myotherapp.in/l/x7k2m9pq",
        photo: null,
        formats: [{ key: "square", width: 1080, height: 1080, variant: "default", frame: null, framing: { zoom: 1, x: 0.5, y: 0.5 }, render: { status: "none" } }],
      }),
    );
    questsApi.card.mockResolvedValue(parseQuestCard(questCard()));
    open();
    const card = await screen.findByRole("region", { name: "DevDays Quest" });
    expect(questsApi.card).toHaveBeenCalledWith("68");
    // The poster button stays, above the card (the card's own poster task is done, so it has no button).
    const poster = await screen.findByRole("link", { name: /Bring a friend/ });
    expect(poster.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Outside #ticket: the PDF never carries it.
    expect(document.getElementById("ticket").contains(card)).toBe(false);
    expect(card).toHaveTextContent("You've unlocked Sticker pack: collect it at Swag desk.");
  });

  it("isn't there without a quest", async () => {
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket());
    open();
    await screen.findByRole("heading", { level: 1, name: "Hack Night 04" });
    await waitFor(() => expect(questsApi.card).toHaveBeenCalled());
    expect(document.querySelector(".qs")).toBeNull();
  });

  it("is never asked for on a revoked ticket or a called-off event", async () => {
    questsApi.card.mockResolvedValue(parseQuestCard(questCard()));
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({ ticket_revoked: true }));
    const page = open();
    await screen.findByText("This ticket was revoked by the organiser");
    expect(questsApi.card).not.toHaveBeenCalled();
    page.unmount();
    eventsApi.fetchTicketDetails.mockResolvedValue(ticket({}, { status: "cancelled", cancellation: { reason: "Rain.", cancelled_at: "2026-10-12T10:00:00+05:30" } }));
    open();
    await screen.findByText("This event was cancelled");
    expect(questsApi.card).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "DevDays Quest" })).toBeNull();
  });
});
