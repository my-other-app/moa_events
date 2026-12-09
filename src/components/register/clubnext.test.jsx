import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const auth = { ready: true, status: "signed-out", user: null };
vi.mock("@/auth/context", () => ({ useAuth: () => auth }));
vi.mock("@/api/discover", () => ({ discoverApi: { eventAlert: vi.fn() } }));
vi.mock("@/api/events", () => ({ eventsApi: { fetchEvent: vi.fn() } }));

const { discoverApi } = await import("@/api/discover");
const { ClubNext } = await import("./registercta");
const next = { label: "Get told about the next one", done: "We'll email you when the club posts its next event." };

describe("ClubNext (Figma W10.05 / W10.08; POST /event-alerts kind club_next)", () => {
  beforeEach(() => {
    discoverApi.eventAlert.mockReset();
    Object.assign(auth, { status: "signed-out", user: null });
  });

  it("signed in: one tap sets the alert on the account's address", async () => {
    Object.assign(auth, { status: "signed-in", user: { email: "a@b.in" } });
    discoverApi.eventAlert.mockResolvedValue({ status: "active" });
    render(<ClubNext eventId="501" next={next} />);
    fireEvent.click(screen.getByRole("button", { name: "Get told about the next one" }));
    expect(discoverApi.eventAlert).toHaveBeenCalledWith({ kind: "club_next", event_id: 501 });
    expect(await screen.findByRole("status")).toHaveTextContent(next.done);
  });

  it("signed out: asks for an address, then says to confirm it from the mail", async () => {
    discoverApi.eventAlert.mockResolvedValue({ status: "confirm_sent" });
    render(<ClubNext eventId="501" next={next} />);
    fireEvent.click(screen.getByRole("button", { name: "Get told about the next one" }));
    expect(discoverApi.eventAlert).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("textbox", { name: "Your email" }), { target: { value: " me@x.in " } });
    fireEvent.click(screen.getByRole("button", { name: "Get told about the next one" }));
    expect(discoverApi.eventAlert).toHaveBeenCalledWith({ kind: "club_next", event_id: 501, email: "me@x.in" });
    expect(await screen.findByRole("status")).toHaveTextContent("Check your email to confirm.");
  });

  it("an older API says alerts aren't here yet", async () => {
    Object.assign(auth, { status: "signed-in", user: { email: "a@b.in" } });
    discoverApi.eventAlert.mockRejectedValue({ response: { status: 404 } });
    render(<ClubNext eventId="501" next={next} />);
    fireEvent.click(screen.getByRole("button", { name: "Get told about the next one" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Alerts aren't available yet.");
  });
});
