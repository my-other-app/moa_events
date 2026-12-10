import apiClient from "./client";
import { apiFailure } from "@/utils/ticketing";

/**
 * Ticket transfer (backend batch 14, app/api/ticket_transfer). The holder,
 * signed in by the ticket's code (`/mine/{code}`) or by the ticket's own
 * emailed link (`/ticket/{code}?s=`, no sign-in); the recipient by the
 * invite's token (`/accept/{token}`, signed in or not). Throws apiFailure()'s shape.
 */
const at = (v) => encodeURIComponent(String(v));
const fail = (error) => {
  throw apiFailure(error);
};
const holder = (code, s) => (s ? { url: `/api/v1/tickets/transfer/ticket/${at(code)}`, opts: { params: { s }, skipAuth: true } } : { url: `/api/v1/tickets/transfer/mine/${at(code)}`, opts: {} });

export const ticketTransferApi = {
  /** {can_transfer, refusal, enabled, cutoff_at, pending, transferred_at, received_by_transfer}. */
  state: (code, s = "") => {
    const h = holder(code, s);
    return apiClient.get(h.url, h.opts).then((r) => r.data || {}, fail);
  },
  /** Offers it: {transfer, created}. `clientRef` makes a retry the same offer. */
  start: (code, { toEmail, toName = "", clientRef = null }, s = "") => {
    const h = holder(code, s);
    const body = { to_email: toEmail, ...(toName ? { to_name: toName } : {}), ...(clientRef ? { client_ref: clientRef } : {}) };
    return apiClient.post(h.url, body, h.opts).then((r) => r.data || {}, fail);
  },
  /** Takes a pending offer back: {cancelled}. */
  cancel: (code, s = "") => {
    const h = holder(code, s);
    return apiClient.delete(h.url, h.opts).then((r) => r.data || {}, fail);
  },
  /** The invite: {status, acceptable, reason, event, from_name, to_email, to_name, ticket_type, expires_at, questions, answers_required, signed_in_as}. */
  preview: (token) => apiClient.get(`/api/v1/tickets/transfer/accept/${at(token)}`).then((r) => r.data || {}, fail),
  /** Accepts: {accepted, ticket_id, registration_id, auth_token?}. */
  accept: (token, { fullName, phone = "", answers = null, asGuest = false }) =>
    apiClient
      .post(`/api/v1/tickets/transfer/accept/${at(token)}`, {
        full_name: fullName,
        ...(phone ? { phone } : {}),
        ...(answers ? { additional_details: answers } : {}),
        ...(asGuest ? { as_guest: true } : {}),
      })
      .then((r) => r.data || {}, fail),
};
