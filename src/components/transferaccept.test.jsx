import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/* /tickets/transfer?t=…: accepting a passed-on ticket (backend batch 14). */
vi.mock("@/api/tickettransfer", () => ({ ticketTransferApi: { preview: vi.fn(), accept: vi.fn() } }));
vi.mock("@/auth/session", async (orig) => ({ ...(await orig()), storeGuestTokens: vi.fn() }));
const { ticketTransferApi } = await import("@/api/tickettransfer");
const { storeGuestTokens } = await import("@/auth/session");
const { apiFailure } = await import("@/utils/ticketing");
const TransferAccept = (await import("./transferaccept.jsx")).default;

const TOKEN = "0123456789abcdef0123456789abcdef.c2lnbmF0dXJl";
const invite = (over = {}) => ({
  status: "pending",
  acceptable: true,
  reason: null,
  event: { id: 501, name: "Build with AI: Gemini Hackathon", slug: "build-with-ai", starts_at: "2026-12-20T09:00:00+05:30" },
  from_name: "Meera",
  to_email: "arjun.m@example.com",
  to_name: "Arjun Menon",
  ticket_type: null,
  questions: [],
  answers_required: false,
  signed_in_as: null,
  ...over,
});
const show = () =>
  render(
    <MemoryRouter>
      <TransferAccept token={TOKEN} />
    </MemoryRouter>,
  );

beforeEach(() => vi.clearAllMocks());

describe("accepting a transferred ticket", () => {
  it("says who sent it, takes the name, accepts as a guest and keeps the guest session", async () => {
    ticketTransferApi.preview.mockResolvedValue(invite());
    ticketTransferApi.accept.mockResolvedValue({ accepted: true, ticket_id: "GH-0999", auth_token: { access_token: "x" } });
    show();
    expect(await screen.findByRole("heading", { level: 1, name: "Meera sent you a ticket" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Your full name/)).toHaveValue("Arjun Menon");
    fireEvent.click(screen.getByRole("button", { name: /Accept the ticket/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "The ticket is yours" })).toBeInTheDocument();
    expect(ticketTransferApi.accept).toHaveBeenCalledWith(TOKEN, { fullName: "Arjun Menon", phone: "", answers: null, asGuest: false });
    expect(storeGuestTokens).toHaveBeenCalledWith({ access_token: "x" });
    expect(screen.getByRole("link", { name: "See your ticket" })).toHaveAttribute("href", "/tickets/GH-0999");
  });

  it.each([
    ["expired", "This transfer has expired"],
    ["cancelled", "This transfer was taken back"],
    ["cutoff", "This ticket can’t be accepted"],
  ])("an invite that can't be accepted (%s) says so", async (reason, title) => {
    ticketTransferApi.preview.mockResolvedValue(invite({ acceptable: false, reason, status: reason === "cutoff" ? "pending" : reason }));
    show();
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Accept/ })).toBeNull();
  });

  it("a refusal on accepting ends the form", async () => {
    ticketTransferApi.preview.mockResolvedValue(invite());
    ticketTransferApi.accept.mockRejectedValue(apiFailure({ response: { status: 409, data: { error_code: "TRANSFER_EXPIRED" } } }));
    show();
    fireEvent.click(await screen.findByRole("button", { name: /Accept the ticket/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "This transfer has expired" })).toBeInTheDocument();
  });

  it("no token: the link doesn't work", async () => {
    render(
      <MemoryRouter>
        <TransferAccept token={null} />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { level: 1, name: "This link doesn’t work" })).toBeInTheDocument();
    expect(ticketTransferApi.preview).not.toHaveBeenCalled();
  });
});
