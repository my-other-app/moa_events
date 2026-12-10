import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { fullEvent, sparseEvent } from "@/test/eventFixture";

/*
 * The registration form for an event whose club reviews every registration
 * (registration approval). The form always says it understands that
 * (`accepts_approval: true`); the server answers with a registration under
 * review (`approval`) instead of a ticket, and nothing is paid. The API is
 * mocked; Razorpay is a fake that must never open; nothing leaves the test.
 */
vi.hoisted(() => {
  vi.stubEnv("NEXT_PUBLIC_RAZORPAY_KEY", "rzp_test_not_a_real_key");
});
vi.mock("@/api/events", () => ({ eventsApi: { fetchEvent: vi.fn(), fetchStoreCatalog: vi.fn(), registerForEvent: vi.fn() } }));
vi.mock("@/api/payments", () => ({ paymentsApi: { createPaymentOrder: vi.fn(), verifyPayment: vi.fn() } }));
vi.mock("@/utils/loadScript", () => ({ loadScript: vi.fn(() => Promise.resolve(true)) }));
vi.mock("@/api/ticketing", () => ({
  ticketingApi: { types: vi.fn(), checkCode: vi.fn(), joinWaitlist: vi.fn(), myWaitlist: vi.fn(), leaveWaitlist: vi.fn() },
}));
const get = vi.fn();
vi.mock("@/api/client", () => ({ default: { get, post: vi.fn(), delete: vi.fn(() => Promise.resolve({ data: {} })) } }));

const { eventsApi } = await import("@/api/events");
const { paymentsApi } = await import("@/api/payments");
const { ticketingApi } = await import("@/api/ticketing");
const { parseEventPage } = await import("@/api/discover");
const { AuthProvider } = await import("@/auth/AuthProvider");
const { forgetTicketing } = await import("./tickets.jsx");
const Register = (await import("./register.jsx")).default;
const { PROFILE, enableSignIn, resetAuth, signInAs } = await import("@/test/auth");

const paid = parseEventPage(fullEvent());
const free = parseEventPage(sparseEvent());
const reviewing = (page) => ({ ...page, event: { ...page.event, requires_approval: true } });

const TOKEN = "Rq7abcdefghijklmnopqrstuvwxyz012";
const CLAIM = "Cl4im-token-abcdefghijklmnop";
const APPROVAL = {
  approval: { id: "r1", status: "pending", submitted_at: "2026-10-26T10:15:00+05:30", token: TOKEN, status_url: `https://myotherapp.in/requests/${TOKEN}` },
  event_registration_id: null,
};
const TEE = { id: "tee", name: "Hack Night tee", description: null, photo_url: null, price: 450, left: null, variants: [{ id: "m", label: "M", left: 30 }] };
// Never said on an event that reviews registrations.
const OLD_WORDS = /request a place|confirms each place|your request|waiting list|send request/i;
// The API's REQUEST_DECLINED message (409), as it says it.
const DECLINED_SAID = "The organisers couldn't confirm your registration for this event, so you can't register again with this email.";

function show(page, { info = {}, items = [] } = {}) {
  eventsApi.fetchEvent.mockResolvedValue({ id: page.event.id, additional_details: [], reg_fee: page.event.fee, ...info });
  eventsApi.fetchStoreCatalog.mockResolvedValue({ enabled: items.length > 0, items });
  return render(
    <MemoryRouter initialEntries={[`/events/${page.event.slug}/register`]}>
      <AuthProvider>
        <Routes>
          <Route path="/events/:slug/register" element={<Register event={page.event} club={page.club} />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

const field = (re) => screen.getByLabelText(re);
const go = () => fireEvent.click(document.querySelector(".rg-go"));
const heading = (name) => screen.findByRole("heading", { level: 1, name });

/** The details step (Figma W11.2): signed out with sign-in on, through "Continue as guest" first (W11.1). */
async function toDetails() {
  await screen.findByRole("heading", { level: 1, name: /Your details|Sign in to register/ });
  const guest = screen.queryByRole("button", { name: "Continue as guest" });
  if (guest) {
    fireEvent.click(guest);
    await screen.findByRole("heading", { level: 1, name: /Your details/ });
  }
}

/** On to the step that registers: Pay for a paid ticket (W11.3); a free one registers from the details. */
async function toLast() {
  if (/Continue/.test(document.querySelector(".rg-go")?.textContent || "")) {
    fireEvent.click(document.querySelector(".rg-go"));
    await screen.findByRole("heading", { level: 1, name: /Pay|Confirm your ticket/ });
  }
}
const refuse = (status, message, error_code, errors = null) => Object.assign(new Error(message), { status, data: { message, errors, error_code } });

function fillDetails() {
  fireEvent.change(field(/^Full name/), { target: { value: "Asha Rao" } });
  fireEvent.change(field(/^Email/), { target: { value: "asha@example.org" } });
  fireEvent.change(field(/^Phone/), { target: { value: "98765 43210" } });
}

async function toReview(page, options) {
  show(page, options);
  await toDetails();
  fillDetails();
  await toLast();
}

beforeEach(() => {
  vi.clearAllMocks();
  resetAuth();
  forgetTicketing();
  sessionStorage.clear();
  localStorage.clear();
  window.scrollTo = vi.fn();
  window.Razorpay = vi.fn(function () {
    this.open = vi.fn();
  });
  ticketingApi.checkCode.mockImplementation(() => new Promise(() => {}));
  get.mockImplementation(async (url) => (url === "/api/v1/user/profile/me" ? { data: PROFILE } : { data: {} }));
});
afterEach(() => {
  delete window.Razorpay;
});
afterAll(() => {
  resetAuth();
  vi.unstubAllEnvs();
});

describe("a paid event whose club reviews every registration", () => {
  it("says so on the way, says Register, and pays nothing", async () => {
    eventsApi.registerForEvent.mockResolvedValue({ ...APPROVAL, auth_token: { access_token: "guest-a", refresh_token: "guest-r" } });
    show(paid, { info: { requires_approval: true }, items: [TEE] });
    await toDetails();
    expect(screen.getByText(/reviews every registration/, { selector: ".rg-lede" })).toHaveTextContent(
      "It takes a minute. Circuit Society reviews every registration and emails tickets to the people it confirms.",
    );
    // No add-ons and nothing to pay now when registrations are reviewed: Details registers (Figma W11: Details, then Done).
    expect(within(screen.getByRole("list", { name: "Registration steps" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Details", "Done"]);
    expect(screen.queryByRole("heading", { name: /Add to your ticket/ })).toBeNull();
    fillDetails();
    await toLast();
    expect(screen.queryByRole("radiogroup", { name: "How you'll pay" })).toBeNull();
    expect(screen.queryByText(/handled securely by Razorpay/)).toBeNull();
    expect(document.querySelector(".rg-bar-total")).toHaveTextContent("Price₹250");
    expect(screen.getByRole("button", { name: "Register" })).toBeInTheDocument();
    expect(document.querySelector(".rg-main")).not.toHaveTextContent(OLD_WORDS);

    go();
    expect(await heading("You’re registered!")).toBeInTheDocument();
    const [, payload] = eventsApi.registerForEvent.mock.calls[0];
    expect(payload).toEqual({ full_name: "Asha Rao", email: "asha@example.org", phone: "98765 43210", additional_details: {}, accepts_approval: true, follow_club: true });
    expect(paymentsApi.createPaymentOrder).not.toHaveBeenCalled();
    expect(window.Razorpay).not.toHaveBeenCalled();

    expect(screen.getByText(/If yours is confirmed, your ticket/)).toHaveTextContent(
      "Circuit Society reviews every registration. If yours is confirmed, your ticket will come by email.",
    );
    expect(screen.getByText(/check on your registration/)).toHaveTextContent("We’ve emailed you a link to check on your registration, at asha@example.org.");
    expect(screen.getByText(/Nothing has been charged/)).toHaveTextContent("Nothing has been charged. If yours is confirmed, we’ll email you a link to pay ₹250.");
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
    expect(screen.getByRole("link", { name: "Back to the event" })).toHaveAttribute("href", "/events/hack-night-04");
    expect(screen.getAllByText("asha@example.org").length).toBeGreaterThan(0);
    expect(document.querySelector(".rg-main")).not.toHaveTextContent(OLD_WORDS);
    // No ticket, no QR.
    expect(screen.queryByRole("region", { name: "Your ticket" })).toBeNull();
  });

  it("says it's registering while it does", async () => {
    eventsApi.registerForEvent.mockReturnValue(new Promise(() => {}));
    await toReview(reviewing(paid));
    go();
    expect(await screen.findByRole("button", { name: /Registering…/ })).toBeDisabled();
  });

  it("is still registered after a reload, and leaving the page forgets it", async () => {
    eventsApi.registerForEvent.mockResolvedValue(APPROVAL);
    await toReview(reviewing(paid));
    go();
    await heading("You’re registered!");
    expect(JSON.parse(sessionStorage.getItem("moa.register.done.123"))).toMatchObject({ kind: "request", request: { token: TOKEN } });
    cleanup();
    show(reviewing(paid));
    expect(await heading("You’re registered!")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
    cleanup();
    await waitFor(() => expect(sessionStorage.getItem("moa.register.done.123")).toBeNull());
  });

  it("goes by the event page's word when the form's own read doesn't say", async () => {
    await toReview(reviewing(paid));
    expect(screen.getByRole("button", { name: "Register" })).toBeInTheDocument();
  });

  it("goes by the form's own read over the event page's", async () => {
    await toReview(reviewing(paid), { info: { requires_approval: false } });
    expect(screen.getByRole("button", { name: "Pay ₹250 with UPI" })).toBeInTheDocument();
  });
});

describe("the form sent again for an address with a registration open", () => {
  it("signed out: the answer has no link, so it says the link was emailed again", async () => {
    eventsApi.registerForEvent.mockResolvedValue({ approval: { ...APPROVAL.approval, token: null, status_url: null }, event_registration_id: null });
    await toReview(reviewing(paid));
    go();
    expect(await heading("You’ve already registered")).toBeInTheDocument();
    expect(screen.getByText(/emailed the link to your registration/)).toHaveTextContent("We’ve emailed the link to your registration to asha@example.org again.");
    expect(screen.queryByText(/check on your registration/)).toBeNull();
    expect(screen.queryByRole("link", { name: "See your registration" })).toBeNull();
    expect(screen.getByRole("link", { name: "Back to the event" })).toHaveAttribute("href", "/events/hack-night-04");
  });

  it("one the club confirmed already says so", async () => {
    eventsApi.registerForEvent.mockResolvedValue({ approval: { ...APPROVAL.approval, status: "approved" }, event_registration_id: null });
    await toReview(reviewing(paid));
    go();
    expect(await heading("Your registration is confirmed")).toBeInTheDocument();
    expect(screen.getByText(/has confirmed it/)).toHaveTextContent("You registered for Hack Night 04 already, and Circuit Society has confirmed it.");
    expect(screen.queryByText(/Nothing has been charged/)).toBeNull();
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
  });
});

describe("signed in, with a registration open already", () => {
  beforeEach(() => {
    enableSignIn();
    signInAs();
  });

  it("under review: its page instead of the form", async () => {
    show(reviewing(paid), { info: { requires_approval: true, ticketing: { types: [], viewer_request: { id: "r1", status: "pending", token: TOKEN, status_url: null } } } });
    expect(await heading("Your registration is under review")).toBeInTheDocument();
    expect(screen.getByText(/If yours is confirmed/)).toHaveTextContent("Circuit Society reviews every registration. If yours is confirmed, your ticket will come by email.");
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
    expect(screen.queryByLabelText(/^Full name/)).toBeNull();
  });

  it("confirmed and not paid: pay now, on its page", async () => {
    show(reviewing(paid), { info: { requires_approval: true, ticketing: { types: [], viewer_request: { id: "r1", status: "approved", token: TOKEN, status_url: null } } } });
    expect(await heading("Your registration is confirmed")).toBeInTheDocument();
    expect(screen.getByText("Pay to get your ticket.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pay now" })).toHaveAttribute("href", `/requests/${TOKEN}`);
  });

  it("confirmed, with a pay link from the API: the amount, the time and the claim page", async () => {
    const viewer_request = { id: "r1", status: "approved", token: TOKEN, pay: { amount: 250, pay_by: "2026-10-27T10:15:00+05:30", claim_token: CLAIM } };
    show(reviewing(paid), { info: { requires_approval: true, ticketing: { types: [], viewer_request } } });
    expect(await heading("Your registration is confirmed")).toBeInTheDocument();
    expect(screen.getByText(/to get your ticket/)).toHaveTextContent("Pay ₹250 by Tue 27 Oct · 10:15 IST to get your ticket.");
    expect(screen.getByRole("link", { name: "Pay ₹250" })).toHaveAttribute("href", `/claim/${CLAIM}`);
  });

  it("a closed one leaves the form", async () => {
    show(reviewing(paid), { info: { requires_approval: true, ticketing: { types: [], viewer_request: { id: "r1", status: "declined", token: TOKEN } } } });
    expect(await heading(/Your details/)).toBeInTheDocument();
  });

  it("one open is what it says, whatever an earlier one says", async () => {
    show(reviewing(paid), {
      info: { requires_approval: true, ticketing: { types: [], viewer_request: { id: "r2", status: "pending", token: TOKEN }, viewer_last_request: lastRequest("declined") } },
    });
    expect(await heading("Your registration is under review")).toBeInTheDocument();
    expect(screen.queryByText(/wasn.t confirmed/)).toBeNull();
  });
});

/* GET /events/info's `ticketing.viewer_last_request`: none open, and how the last one ended. */
function lastRequest(status, over = {}) {
  return {
    id: "r1",
    status,
    token: TOKEN,
    status_url: `https://myotherapp.in/requests/${TOKEN}`,
    submitted_at: "2026-10-26T10:15:00+05:30",
    decided_at: status === "withdrawn" ? null : "2026-10-27T09:00:00+05:30",
    decline_note: null,
    closed_reason: null,
    can_register_again: status !== "declined",
    ...over,
  };
}
const withLast = (last) => ({ info: { requires_approval: true, ticketing: { types: [], viewer_request: null, viewer_last_request: last } } });
const earlierNote = () => document.querySelector(".rg-earlier");

describe("signed in, with an earlier registration and none open", () => {
  beforeEach(() => {
    enableSignIn();
    signInAs();
  });

  it("declined: not confirmed, the club's note, no registering again, and its page instead of the form", async () => {
    show(reviewing(paid), withLast(lastRequest("declined", { decline_note: "  We're full of returning members this time.  " })));
    expect(await heading("Your registration wasn't confirmed")).toBeInTheDocument();
    const main = document.querySelector(".rg-main");
    expect(main).toHaveTextContent("Circuit Society couldn't confirm your registration for this event.");
    expect(screen.getByText(/said:/).closest("p")).toHaveTextContent("Circuit Society said: We're full of returning members this time.");
    expect(main).toHaveTextContent("You can't register for this event again.");
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
    expect(screen.getByRole("link", { name: "Find other events" })).toHaveAttribute("href", "/events");
    expect(screen.queryByLabelText(/^Full name/)).toBeNull();
    expect(screen.queryByLabelText(/^Phone/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Register" })).toBeNull();
    expect(main).not.toHaveTextContent(OLD_WORDS);
    expect(eventsApi.registerForEvent).not.toHaveBeenCalled();
  });

  it("declined without a note: no note, the rest the same", async () => {
    show(reviewing(free), withLast(lastRequest("declined")));
    expect(await heading("Your registration wasn't confirmed")).toBeInTheDocument();
    expect(screen.queryByText(/said:/)).toBeNull();
    expect(document.querySelector(".rg-main")).toHaveTextContent("You can't register for this event again.");
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
  });

  it("declined, from an answer without its link: no link, still no form", async () => {
    show(reviewing(paid), withLast(lastRequest("declined", { token: null, status_url: null })));
    expect(await heading("Your registration wasn't confirmed")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "See your registration" })).toBeNull();
    expect(screen.getByRole("link", { name: "Find other events" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Phone/)).toBeNull();
  });

  it("withdrawn: says they cancelled, then the form, and registering goes through", async () => {
    eventsApi.registerForEvent.mockResolvedValue(APPROVAL);
    show(reviewing(paid), withLast(lastRequest("withdrawn")));
    expect(await heading(/Your details/)).toBeInTheDocument();
    expect(earlierNote()).toHaveTextContent("You cancelled your registration");
    expect(earlierNote()).toHaveTextContent("If you've changed your mind, you can register again.");
    expect(earlierNote()).not.toHaveTextContent(/can.t register/);
    fireEvent.change(field(/^Phone/), { target: { value: "98765 43210" } });
    await toLast();
    // Said on the first step, which (nothing to pay now) is also the one that registers.
    expect(earlierNote()).toHaveTextContent("You cancelled your registration");
    go();
    expect(await heading("You’re registered!")).toBeInTheDocument();
    expect(eventsApi.registerForEvent).toHaveBeenCalledTimes(1);
  });

  it("lapsed: expired because it wasn't paid in time, then the form", async () => {
    show(reviewing(paid), withLast(lastRequest("lapsed")));
    expect(await heading(/Your details/)).toBeInTheDocument();
    expect(earlierNote()).toHaveTextContent("Your registration expired: it wasn't paid in time");
    expect(earlierNote()).toHaveTextContent("You can register again.");
    expect(screen.getByLabelText(/^Phone/)).toBeInTheDocument();
  });

  it("closed because the event was cancelled: says so, and no form", async () => {
    show(reviewing(paid), withLast(lastRequest("closed", { closed_reason: "event_cancelled" })));
    expect(await heading("This registration is closed")).toBeInTheDocument();
    expect(document.querySelector(".rg-main")).toHaveTextContent("Hack Night 04 was cancelled.");
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
    expect(screen.queryByLabelText(/^Phone/)).toBeNull();
  });

  it("closed because the event ended first: says so, and no form", async () => {
    show(reviewing(paid), withLast(lastRequest("closed", { closed_reason: "event_ended" })));
    expect(await heading("This registration is closed")).toBeInTheDocument();
    expect(document.querySelector(".rg-main")).toHaveTextContent("Hack Night 04 ended before Circuit Society could confirm your registration.");
    expect(screen.queryByLabelText(/^Phone/)).toBeNull();
  });

  it("closed by a ticket got another way: a note, then the form", async () => {
    show(reviewing(paid), withLast(lastRequest("closed", { closed_reason: "registered_directly" })));
    expect(await heading(/Your details/)).toBeInTheDocument();
    expect(earlierNote()).toHaveTextContent("Your earlier registration is closed");
    expect(earlierNote()).toHaveTextContent("It closed when you got a ticket another way. You can register again.");
  });

  it("cancelled since, but declined for this event before (can_register_again: false): no form", async () => {
    show(reviewing(paid), withLast(lastRequest("withdrawn", { can_register_again: false })));
    expect(await heading("You cancelled your registration")).toBeInTheDocument();
    const main = document.querySelector(".rg-main");
    expect(main).toHaveTextContent("Circuit Society couldn't confirm an earlier registration of yours for this event.");
    expect(main).toHaveTextContent("You can't register for this event again.");
    expect(screen.getByRole("link", { name: "See your registration" })).toHaveAttribute("href", `/requests/${TOKEN}`);
    expect(screen.queryByLabelText(/^Phone/)).toBeNull();
  });

  it("an older server (no viewer_last_request): the form, and its REQUEST_DECLINED in the server's words", async () => {
    eventsApi.registerForEvent.mockRejectedValue(refuse(409, DECLINED_SAID, "REQUEST_DECLINED"));
    show(reviewing(paid), { info: { requires_approval: true, ticketing: { types: [], viewer_request: null } } });
    expect(await heading(/Your details/)).toBeInTheDocument();
    expect(earlierNote()).toBeNull();
    fireEvent.change(field(/^Phone/), { target: { value: "98765 43210" } });
    await toLast();
    go();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("You can't register again");
    expect(alert).toHaveTextContent(DECLINED_SAID);
    expect(alert).not.toHaveTextContent(/We couldn.t register you|Something broke/);
  });

  it("signed out, nothing earlier is read: the form", async () => {
    resetAuth();
    show(reviewing(paid), withLast(lastRequest("declined")));
    expect(await heading(/Your details/)).toBeInTheDocument();
    expect(screen.queryByText(/wasn.t confirmed/)).toBeNull();
  });
});

describe("a free event whose club reviews every registration", () => {
  it("registers, and the ticket follows by email if it is confirmed", async () => {
    eventsApi.registerForEvent.mockResolvedValue(APPROVAL);
    await toReview(reviewing(free));
    // Said on the details step that registers (Figma W11.2 has no review page).
    expect(screen.getByText(/reviews every registration/, { selector: ".rg-lede" })).toHaveTextContent(
      "It takes a minute. Yasya reviews every registration and emails tickets to the people it confirms.",
    );
    expect(screen.queryByText(/You pay only/)).toBeNull();
    expect(document.querySelector(".rg-bar-total")).toHaveTextContent("PriceFree");
    go();
    expect(await heading("You’re registered!")).toBeInTheDocument();
    expect(screen.queryByText(/Nothing has been charged/)).toBeNull();
  });

  it("signed in, says it's in My tickets too, under Under review", async () => {
    enableSignIn();
    signInAs();
    eventsApi.registerForEvent.mockResolvedValue(APPROVAL);
    show(reviewing(free));
    await toDetails();
    fireEvent.change(field(/^Phone/), { target: { value: "98765 43210" } });
    await toLast();
    go();
    expect(await heading("You’re registered!")).toBeInTheDocument();
    expect(screen.getByText(/too, under/)).toHaveTextContent("It’s in My tickets too, under “Under review”.");
    // The page's own link (the header has one too, signed in).
    expect(screen.getAllByRole("link", { name: "My tickets" }).find((l) => !l.closest("header"))).toHaveAttribute("href", "/me/tickets");
  });
});

describe("the club's refusals", () => {
  it("one declined before is said plainly, in the server's words, with the way back", async () => {
    eventsApi.registerForEvent.mockRejectedValue(refuse(409, DECLINED_SAID, "REQUEST_DECLINED"));
    await toReview(reviewing(paid));
    go();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("You can't register again");
    expect(alert).toHaveTextContent(DECLINED_SAID);
    expect(alert).not.toHaveTextContent(/We couldn.t register you|Try again/);
    expect(within(alert).getByRole("link", { name: "Back to the event" })).toHaveAttribute("href", "/events/hack-night-04");
    expect(screen.queryByText("You're already registered")).toBeNull();
  });

  it("APPROVAL_REQUIRED (never expected from this form) asks for a reload", async () => {
    eventsApi.registerForEvent.mockRejectedValue(refuse(409, "This event reviews every registration.", "APPROVAL_REQUIRED"));
    await toReview(paid);
    go();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This event reviews registrations now");
    expect(alert).toHaveTextContent("Reload this page and register again.");
    expect(within(alert).getByRole("button", { name: "Reload the page" })).toBeInTheDocument();
    expect(paymentsApi.createPaymentOrder).not.toHaveBeenCalled();
  });
});

describe("add-ons sent after the club turned reviewing on", () => {
  it("ADD_ONS_NOT_ALLOWED: the add-ons come off, and registering again sends none", async () => {
    eventsApi.registerForEvent.mockRejectedValueOnce(refuse(422, "Add-ons can't be picked when registrations are reviewed.", "ADD_ONS_NOT_ALLOWED")).mockResolvedValueOnce(APPROVAL);
    show(paid, { items: [TEE] });
    await toDetails();
    fillDetails();
    go();
    await heading(/Add to your ticket/);
    fireEvent.click(screen.getByRole("radio", { name: /^M/ }));
    await toLast();
    expect(screen.getByRole("button", { name: "Pay ₹700 with UPI" })).toBeInTheDocument();
    go();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This event reviews registrations now");
    expect(alert).toHaveTextContent("Add-ons can't be picked when registrations are reviewed, so they've been removed. Check your details and register again.");
    expect(within(alert).queryByRole("button", { name: "Reload the page" })).toBeNull();
    // The form is the reviewing event's now: no add-ons step, the ticket's price only, and Register.
    const steps = within(screen.getByRole("list", { name: "Registration steps" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(steps).toHaveLength(2);
    expect(steps.join(" ")).not.toMatch(/Add-ons/);
    expect(document.querySelector(".rg-bar-total")).toHaveTextContent("Price₹250");
    expect(screen.getByRole("button", { name: "Register" })).toBeInTheDocument();
    expect(eventsApi.registerForEvent.mock.calls[0][1].store).toEqual([{ item_id: "tee", variant_id: "m", qty: 1 }]);
    go();
    expect(await heading("You’re registered!")).toBeInTheDocument();
    expect(eventsApi.registerForEvent.mock.calls[1][1]).not.toHaveProperty("store");
    expect(paymentsApi.createPaymentOrder).not.toHaveBeenCalled();
  });
});

describe("an event without the setting", () => {
  it("is the form it always was, saying only that it understands reviewed registrations", async () => {
    eventsApi.registerForEvent.mockResolvedValue({ ticket_id: "MOA1", pay_amount: 0, full_name: "Asha Rao", email: "asha@example.org" });
    await toReview(free);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your details");
    expect(screen.getByRole("button", { name: "Register" })).toBeInTheDocument();
    expect(screen.queryByText(/reviews every registration/)).toBeNull();
    expect(document.querySelector(".rg-bar-total")).toHaveTextContent("TotalFree");
    go();
    expect(await heading(/You.re in/)).toBeInTheDocument();
    expect(eventsApi.registerForEvent.mock.calls[0][1].accepts_approval).toBe(true);
  });

  it("still shows the registration under review when the server answers with one (the club turned it on meanwhile)", async () => {
    eventsApi.registerForEvent.mockResolvedValue(APPROVAL);
    await toReview(paid);
    expect(screen.getByRole("button", { name: "Pay ₹250 with UPI" })).toBeInTheDocument();
    go();
    expect(await heading("You’re registered!")).toBeInTheDocument();
    expect(paymentsApi.createPaymentOrder).not.toHaveBeenCalled();
  });

  it("registers and pays as before when the club turned it off meanwhile", async () => {
    eventsApi.registerForEvent.mockResolvedValue({ ticket_id: "MOA2", pay_amount: 250, event_registration_id: "r2", full_name: "Asha Rao", email: "asha@example.org" });
    paymentsApi.createPaymentOrder.mockResolvedValue({ amount: 25000, razorpay_order_id: "order_2" });
    await toReview(reviewing(paid));
    go();
    await waitFor(() => expect(window.Razorpay).toHaveBeenCalledTimes(1));
    expect(paymentsApi.createPaymentOrder).toHaveBeenCalledWith("123", "r2");
  });
});
