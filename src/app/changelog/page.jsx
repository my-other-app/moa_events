import { SitePage } from "@/components/discover/chrome";
import { PlaceholderPage } from "@/components/discover/placeholderpage";
import { PLACEHOLDERS } from "@/content/placeholders";
import { pageMetadata } from "@/seo/metadata";

/* Changelog: a placeholder for the owner to fill (Q11, 9 Dec); out of search until then. */
const doc = PLACEHOLDERS.changelog;
export const metadata = pageMetadata({ title: doc.title, description: doc.lede, path: doc.path, noindex: true });

export default function ChangelogPage() {
  return (
    <SitePage>
      <PlaceholderPage doc={doc} />
    </SitePage>
  );
}
