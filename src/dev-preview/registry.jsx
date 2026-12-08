import { parseEventPage, parseEventsPage, parseHome } from "@/api/parse";
import { EventsView } from "@/components/discover/eventspage";
import { eventsHead, eventsPageState } from "@/seo/listings";
import { HomeView } from "@/components/discover/homepage";
import { SitePage } from "@/components/discover/chrome";
import { EventView } from "@/components/discover/eventpage";
import { geminiHackathon } from "./eventFixtures";
import { HOME, HOME_CITIES } from "./homeFixtures";
import { EVENTS_PAGE } from "./listFixtures";

/** name → the page it renders (dev only; see app/dev-preview). */
const eventPage = (raw) => () => (
  <SitePage>
    <EventView page={parseEventPage(raw)} shareRow={null} />
  </SitePage>
);

export const PREVIEWS = {
  "w1-1": () => (
    <SitePage>
      <HomeView data={parseHome(HOME)} cities={HOME_CITIES} />
    </SitePage>
  ),
  "w2-1": () => {
    const state = eventsPageState(new URLSearchParams(""));
    return (
      <SitePage>
        <EventsView state={state} page={parseEventsPage(EVENTS_PAGE)} heading={eventsHead(state, {}).heading} />
      </SitePage>
    );
  },
  "w10-01": eventPage(geminiHackathon()),
};
