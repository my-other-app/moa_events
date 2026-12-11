import apiClient from "./client";
import { parseReferral } from "@/utils/poster";
import { deviceId } from "@/utils/ref";

/**
 * Referrals (owner Q52; backend docs/scale/BATCH24_REFERRALS.md), read as optional until the backend lands:
 *
 *   GET /referrals/tickets/{ticket}   the holder's link and the programme (W12.4): with the poster link's key
 *                                     (`s`, nothing else goes along) or the token that opens the ticket
 *   GET /me/wallet                    the signed-in person's ticket credit, per club (spent at checkout)
 *
 * Neither ever throws: an API without referrals, no connection, or a browser that may not read the ticket
 * answers null, and the pages say nothing about referrals or credit.
 */

const at = (v) => encodeURIComponent(String(v));
// The holder's browser id goes along (BATCH24: a friend registering from the holder's own device isn't counted).
const withKey = (s) => {
  const device = deviceId();
  const params = { ...(s ? { s } : {}), ...(device ? { device_id: device } : {}) };
  return s ? { params, skipAuth: true } : Object.keys(params).length ? { params } : undefined;
};

/** The wallet's balance at one club, in paise (0 when none): `GET /me/wallet` → `by_club[].balance_paise`. */
export function walletAt(wallet, clubId) {
  const list = Array.isArray(wallet?.by_club) ? wallet.by_club : [];
  const hit = list.find((c) => c && c.club && clubId !== null && clubId !== undefined && String(c.club.id) === String(clubId));
  const paise = hit && Number.isInteger(hit.balance_paise) ? hit.balance_paise : 0;
  return paise > 0 ? paise : 0;
}

export const referralsApi = {
  forTicket: (ticket, s = "") =>
    apiClient.get(`/api/v1/referrals/tickets/${at(ticket)}`, withKey(s)).then(
      (r) => parseReferral(r?.data),
      () => null,
    ),

  wallet: () =>
    apiClient.get("/api/v1/me/wallet").then(
      (r) => (r?.data && typeof r.data === "object" ? r.data : null),
      () => null,
    ),
};
