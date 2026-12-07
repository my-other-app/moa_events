import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CITIES } from "@/seo/cities";
import { cityGroups } from "@/seo/citypages";
import { CitiesView, CityEventsView } from "./citypage";

const city = (slug) => CITIES.find((c) => c.slug === slug);
const show = (node) => render(<MemoryRouter>{node}</MemoryRouter>);
const ev = (id, cat, club = "c1") => ({ id, slug: `e-${id}`, name: `Event ${id}`, starts_at: "2026-12-20T04:30:00Z", status: "upcoming", location_name: "Infopark, Kochi", category: cat, club: { id: club, slug: club, name: club } });

describe("the city pages (W3)", () => {
  it("groups the hub by state, each city a tile with its other names and count", () => {
    show(
      <CitiesView
        groups={cityGroups([
          { city: city("kochi"), events: 9, moreEvents: false },
          { city: city("thiruvananthapuram"), events: 60, moreEvents: true },
          { city: city("kozhikode"), events: 0, moreEvents: false },
        ])}
      />
    );
    expect(screen.getByText("Every city with an upcoming event has its own page. 2 cities across 1 state.")).toBeInTheDocument();
    const kerala = screen.getByRole("list", { name: "Cities in Kerala" });
    const tiles = within(kerala).getAllByRole("link");
    expect(tiles.map((a) => a.getAttribute("href"))).toEqual(["/events/in/kochi", "/events/in/thiruvananthapuram"]);
    expect(tiles[0]).toHaveTextContent("Ernakulam, Cochin");
    expect(tiles[1]).toHaveTextContent("60+ upcoming");
    expect(within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByText("All cities")).toHaveAttribute("aria-current", "page");
  });

  it("says how many are coming up and from how many clubs, and offers the busiest kinds, Free and This weekend", () => {
    const hack = { id: 3, name: "Hackathons" };
    show(<CityEventsView city={city("kochi")} events={[ev(1, hack), ev(2, hack, "c2"), ev(3, { id: 1, name: "Workshops" })]} />);
    const stats = screen.getAllByRole("definition")[0].closest("dl");
    expect(stats).toHaveTextContent("upcoming3");
    expect(stats).toHaveTextContent("clubs2");
    const chips = within(screen.getByRole("list", { name: "Filter events in Kochi" })).getAllByRole("listitem");
    expect(chips.map((c) => c.textContent)).toEqual(["All", "Hackathons", "Workshops", "Free", "This weekend"]);
    const free = within(chips[3]).getByRole("link");
    expect(free.getAttribute("href")).toMatch(/^\/events\?near=9\.9816,76\.2999&radius_km=\d+&price=free$/);
  });
});
