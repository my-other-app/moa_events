import { apiFailure } from "./ticketing";
import { formatDate, formatTime } from "./format";

/** An invite's token: `{transfer uuid hex}.{signature}` (backend batch 14 token_for). */
export const isTransferToken = (v) => /^[0-9a-f]{32}\.[A-Za-z0-9_-]{8,128}$/.test(String(v ?? ""));

const when = (iso) => {
  const d = iso ? formatDate(iso) : "";
  const t = iso ? formatTime(iso) : "";
  return d ? `${d}${t ? ` · ${t} IST` : ""}` : null;
};

/**
 * Why a ticket can't be transferred (the API's `refusal`, or a 409's
 * `errors.reason`), in words. The owner's rules (10 Dec): once only, by
 * email; the club can switch it off; the cutoff is final; speaker and staff
 * tickets stay with them.
 */
export function transferRefusal(reason, { cutoffAt = null } = {}) {
  switch (reason) {
    case "already_transferred":
      return "This ticket has already been transferred once, and a ticket can move only once.";
    case "cutoff": {
      const at = when(cutoffAt);
      return at ? `Transfers for this event closed on ${at}.` : "Transfers for this event have closed.";
    }
    case "role":
      return "Speaker and staff tickets can’t be transferred.";
    case "not_allowed":
      return "The club doesn’t allow transfers for this event.";
    case "checked_in":
      return "This ticket has been used at the door.";
    case "started":
      return "The event has started.";
    case "cancelled":
      return "This ticket was cancelled.";
    case "pending_payment":
      return "This ticket isn’t paid for yet. Pay for it first, then you can transfer it.";
    case "transfer_pending":
      return "This ticket is already on its way to someone else.";
    default:
      return "This ticket can’t be transferred.";
  }
}

/** A failed offer: {field: "email" | null, message} or {reason} for a refusal that ends the form. */
export function describeTransferError(error) {
  const f = apiFailure(error);
  if (f.status === 429) return { field: null, message: "Too many tries. Wait a minute, then try again." };
  if (f.network) return { field: null, message: "We couldn’t reach MyOtherApp. Check your connection and try again." };
  if (f.code === "SAME_HOLDER") return { field: "email", message: "That’s your own address. Enter theirs." };
  if (f.code === "CLUB_EMAIL") return { field: "email", message: "That address belongs to a club account. Use their own address." };
  if (f.code === "RECIPIENT_REGISTERED") return { field: "email", message: "They already have a ticket for this event." };
  if (f.code === "TOO_MANY_TRANSFERS") return { field: null, message: "This ticket has been offered too many times. Write to the organiser if you still need to pass it on." };
  if (f.status === 422) return { field: "email", message: "Enter their email address, like name@example.com." };
  const reason = typeof f.errors?.reason === "string" ? f.errors.reason : null;
  if (f.status === 409 && reason) return { reason };
  if (f.status === 401 || f.status === 403 || f.status === 404) return { reason: "forbidden" };
  return { field: null, message: f.message || "Something went wrong. Try again." };
}

/** An invite's own state, in words, when it can't be accepted. */
export function inviteRefusal(reason) {
  switch (reason) {
    case "cancelled":
      return { title: "This transfer was taken back", text: "The person who sent it cancelled it. Ask them if they meant to." };
    case "expired":
      return { title: "This transfer has expired", text: "Transfers wait 72 hours, or until the event’s cutoff. Ask them to send it again if there’s still time." };
    case "accepted":
      return { title: "This ticket has been accepted", text: "It’s in its new holder’s name. If that’s you, find it in My tickets." };
    case "invalid":
      return { title: "This link doesn’t work", text: "Check that you opened the whole link from the email." };
    default:
      return { title: "This ticket can’t be accepted", text: transferRefusal(reason) };
  }
}
