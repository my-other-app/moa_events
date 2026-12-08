import { SitePage } from "@/components/discover/chrome";
import { LegalPage } from "@/components/discover/legalpage";
import { LEGAL } from "@/content/legal";
import { pageMetadata } from "@/seo/metadata";

/* Refunds (owner Q11, 9 Dec; a draft for owner review). SERVER-RENDERED and static: its words are @/content/legal's. */
export const metadata = pageMetadata({ title: LEGAL.refunds.title, description: LEGAL.refunds.description, path: LEGAL.refunds.path });

export default function Refunds() {
  return (
    <SitePage>
      <LegalPage doc={LEGAL.refunds} />
    </SitePage>
  );
}
