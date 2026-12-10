import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { parseHome } from "@/api/discover";
import { HomeHero } from "./hero";
import { NearYou } from "./homeislands";

/* The hero is rendered on the server from the home data; its search (and the place in it) is an island inside <NearYou>. */
let where;
beforeEach(() => {
  where = { source: "none" };
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ where, near: [], clubs: [] }))));
});
afterEach(() => vi.unstubAllGlobals());

const event = (id, over = {}) => ({
  id,
  name: `Event ${id}`,
  starts_at: "2026-10-17T12:30:00Z",
  status: "upcoming",
  has_fee: false,
  going: 3,
  category: { id: 1, name: "Workshop" },
  club: { id: 5, name: "Circuit Society", slug: "circuit-society", logo: "https://cdn.example/logo.png" },
  ...over,
});

function Where() {
  const loc = useLocation();
  return <p data-testid="at">{loc.pathname + loc.search}</p>;
}

const show = (props) =>
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route
          path="/"
          element={
            <NearYou>
              <HomeHero {...props} />
            </NearYou>
          }
        />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>
  );

describe("the home hero", () => {
  it("shows the first event the home lists as its poster, with its type, and Near me once the visitor is placed", async () => {
    where = { city: "Pune", source: "ip", lat: 18.5, lng: 73.8 };
    const data = parseHome({
      where: { city: "Pune", source: "ip" },
      this_week: [event(1, { poster: "https://cdn.example/p1.jpg" }), event(2, { status: "live", poster: "https://cdn.example/p2.jpg" }), event(3, { status: "ended" })],
      popular: [event(4)],
      categories: [{ id: 1, name: "Workshop", upcoming: 6 }],
      stats: { upcoming_events: 7, clubs: 4, cities: 3 },
    });
    show({ data });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Find your people. Show up.");
    // Live first; else the home's own order (not the soonest).
    const art = document.querySelector(".hm-art");
    expect(art).toHaveAttribute("href", "/2");
    expect(art).toHaveAccessibleName("Event 2, Sat 17 Oct · 18:00");
    expect(art.querySelector("img")).toHaveAttribute("src", "https://cdn.example/p2.jpg");
    expect(within(art).getByText("Workshop")).toBeInTheDocument();
    // The live one is also one tap from the headline.
    expect(screen.getByRole("link", { name: /Live now/ })).toHaveAttribute("href", "/2");

    expect(screen.getByText("Events and clubs near you")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Browse by category" })).toBeNull();
    // The place is the visitor's (the city alone, as Figma's Hero Search), filled in by the island; Near me turns on.
    expect(screen.getByText("Anywhere")).toBeInTheDocument();
    expect(await screen.findByText("Pune")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Near me" })).toHaveAttribute("aria-pressed", "true");
  });

  it("orders by the home's lists, not the date, when nothing is live", () => {
    const data = parseHome({ this_week: [event(5, { starts_at: "2026-10-20T12:30:00Z", poster: "https://cdn.example/a.jpg" }), event(6, { starts_at: "2026-10-18T12:30:00Z", poster: "https://cdn.example/b.jpg" })] });
    show({ data });
    expect(document.querySelector(".hm-art")).toHaveAttribute("href", "/5");
  });

  it("still sells the place when there is nothing on yet", () => {
    show({ data: parseHome({ where: { city: "Pune", source: "ip" } }) });
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Browse by category" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Live now/ })).toBeNull();
    // A drawn cover stands in, as decoration only: no link, hidden from screen readers.
    const art = document.querySelector(".hm-art");
    expect(art.tagName).toBe("SPAN");
    expect(art).toHaveAttribute("aria-hidden", "true");
    expect(within(art).getByText("Hackathons")).toBeInTheDocument();
    // Near me is off until the visitor is placed.
    expect(screen.getByRole("button", { name: "Near me" })).toHaveAttribute("aria-pressed", "false");
    // Search still works.
    const box = screen.getByPlaceholderText("Search events or topics");
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(box).toHaveAccessibleName("Search events");
  });

  it("searches into find-events", async () => {
    show({ data: parseHome({}) });
    const box = screen.getByPlaceholderText("Search events or topics");
    fireEvent.change(box, { target: { value: "robots" } });
    fireEvent.submit(box.closest("form"));
    await waitFor(() => expect(screen.getByTestId("at")).toHaveTextContent("/events?q=robots"));
  });
});
