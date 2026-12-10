import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";

const get = vi.fn();
const del = vi.fn(() => Promise.resolve({ data: {} }));
vi.mock("@/api/client", () => ({ default: { get, post: vi.fn(), delete: del } }));

const { AuthProvider } = await import("@/auth/AuthProvider");
const { SiteHeader } = await import("./chrome.jsx");
const { PROFILE, enableSignIn, resetAuth, signInAs, stubGoogle } = await import("@/test/auth");

function Where() {
  const l = useLocation();
  return <output data-testid="where">{l.pathname}</output>;
}

const show = () =>
  render(
    <MemoryRouter initialEntries={["/events"]}>
      <AuthProvider>
        <SiteHeader />
        <Where />
      </AuthProvider>
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  resetAuth();
  window.scrollTo = vi.fn();
  get.mockImplementation(async (url) => (url === "/api/v1/user/profile/me" ? { data: PROFILE } : { data: {} }));
});
afterAll(() => {
  resetAuth();
  vi.unstubAllEnvs();
});

describe("the header, signing in", () => {
  it("has no sign-in at all when the build has no Google client id", () => {
    show();
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Your account/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Get the app" })).toBeInTheDocument();
  });

  it("signed out: a quiet Sign in next to Get the app, which opens the sign-in sheet", async () => {
    enableSignIn();
    stubGoogle();
    show();
    const signIn = screen.getByRole("button", { name: "Sign in" });
    // Beside "Get the app", before it.
    expect(signIn.compareDocumentPosition(screen.getByRole("button", { name: "Get the app" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(signIn);
    const sheet = await screen.findByRole("dialog", { name: "Sign in" });
    expect(within(sheet).getByText("Your tickets in one place, on the web and in the app.")).toBeInTheDocument();
    expect(await within(sheet).findByRole("button", { name: "Sign in with Google" })).toBeInTheDocument();
    // Organisers are pointed to their own sign-in (W0.3).
    expect(within(sheet).getByRole("link", { name: /Running a club\? Sign in to the club dashboard/ })).toHaveAttribute("href", "https://club-dashboard.myotherapp.in/login");
    fireEvent.click(within(sheet).getByRole("button", { name: "Not now" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("signed in: the avatar with a menu — My tickets, Following, Sign out", async () => {
    enableSignIn();
    stubGoogle();
    signInAs();
    show();
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
    const avatar = screen.getByRole("button", { name: "Your account, Asha Rao" });
    expect(avatar).toHaveAttribute("aria-expanded", "false");
    expect(within(avatar).getByText("AR")).toBeInTheDocument();

    fireEvent.click(avatar);
    expect(avatar).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("asha@example.org")).toBeInTheDocument();
    // Signed in, My tickets is in the header's corner (Figma W12) and in the menu.
    expect(screen.getAllByRole("link", { name: "My tickets" })).toHaveLength(2);
    for (const l of screen.getAllByRole("link", { name: "My tickets" })) expect(l).toHaveAttribute("href", "/me/tickets");
    expect(screen.queryByRole("button", { name: "Get the app" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Following" })).toHaveAttribute("href", "/me/following");

    // Escape closes it and hands focus back.
    fireEvent.keyDown(document, { key: "Escape" });
    expect(avatar).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(avatar);

    fireEvent.click(avatar);
    fireEvent.click(screen.getAllByRole("link", { name: "My tickets" }).at(-1));
    expect(screen.getByTestId("where").textContent).toBe("/me/tickets");
    expect(screen.queryByRole("link", { name: "Following" })).toBeNull();

    fireEvent.click(avatar);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(localStorage.getItem("moa.session")).toBeNull();
  });

  it("shows the person's photo when the account has one", () => {
    enableSignIn();
    signInAs({ profile: { ...PROFILE, profile: { ...PROFILE.profile, profile_pic: { thumbnail: "https://cdn.example/asha-t.jpg" } } } });
    show();
    const img = screen.getByRole("button", { name: "Your account, Asha Rao" }).querySelector("img");
    expect(img).toHaveAttribute("src", "https://cdn.example/asha-t.jpg");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
  });
});

describe("the header, menus and theme (Figma W0.1)", () => {
  afterAll(() => {
    delete document.documentElement.dataset.theme;
    localStorage.clear();
  });

  it("Events opens a menu of ways in (kind, city), closed again by Escape", () => {
    show();
    const events = screen.getByRole("button", { name: "Events" });
    expect(events).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(events);
    expect(events).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Online" })).toHaveAttribute("href", "/events?type=online");
    expect(screen.getByRole("link", { name: "Kochi" })).toHaveAttribute("href", "/events/in/kochi");
    expect(screen.getByRole("link", { name: /All events/ })).toHaveAttribute("href", "/events");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(events).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(events);
  });

  it("the menu button opens the phone sheet, with the app and dark mode", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    const sheet = screen.getByRole("dialog", { name: "Menu" });
    expect(within(sheet).getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
    expect(within(sheet).getByRole("button", { name: "Get the app" })).toBeInTheDocument();
    // One "Get the app" while the sheet is open.
    expect(screen.getAllByRole("button", { name: "Get the app" })).toHaveLength(1);
    fireEvent.click(within(sheet).getByRole("switch", { name: "Dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog", { name: "Menu" })).toBeNull();
  });

  it("the moon switches the page to dark and keeps it", () => {
    delete document.documentElement.dataset.theme;
    show();
    fireEvent.click(screen.getByRole("button", { name: "Use dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("moa.theme")).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Use light mode" }));
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

describe("the header search's suggestions (W0.2a)", () => {
  it("suggests events, city pages and clubs as you type; arrows move, Enter opens, Escape closes", async () => {
    get.mockImplementation(async (url) => {
      if (url === "/api/v1/discover/events") return { data: { items: [{ id: 5, slug: "kochi-hack", name: "Kochi Hack Night", starts_at: "2026-12-20T13:30:00Z", status: "upcoming" }], total: 1 } };
      if (url === "/api/v1/discover/clubs") return { data: { items: [{ id: 2, slug: "kochi-devs", name: "Kochi Devs", location_name: "Kochi" }], total: 1 } };
      return { data: {} };
    });
    show();
    const box = screen.getByRole("combobox", { name: "Search events, clubs and topics" });
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "k" } });
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.change(box, { target: { value: "koc" } });
    const list = await screen.findByRole("listbox", { name: "Suggestions" });
    expect(within(list).getAllByRole("option").map((o) => o.querySelector("span").textContent)).toEqual(["Kochi Hack Night", "Events in Kochi", "Kochi Devs"]);
    expect(get).toHaveBeenCalledWith("/api/v1/discover/events", expect.objectContaining({ params: expect.objectContaining({ q: "koc" }) }));

    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(box).toHaveAttribute("aria-activedescendant", within(list).getAllByRole("option")[1].id);
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/events/in/kochi"));
    expect(screen.queryByRole("listbox")).toBeNull();

    fireEvent.change(box, { target: { value: "kochi" } });
    await screen.findByRole("listbox");
    fireEvent.keyDown(box, { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    // Enter with nothing chosen shows every result.
    fireEvent.submit(box.closest("form"));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/search"));
  });
});
