import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

/*
 * The poster page's share view (Figma W12.4 "Tell your friends"): the referral line (BATCH24, optional), the card
 * (the event, the holder, their link), the share chips, and the photo circle that opens the maker.
 */
vi.mock("@/api/posters", () => ({
  postersApi: {
    read: vi.fn(),
    photo: vi.fn(),
    render: vi.fn(),
    renderStatus: vi.fn(),
    image: vi.fn(),
    note: vi.fn(async () => true),
  },
}));
vi.mock("@/api/referrals", () => ({ referralsApi: { forTicket: vi.fn() } }));

const { postersApi } = await import("@/api/posters");
const { referralsApi } = await import("@/api/referrals");
const { parsePoster, parseReferral } = await import("@/utils/poster");
const { default: PosterPage, kickerOf, bareLink } = await import("./posterpage.jsx");

const T = "GH-0412";
const BODY = (over = {}) =>
  parsePoster({
    available: true,
    key: "0123456789abcdef0123456789abcdef",
    event: { id: 501, name: "Build with AI: Gemini Hackathon", slug: "gemini-hack", starts_at: "2026-12-20T09:00:00+05:30", venue: "Technopark" },
    guest: { name: "Meera Iyer", initials: "MI" },
    moment: { key: "going", phrase: "I’m going" },
    share_url: "https://myotherapp.in/l/x7k2m9pq",
    photo: null,
    formats: [{ key: "square", render: { status: "ready", fingerprint: "a1" } }],
    ...over,
  });

const open = () =>
  render(
    <MemoryRouter>
      <PosterPage ticketid={T} />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  postersApi.image.mockResolvedValue(new Blob(["png"], { type: "image/png" }));
});
afterEach(() => {
  delete URL.createObjectURL;
  delete URL.revokeObjectURL;
  vi.restoreAllMocks();
});

describe("W12.4 Tell your friends", () => {
  it("draws the frame's page with the referral line and the holder's own link", async () => {
    postersApi.read.mockResolvedValue(BODY());
    referralsApi.forTicket.mockResolvedValue(parseReferral({ enabled: true, link: "https://myotherapp.in/l/AB12CD34", top_n: 3, reward_text: "a hoodie" }));
    open();
    expect(await screen.findByRole("heading", { level: 1, name: "Tell your friends" })).toBeInTheDocument();
    expect(await screen.findByText("Share your poster — anyone who signs up from it is credited to you. Top 3 sharers get a hoodie.")).toBeInTheDocument();
    expect(screen.getByText("I’m going to")).toBeInTheDocument();
    expect(screen.getByText("Meera Iyer")).toBeInTheDocument();
    expect(screen.getByText("Sun 20 Dec · Technopark")).toBeInTheDocument();
    expect(screen.getByText("myotherapp.in/l/AB12CD34")).toBeInTheDocument();
    for (const name of ["WhatsApp status", "Instagram story", "LinkedIn", "Copy link", "Download"]) expect(screen.getByRole("button", { name })).toBeInTheDocument();
    expect(screen.getByText("Your photo is only used on this poster and deleted after the event.")).toBeInTheDocument();
    expect(referralsApi.forTicket).toHaveBeenCalledWith(T, "");
  });

  it("without referrals, says nothing about credit and uses the poster's link", async () => {
    postersApi.read.mockResolvedValue(BODY());
    referralsApi.forTicket.mockResolvedValue(null);
    open();
    expect(await screen.findByText("Share your poster — it carries your own link to the event.")).toBeInTheDocument();
    expect(screen.getByText("myotherapp.in/l/x7k2m9pq")).toBeInTheDocument();
  });

  it("opens the maker from the photo circle", async () => {
    postersApi.read.mockResolvedValue(BODY());
    referralsApi.forTicket.mockResolvedValue(null);
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Add your photo" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "Your poster" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Back to sharing" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Tell your friends" })).toBeInTheDocument();
  });

  it("words the kicker and the link as the card prints them", () => {
    expect(kickerOf("I’m going")).toBe("I’m going to");
    expect(kickerOf("I'm attending")).toBe("I'm attending");
    expect(kickerOf("I’m speaking at")).toBe("I’m speaking at");
    expect(bareLink("https://myotherapp.in/l/AB12CD34/")).toBe("myotherapp.in/l/AB12CD34");
  });
});
