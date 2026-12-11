import { afterEach, describe, expect, it } from "vitest";
import { clearOfflineTickets, loadOfflineTicket, offlineCopy, saveOfflineTicket } from "./ticketoffline";

/* The ticket kept for offline use: only what the drawn ticket needs, only its own id, gone after the event and on sign-out. */
const NOW = Date.parse("2026-12-14T09:00:00+05:30");
const T = {
  ticket_id: "GH-0412",
  is_paid: true,
  user: { full_name: "Meera Iyer", email: "meera@example.com", phone: "+91 98765 43210" },
  event: { id: 501, name: "Gemini Hackathon", event_datetime: "2026-12-20T09:00:00+05:30", duration: 9, location_name: "Technopark", club: { secret: 1 } },
  transfer: { pending: { to_email: "x@y.z" } },
  online_join: { join_url: "https://meet.google.com/x" },
};

afterEach(() => localStorage.clear());

describe("the offline ticket", () => {
  it("keeps only what the drawn ticket shows", () => {
    const c = offlineCopy(T);
    expect(c.user).toEqual({ full_name: "Meera Iyer" });
    expect(c).not.toHaveProperty("transfer");
    expect(c).not.toHaveProperty("online_join");
    expect(c.event).not.toHaveProperty("club");
  });

  it("is read back by its own id, until two days after the event", () => {
    saveOfflineTicket("GH-0412", T, NOW);
    expect(loadOfflineTicket("GH-0412", NOW).ticket.ticket_id).toBe("GH-0412");
    expect(loadOfflineTicket("OTHER", NOW)).toBeNull();
    expect(loadOfflineTicket("GH-0412", Date.parse("2026-12-23T09:00:00+05:30"))).toBeNull();
    // A payload for another ticket is never kept under this id; a revoked one is never kept.
    saveOfflineTicket("NOPE", T, NOW);
    expect(loadOfflineTicket("NOPE", NOW)).toBeNull();
    saveOfflineTicket("GH-0413", { ...T, ticket_id: "GH-0413", ticket_revoked: true }, NOW);
    expect(loadOfflineTicket("GH-0413", NOW)).toBeNull();
  });

  it("is all gone on sign-out", () => {
    saveOfflineTicket("GH-0412", T, NOW);
    localStorage.setItem("moa.other", "1");
    clearOfflineTickets();
    expect(loadOfflineTicket("GH-0412", NOW)).toBeNull();
    expect(localStorage.getItem("moa.other")).toBe("1");
  });
});
