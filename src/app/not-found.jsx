import NotFound from "@/components/notfound";
import { SitePage } from "@/components/discover/chrome";

/* Anything no route answers (and every notFound()): the W0.4a page, in the site's frame. */
export const metadata = { title: "Page not found", robots: { index: false, follow: true } };

export default function NotFoundPage() {
  return (
    <SitePage>
      <NotFound />
    </SitePage>
  );
}
