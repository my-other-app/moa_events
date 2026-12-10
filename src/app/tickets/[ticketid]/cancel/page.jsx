import { notFound } from "next/navigation";
import TicketCancel from "@/components/ticketcancel";
import { pageMetadata } from "@/seo/metadata";
import { isKey } from "@/server/flows";

/* The signed-in holder's "Cancel my ticket" (Figma W12.2), from the ticket page; the email's link stays /tickets/cancel?t=. */
export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({ title: "Cancel your ticket", description: "Can't come? Give your ticket back.", path: null, noindex: true }),
  referrer: "no-referrer",
};

export default async function TicketCancelMinePage({ params }) {
  const { ticketid } = await params;
  if (!isKey(ticketid)) notFound();
  return <TicketCancel mine={ticketid} />;
}
