import { SitePage } from "@/components/discover/chrome";
import { SEARCH_CLUBS, SEARCH_EVENTS, SearchView, matchTopics, parseSearchExtras } from "@/components/discover/searchpage";
import { ANYWHERE } from "@/api/parse";
import { pageMetadata } from "@/seo/metadata";
import { getClubs, getEvents, getSearchExtras } from "@/server/discover";
import { getTopicsOrNull } from "@/server/topics";

/*
 * /search?q= (W9): events, clubs and topics for the words, everywhere.
 * Rendered per request (the words are the visitor's); never indexed, but
 * its links are followed. A list that can't be read is left out rather
 * than failing the page; so are the search extras (an older API has none).
 */
export const dynamic = "force-dynamic";

const words = (v) => String(Array.isArray(v) ? v[0] : v || "").trim().slice(0, 100);

export async function generateMetadata({ searchParams }) {
  const q = words((await searchParams)?.q);
  return pageMetadata({ title: q ? `Search: ${q}` : "Search", path: "/search", noindex: true, canonical: false });
}

export default async function Search({ searchParams }) {
  const q = words((await searchParams)?.q);
  const quiet = (p) => p.catch(() => null);
  const [events, clubs, tree, extras] = q
    ? await Promise.all([
        quiet(getEvents({ q }, { where: ANYWHERE, limit: SEARCH_EVENTS })),
        quiet(getClubs({ q }, { where: ANYWHERE, limit: SEARCH_CLUBS })),
        getTopicsOrNull(),
        quiet(getSearchExtras(q)),
      ])
    : [null, null, null, null];
  return (
    <SitePage>
      <SearchView q={q} events={events} clubs={clubs} topics={matchTopics(tree?.topics || [], q)} extras={parseSearchExtras(extras)} />
    </SitePage>
  );
}
