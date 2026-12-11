import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/api/ticketing", () => ({
  ticketingApi: { leaveWaitlist: vi.fn() },
}));
vi.mock("./tickets", () => ({ forgetTicketing: vi.fn() }));
vi.mock("./summary", () => ({
  Summary: ({ price }) => <aside>{price}</aside>,
}));

const { ticketingApi } = await import("@/api/ticketing");
const { default: OnWaitlist } = await import("./onwaitlist");
const { typicalOpenings } = await import("@/utils/ticketing");
const { parseReferral } = await import("@/utils/poster");

const event = { id: 501, name: "Gemini Hackathon", has_fee: false, fee: 0 };

describe("OnWaitlist (Figma W11.7)", () => {
  beforeEach(() => ticketingApi.leaveWaitlist.mockReset());

  it("says the place, the hold and WhatsApp only when the club sends it; the usual openings only when sent (Q22)", () => {
    const { rerender } = render(<OnWaitlist event={event} club={{ whatsapp_updates: true }} entry={{ position: 39 }} offerHours={12} usually="20–40" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("You’re #39 on the waitlist");
    expect(screen.getByText(/Spots open/)).toHaveTextContent("Spots open when people cancel — usually 20–40 before the day.");
    expect(screen.getByText(/We email/)).toHaveTextContent("We email and WhatsApp you straight away");
    expect(screen.getByText(/held for/)).toHaveTextContent("The spot is held for 12 hours — claim it in one tap");
    expect(screen.getByText("Free")).toBeInTheDocument();
    rerender(<OnWaitlist event={event} club={{}} entry={{ position: null }} offerHours={1} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("You’re on the waitlist");
    expect(screen.getByText(/Spots open/)).toHaveTextContent("Spots open when people cancel.");
    expect(screen.getByText(/We email/)).toHaveTextContent("We email you straight away");
    expect(screen.getByText(/held for/)).toHaveTextContent("held for 1 hour —");
  });

  it("leaving asks once more, then leaves and says so to the page", async () => {
    ticketingApi.leaveWaitlist.mockResolvedValue({});
    const onLeft = vi.fn();
    render(<OnWaitlist event={event} club={null} entry={{ position: 3 }} onLeft={onLeft} />);
    fireEvent.click(screen.getByRole("button", { name: "Leave the waitlist" }));
    expect(ticketingApi.leaveWaitlist).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(ticketingApi.leaveWaitlist).toHaveBeenCalledWith("501");
    await vi.waitFor(() => expect(onLeft).toHaveBeenCalled());
  });
});

describe("Q22 / Q52 optional fields", () => {
  it("typical openings read as a range, else nothing", () => {
    expect(typicalOpenings({ low: 20, high: 40 })).toBe("20–40");
    expect(typicalOpenings({ low: 5, high: 5 })).toBe("5");
    expect(typicalOpenings({ low: 40, high: 20 })).toBeNull();
    expect(typicalOpenings(null)).toBeNull();
  });

  it("a poster's referral needs an https link; the prize needs both its count and its name", () => {
    expect(
      parseReferral({
        url: "https://myo.app/e/gemini-hack/meera",
        top_n: 3,
        reward: "hoodie",
      }),
    ).toEqual({
      url: "https://myo.app/e/gemini-hack/meera",
      top: 3,
      reward: "hoodie",
    });
    expect(parseReferral({ url: "https://myo.app/x", top_n: 3 })).toEqual({
      url: "https://myo.app/x",
      top: null,
      reward: null,
    });
    expect(parseReferral({ url: "javascript:alert(1)" })).toBeNull();
    expect(parseReferral({ enabled: false, url: "https://myo.app/x" })).toBeNull();
    expect(parseReferral(undefined)).toBeNull();
  });
});
