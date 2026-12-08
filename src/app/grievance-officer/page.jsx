import { SitePage } from "@/components/discover/chrome";
import { LegalPage } from "@/components/discover/legalpage";
import { LEGAL } from "@/content/legal";
import { pageMetadata } from "@/seo/metadata";

/* Grievance (owner Q11, 9 Dec; a draft for owner review). SERVER-RENDERED and static: its words are @/content/legal's. */
export const metadata = pageMetadata({ title: LEGAL.grievance.title, description: LEGAL.grievance.description, path: LEGAL.grievance.path });

export default function Grievance() {
  return (
    <SitePage>
      <LegalPage doc={LEGAL.grievance} />
    </SitePage>
  );
}
