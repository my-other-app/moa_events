import TransferAccept from "@/components/transferaccept";
import { pageMetadata } from "@/seo/metadata";
import { queryValue } from "@/server/flows";
import { isTransferToken } from "@/utils/tickettransfer";

/* /tickets/transfer?t=…: accepting a ticket someone passed on (backend batch 14's invite email). */
export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({ title: "A ticket for you", description: "Someone passed their ticket on to you.", path: null, noindex: true }),
  referrer: "no-referrer",
};

export default async function TransferAcceptPage({ searchParams }) {
  const query = (await searchParams) || {};
  const t = queryValue(query.t).trim();
  return <TransferAccept token={isTransferToken(t) ? t : null} />;
}
