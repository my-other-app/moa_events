import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SearchView, matchTopics, parseSearchExtras } from "./searchpage";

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

  it("adds speakers and posts from the search extras (W9.1), each optional", () => {
    show({
      q: "flutter",
      events: page([], 6),
      clubs: page([], 2),
      topics: [{ kind: "topic", name: "Mobile", href: "/topics/mobile" }],
      extras: parseSearchExtras({ speakers: [{ slug: "kevin-t", name: "Kevin T.", headline: "Flutter developer" }], posts_total: 4 }),
    });
    const tabs = within(screen.getByRole("list", { name: "Results by kind" })).getAllByRole("listitem");
    expect(tabs.map((t) => t.textContent)).toEqual(["All14", "Events6", "Clubs2", "Speakers1", "Topics1", "Posts4"]);
    expect(screen.getByRole("heading", { name: "More matches" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kevin T. — Flutter developer" })).toHaveAttribute("href", "/speakers/kevin-t");
    expect(parseSearchExtras(null)).toBeNull();
  });

  it("says when nothing matches (W9.2): the suggestion, what to try, an alert, and invites a search with no words", () => {
    const extras = parseSearchExtras({ suggestion: "quantum hackathon", related_topic: { slug: "deep-tech", name: "Deep tech" }, popular: [{ label: "AI workshops" }] });
    const { unmount } = show({ q: "quantum hackathn", events: page([]), clubs: page([]), topics: [], extras });
    expect(screen.getByRole("heading", { level: 1, name: "No results for “quantum hackathn”" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "quantum hackathon?" })).toHaveAttribute("href", "/search?q=quantum%20hackathon");
    expect(screen.getByRole("link", { name: "• Fewer words — “quantum”" })).toHaveAttribute("href", "/search?q=quantum");
    expect(screen.getByRole("link", { name: "• Browse Deep tech events" })).toHaveAttribute("href", "/topics/deep-tech");
    expect(screen.getByText("Get an email when there’s a quantum event")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "AI workshops" })).toHaveAttribute("href", "/search?q=AI%20workshops");
    unmount();
    unmount();
    show({ q: "" });
    expect(screen.getByRole("heading", { level: 1, name: "Search MyOtherApp" })).toBeInTheDocument();
  });
});
