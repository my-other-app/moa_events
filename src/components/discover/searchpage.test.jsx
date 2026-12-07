import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SearchView, matchTopics } from "./searchpage";

const TOPICS = [
  { slug: "development", name: "Development", interests: [{ id: 3, name: "Web Development" }, { id: 9, name: "Cybersecurity" }] },
  { slug: "design", name: "Design", interests: [{ id: 4, name: "UI/UX" }] },
];
const page = (items, total = items.length) => ({ items, total, capped: false });
const show = (props) => render(<MemoryRouter>{<SearchView {...props} />}</MemoryRouter>);

describe("search (W9)", () => {
  it("matches topics and the interests in them by name, any case", () => {
    expect(matchTopics(TOPICS, "dev").map((t) => t.name)).toEqual(["Development", "Web Development"]);
    expect(matchTopics(TOPICS, "  ")).toEqual([]);
    expect(matchTopics(null, "dev")).toEqual([]);
  });

  it("shows the counts by kind, the events, the clubs and the topics, each linking on", () => {
    show({
      q: "dev",
      events: page([{ id: 1, slug: "e-1", name: "Dev night", starts_at: "2026-12-20T04:30:00Z", status: "upcoming" }], 14),
      clubs: page([{ id: 7, slug: "devs", name: "Kochi Devs", location_name: "Kochi" }]),
      topics: matchTopics(TOPICS, "dev"),
    });
    expect(screen.getByRole("heading", { level: 1, name: "Results for “dev”" })).toBeInTheDocument();
    const tabs = within(screen.getByRole("list", { name: "Results by kind" })).getAllByRole("listitem");
    expect(tabs.map((t) => t.textContent)).toEqual(["All17", "Events14", "Clubs1", "Topics2"]);
    expect(within(tabs[1]).getByRole("link")).toHaveAttribute("href", "/events?q=dev");
    expect(screen.getByRole("link", { name: "Dev night" })).toHaveAttribute("href", "/events/e-1");
    expect(screen.getByRole("link", { name: /Kochi Devs/ })).toHaveAttribute("href", "/clubs/devs");
    expect(screen.getByRole("link", { name: "Topic: Development" })).toHaveAttribute("href", "/topics/development");
    expect(screen.getByRole("searchbox")).toHaveValue("dev");
  });

  it("says when nothing matches, and invites a search with no words", () => {
    const { unmount } = show({ q: "zzz", events: page([]), clubs: page([]), topics: [] });
    expect(screen.getByRole("heading", { name: "Nothing matches “zzz”" })).toBeInTheDocument();
    unmount();
    show({ q: "" });
    expect(screen.getByRole("heading", { level: 1, name: "Search MyOtherApp" })).toBeInTheDocument();
  });
});
