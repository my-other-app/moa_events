import { IBM_Plex_Mono } from "next/font/google";
import { notFound, permanentRedirect } from "next/navigation";
import { SitePage } from "@/components/discover/chrome";
import { EventView } from "@/components/discover/eventpage";
import { isDemoEventPage, unlessDemo } from "@/seo/demo";
import { eventMetadata } from "@/seo/metadata";
import { JsonLd } from "@/seo/JsonLd.jsx";
import { stableEventPage } from "@/seo/stabilize";
import { eventStructuredData } from "@/seo/structured";
import { eventPagePath } from "@/seo/urls";
import { getEventPage } from "@/server/discover";
import { preconnectMedia } from "@/server/hints";
import { getShareRow } from "@/server/share";

/*
 * /events/{slug}: an event's page. SERVER-RENDERED, statically regenerated
 * (ISR): made on its first visit, served from the cache, made again at most
 * once a minute. The whole event is in the HTML (title, club, when and
 * where, price and seats, the description, speakers, agenda, team, more
 * events, the attendees' share row), with its Event and BreadcrumbList
 * structured data; only the islands (share, calendar, the live strip,
 * section tabs, "Read more", Copy link) run in the browser.
 *
 * One address per event: an old slug answers with a 308 here; an id
 * (/events/123) goes to the old-address page by a rewrite (next.config),
 * which keeps the query. Not public → the 404 page. API down → error.jsx.
 * A made-up demo club's event says noindex, follow (src/seo/demo.js).
 */
export const revalidate = 60;

/* The agenda's times are set in IBM Plex Mono (the redesign's App/Mono); loaded on this page only. */
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: "500", display: "swap", variable: "--font-plex-mono" });
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const page = await getEventPage(slug);
  if (!page) return { title: "Event not found", robots: { index: false, follow: true } };
  return unlessDemo(eventMetadata(page), isDemoEventPage(page));
}

export default async function EventRoute({ params }) {
  const { slug } = await params;
  const page = await getEventPage(slug);
  if (!page) notFound();
  if (page.event.slug && page.event.slug !== slug) permanentRedirect(eventPagePath(page.event));
  // The poster is the largest paint: connect to where it is served from before the redirect says so.
  preconnectMedia(page.event.poster, page.club?.logo, ...page.speakers.map((s) => s.photo));
  // The attendees' share row: null (no row) for an API without it, or anything that goes wrong reading it.
  const shareRow = page.event.status === "cancelled" ? null : await getShareRow(page.event.id, page.event.slug || null);
  return (
    <SitePage>
      <JsonLd data={eventStructuredData(page)} />
      <div className={plexMono.variable} style={{ display: "contents" }}>
        <EventView page={stableEventPage(page)} shareRow={shareRow} />
      </div>
    </SitePage>
  );
}
