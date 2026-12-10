import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/*
 * /tickets/{code}/transfer (Figma W12.3, backend batch 14): the holder offers the
 * ticket by email, once; refusals in words; a pending offer can be taken back.
 */
vi.mock("@/api/tickettransfer", () => ({ ticketTransferApi: { state: vi.fn(), start: vi.fn(), cancel: vi.fn() } }));
const { ticketTransferApi } = await import("@/api/tickettransfer");
const { apiFailure } = await import("@/utils/ticketing");
const { isTransferToken } = await import("@/utils/tickettransfer");
const TicketTransfer = (await import("./tickettransfer.jsx")).default;

const open = (state, props = {}) => {
  ticketTransferApi.state.mockResolvedValue({ can_transfer: true, refusal: null, enabled: true, cutoff_at: "2026-12-19T09:00:00+05:30", pending: null, ...state });
  return render(
    <MemoryRouter>
      <TicketTransfer ticketid="GH-0412" {...props} />
    </MemoryRouter>,
  );
};
const refuse = (status, code, errors) => Promise.reject(apiFailure({ response: { status, data: { error_code: code, errors } } }));

beforeEach(() => vi.clearAllMocks());

describe("transferring a ticket", () => {
  it("offers it to their email, with their name, once however often it is pressed", async () => {
    open();
    ticketTransferApi.start.mockResolvedValue({ transfer: { to_email_masked: "a•••••@example.com", expires_at: "2026-12-17T09:00:00+05:30" }, created: true });
    expect(await screen.findByRole("heading", { level: 1, name: "Give your ticket to someone" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Their name"), { target: { value: " Arjun Menon " } });
    fireEvent.change(screen.getByLabelText("Their email"), { target: { value: "arjun.m@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Transfer ticket" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Transfer sent" })).toBeInTheDocument();
    const [code, body, s] = ticketTransferApi.start.mock.calls[0];
    expect(code).toBe("GH-0412");
    expect(body).toMatchObject({ toEmail: "arjun.m@example.com", toName: "Arjun Menon" });
    expect(body.clientRef).toMatch(/^web-/);
    expect(s).toBe("");
    expect(screen.getByText(/We’ve emailed a•••••@example.com/)).toBeInTheDocument();
  });

  it("checks the address first, and says the API's refusals under it", async () => {
    open();
    await screen.findByLabelText("Their email");
    fireEvent.change(screen.getByLabelText("Their email"), { target: { value: "nope" } });
    fireEvent.click(screen.getByRole("button", { name: "Transfer ticket" }));
    expect(screen.getByText("Enter their email address, like name@example.com.")).toBeInTheDocument();
    expect(ticketTransferApi.start).not.toHaveBeenCalled();

    ticketTransferApi.start.mockImplementation(() => refuse(422, "SAME_HOLDER"));
    fireEvent.change(screen.getByLabelText("Their email"), { target: { value: "meera.i@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Transfer ticket" }));
    expect(await screen.findByText("That’s your own address. Enter theirs.")).toBeInTheDocument();
  });

  it.each([
    ["already_transferred", /can move only once/],
    ["role", /Speaker and staff tickets can’t be transferred/],
    ["not_allowed", /doesn’t allow transfers/],
    ["cutoff", /Transfers for this event closed on/],
  ])("says why it can't: %s", async (refusal, words) => {
    open({ can_transfer: false, refusal });
    expect(await screen.findByRole("heading", { level: 1, name: "You can’t transfer this ticket" })).toBeInTheDocument();
    expect(screen.getByText(words)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Transfer ticket" })).toBeNull();
  });

  it("a refusal on sending ends the form (the cutoff passed meanwhile)", async () => {
    open();
    ticketTransferApi.start.mockImplementation(() => refuse(409, "CUTOFF", { reason: "cutoff" }));
    fireEvent.change(await screen.findByLabelText("Their email"), { target: { value: "arjun.m@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Transfer ticket" }));
    expect(await screen.findByRole("heading", { level: 1, name: "You can’t transfer this ticket" })).toBeInTheDocument();
  });

  it("a pending offer can be taken back; the emailed link's `s` goes along", async () => {
    open({ can_transfer: false, refusal: "transfer_pending", pending: { to_email_masked: "a•••••@example.com" } }, { s: "sig123" });
    expect(await screen.findByRole("heading", { level: 1, name: "Transfer sent" })).toBeInTheDocument();
    expect(ticketTransferApi.state).toHaveBeenCalledWith("GH-0412", "sig123");
    ticketTransferApi.cancel.mockResolvedValue({ cancelled: true });
    ticketTransferApi.state.mockResolvedValue({ can_transfer: true, refusal: null, pending: null });
    fireEvent.click(screen.getByRole("button", { name: "Take it back" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Give your ticket to someone" })).toBeInTheDocument();
    expect(ticketTransferApi.cancel).toHaveBeenCalledWith("GH-0412", "sig123");
  });

  it("someone else's ticket: sign in", async () => {
    ticketTransferApi.state.mockImplementation(() => refuse(404, "NOT_FOUND"));
    render(
      <MemoryRouter>
        <TicketTransfer ticketid="GH-0412" />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { level: 1, name: "Sign in to transfer your ticket" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("link", { name: "My tickets" }).length).toBeGreaterThan(1));
  });
});

describe("the invite's token", () => {
  it("is the transfer's uuid hex and its signature", () => {
    expect(isTransferToken("0123456789abcdef0123456789abcdef.c2lnbmF0dXJl")).toBe(true);
    expect(isTransferToken("123.abc")).toBe(false);
    expect(isTransferToken("")).toBe(false);
  });
});
