import { notFound } from "next/navigation";
import TicketTransfer from "@/components/tickettransfer";
import { pageMetadata } from "@/seo/metadata";
import { isKey, queryValue } from "@/server/flows";

/* Figma W12.3: the holder gives the ticket to someone (backend batch 14). Never indexed; no referrer. */
export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({ title: "Transfer your ticket", description: "Give your ticket to someone.", path: null, noindex: true }),
  referrer: "no-referrer",
};

export default async function TicketTransferPage({ params, searchParams }) {
  const { ticketid } = await params;
  if (!isKey(ticketid)) notFound();
  const query = (await searchParams) || {};
  const s = queryValue(query.s).trim().slice(0, 80);
  return <TicketTransfer ticketid={ticketid} s={/^[A-Za-z0-9_-]+$/.test(s) ? s : ""} />;
}
