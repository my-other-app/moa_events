import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CITIES } from "@/seo/cities";
import { BrowseTypes, CityTiles, ForOrganisers, HeroCities, HomeFaq, HowItWorks } from "./homesections";

const show = (node) => render(<MemoryRouter>{node}</MemoryRouter>);
const city = (slug) => CITIES.find((c) => c.slug === slug);
const summaries = [
  { city: city("kochi"), events: 9, moreEvents: false },
  { city: city("thiruvananthapuram"), events: 60, moreEvents: true },
  { city: city("kozhikode"), events: 0, moreEvents: false },
];

describe("the home page's sections (W1.1)", () => {
  it("lists the categories busiest first, each with its count, and nothing when there are none", () => {
    const { container } = show(
      <BrowseTypes
        categories={[
          { id: 1, name: "Workshops", upcoming: 6 },
          { id: 3, name: "Hackathons", upcoming: 12 },
        ]}
      />
    );
    expect(screen.getByText("Browse by type")).toBeInTheDocument();
    const links = within(screen.getByRole("navigation", { name: "Browse by category" })).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/events?category=3", "/events?category=1"]);
    expect(links[0]).toHaveTextContent("Hackathons12");
    container.remove();
    const empty = show(<BrowseTypes categories={[]} />);
    expect(empty.container).toBeEmptyDOMElement();
  });

  it("tiles the cities with something coming up, with their state and count, and links all cities", () => {
    show(<CityTiles cities={summaries} />);
    const tiles = within(screen.getByRole("region", { name: "Find events in your city" })).getAllByRole("listitem");
    expect(tiles).toHaveLength(2);
    expect(within(tiles[0]).getByRole("link")).toHaveAttribute("href", "/events/in/kochi");
    expect(tiles[0]).toHaveTextContent("Kerala · 9 upcoming");
    expect(tiles[1]).toHaveTextContent("Kerala · 60+ upcoming");
    expect(screen.getByRole("link", { name: "All cities: Find events in your city" })).toHaveAttribute("href", "/events/in");
  });

  it("puts the busiest cities and Online under the hero's search, and nothing with no city", () => {
    show(<HeroCities cities={summaries} />);
    const links = within(screen.getByRole("navigation", { name: "Events by city" })).getAllByRole("link");
    expect(links.map((a) => a.textContent)).toEqual(["Kochi", "Thiruvananthapuram", "Online"]);
    expect(links.at(-1)).toHaveAttribute("href", "/events?type=online");
  });

  it("explains the three steps, sends clubs to sign up and pricing, and opens the first question", () => {
    const { container } = show(
      <>
        <HowItWorks />
        <ForOrganisers />
        <HomeFaq />
      </>
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    // Figma's words, word for word (owner, Q9 8 Dec).
    expect(screen.getByText("Your ticket works offline. Your certificate arrives after.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start a club" }).getAttribute("href")).toMatch(/^https:\/\/club-dashboard\.myotherapp\.in\//);
    expect(screen.getByRole("link", { name: "See pricing" })).toHaveAttribute("href", "/pricing");
    const qs = container.querySelectorAll(".hm-faq details");
    expect(qs).toHaveLength(4);
    expect(qs[0]).toHaveAttribute("open");
    expect(qs[1]).not.toHaveAttribute("open");
  });
});
