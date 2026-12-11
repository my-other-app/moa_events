import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/*
 * /tickets/cancel?t=…: giving a ticket back from the email's link. The calls
 * are mocked (the module answers with what it parses): nothing leaves. Every
 * refusal is said in words; a paid ticket points to the organiser.
 */
vi.mock("@/api/ticketcancel", () => ({ ticketCancelApi: { info: vi.fn(), cancel: vi.fn(), mineInfo: vi.fn(), cancelMine: vi.fn() } }));
const { ticketCancelApi } = await import("@/api/ticketcancel");
const { apiFailure } = await import("@/utils/ticketing");
const { parseCancelInfo } = await import("@/utils/ticketcancel");
const TicketCancel = (await import("./ticketcancel.jsx")).default;

const TOKEN = "eyJyIjoxMjN9.c2lnbmF0dXJlLXZhbHVl";
const info = (over = {}) =>
  parseCancelInfo({
    event: { id: 68, name: "Hack Night 04", slug: "hack-night-04", starts_at: "2026-12-08T18:00:00+05:30", poster: null },
    attendee_name: "Asha Rao",
    ticket_code_masked: "MOA-••••-XY7QZ",
    cancellable: true,
    organiser_email: "hello@circuit.example.org",
    ...over,
  });
const refused = (status, code) => apiFailure({ response: { status, data: code ? { error_code: code } : {} } });
const show = (token = TOKEN) =>
  render(
    <MemoryRouter initialEntries={[`/tickets/cancel?t=${token}`]}>
      <TicketCancel token={token} />
    </MemoryRouter>,
  );
const heading = (name) => screen.findByRole("heading", { level: 1, name });

beforeEach(() => vi.clearAllMocks());

describe("giving a ticket back", () => {
  it("asks on the page itself (Figma W12.2) and gives it back with the chosen reason", async () => {
    ticketCancelApi.info.mockResolvedValue(info());
    ticketCancelApi.cancel.mockResolvedValue({ cancelled: true });
    show();
    expect(screen.getByRole("status", { name: "Loading your ticket" })).toBeInTheDocument();
    expect(await heading("Cancel your ticket?")).toBeInTheDocument();
    expect(screen.getByText("Hack Night 04 · Tue 8 Dec")).toBeInTheDocument();
    expect(screen.getByText("Your seat goes to someone else")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Keep my ticket" })).toHaveAttribute("href", "/events/hack-night-04");
    fireEvent.change(screen.getByLabelText("Why are you cancelling? (optional)"), { target: { value: "The event changed" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel my ticket" }));
    expect(await heading("Your ticket is cancelled")).toBeInTheDocument();
    expect(ticketCancelApi.cancel).toHaveBeenCalledWith(TOKEN, "The event changed");
  });

  it("a paid ticket the club refunds: what comes back, where, and until when; 'Rather not say' sends no reason", async () => {
    ticketCancelApi.info.mockResolvedValue(
      info({ ticket_label: "Student", cancel_deadline: "2026-12-05T23:59:00+05:30", refund: { paid: 199, fee: 0, refund: 199, method: "upi" } }),
    );
    ticketCancelApi.cancel.mockResolvedValue({ cancelled: true, refund: { refund: 199, fee: 0 } });
    show();
    expect(await heading("Cancel your ticket?")).toBeInTheDocument();
    expect(screen.getByText("Hack Night 04 · Tue 8 Dec · Student ticket")).toBeInTheDocument();
    expect(screen.getByText("You get ₹199 back")).toBeInTheDocument();
    expect(screen.getByText(/Free cancellation until Sat 5 Dec\. The refund goes to the UPI account you paid from/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Why are you cancelling? (optional)"), { target: { value: "Rather not say" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel ticket and refund ₹199" }));
    expect(await heading("Your ticket is cancelled")).toBeInTheDocument();
    expect(screen.getByText(/₹199 goes back to the account you paid from/)).toBeInTheDocument();
    expect(ticketCancelApi.cancel).toHaveBeenCalledWith(TOKEN, "");
  });

  it("a kept gateway fee is said, and a refused refund (502 REFUND_FAILED) leaves the ticket", async () => {
    ticketCancelApi.info.mockResolvedValue(info({ refund: { paid: 500, fee: 11.8, refund: 488.2 } }));
    ticketCancelApi.cancel.mockRejectedValue(refused(502, "REFUND_FAILED"));
    show();
    expect(await screen.findByText("You get ₹488.20 back")).toBeInTheDocument();
    expect(screen.getByText(/the account you paid from .*fee of ₹11\.80 is kept/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel ticket and refund ₹488.20" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The refund didn’t go through");
    expect(screen.getByRole("heading", { level: 1, name: "Cancel your ticket?" })).toBeInTheDocument();
  });

  it("a paid ticket: write to the organiser for a refund, with nothing to press", async () => {
    ticketCancelApi.info.mockResolvedValue(info({ cancellable: false, reason: "paid" }));
    show();
    expect(await heading("This ticket was paid for")).toBeInTheDocument();
    expect(screen.getByText(/Write to hello@circuit.example.org for a refund\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Write to hello@circuit.example.org/ })).toHaveAttribute("href", expect.stringMatching(/^mailto:hello@circuit\.example\.org\?subject=Refund/));
    expect(screen.queryByRole("button", { name: "Cancel my ticket" })).toBeNull();
  });

  it.each([
    ["started", "This event has started"],
    ["checked_in", "You've been checked in"],
    ["already_cancelled", "You've given this ticket back"],
    ["not_allowed", "This event doesn't take tickets back here"],
    ["invalid", "This link isn't valid"],
  ])("says %s in words", async (reason, title) => {
    ticketCancelApi.info.mockResolvedValue(info({ cancellable: false, reason }));
    show();
    expect(await heading(title)).toBeInTheDocument();
  });

  it("a refusal on the confirm (409 with its reason) is shown as it stands", async () => {
    ticketCancelApi.info.mockResolvedValue(info());
    ticketCancelApi.cancel.mockRejectedValue(refused(409, "STARTED"));
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Cancel my ticket" }));
    expect(await heading("This event has started")).toBeInTheDocument();
  });

  it("an unknown link, or an API without the route (404), isn't valid; no token isn't even asked about", async () => {
    ticketCancelApi.info.mockRejectedValue(refused(404));
    const { unmount } = show();
    expect(await heading("This link isn't valid")).toBeInTheDocument();
    unmount();
    vi.clearAllMocks();
    render(
      <MemoryRouter>
        <TicketCancel token={null} />
      </MemoryRouter>,
    );
    expect(await heading("This link isn't valid")).toBeInTheDocument();
    expect(ticketCancelApi.info).not.toHaveBeenCalled();
  });

  it("a failure to load can be tried again", async () => {
    ticketCancelApi.info.mockRejectedValueOnce(refused(503)).mockResolvedValueOnce(info());
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(ticketCancelApi.info).toHaveBeenCalledTimes(2));
    expect(await heading("Cancel your ticket?")).toBeInTheDocument();
  });
});

describe("the signed-in holder's own ticket (/tickets/{code}/cancel)", () => {
  it("reads and gives back by the ticket's code, no token", async () => {
    ticketCancelApi.mineInfo.mockResolvedValue(info());
    ticketCancelApi.cancelMine.mockResolvedValue({ cancelled: true });
    render(
      <MemoryRouter>
        <TicketCancel mine="GH-0412" />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("link", { name: "Keep my ticket" })).toHaveAttribute("href", "/tickets/GH-0412");
    fireEvent.click(screen.getByRole("button", { name: "Cancel my ticket" }));
    expect(await heading("Your ticket is cancelled")).toBeInTheDocument();
    expect(ticketCancelApi.cancelMine).toHaveBeenCalledWith("GH-0412", "Something came up");
    expect(ticketCancelApi.info).not.toHaveBeenCalled();
  });

  it("a transferred paid ticket: the organiser can cancel it (409 transferred_paid)", async () => {
    ticketCancelApi.mineInfo.mockResolvedValue(info({ cancellable: false, reason: "transferred_paid" }));
    render(
      <MemoryRouter>
        <TicketCancel mine="GH-0412" />
      </MemoryRouter>,
    );
    expect(await heading("The organiser can cancel this ticket")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Write to hello@circuit.example.org/ })).toBeInTheDocument();
  });
});
