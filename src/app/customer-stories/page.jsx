import { SitePage } from "@/components/discover/chrome";
import { PlaceholderPage } from "@/components/discover/placeholderpage";
import { PLACEHOLDERS } from "@/content/placeholders";
import { pageMetadata } from "@/seo/metadata";

/* A footer link's placeholder for the owner to fill (Q19, 9 Dec); out of search until then. */
const doc = PLACEHOLDERS.customerStories;
export const metadata = pageMetadata({ title: doc.title, description: doc.lede, path: doc.path, noindex: true });

export default function CustomerStoriesPage() {
  return (
    <SitePage>
      <PlaceholderPage doc={doc} />
    </SitePage>
  );
}
