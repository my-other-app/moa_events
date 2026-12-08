import { parseEventPage, parseHome } from "@/api/parse";
import { HomeView } from "@/components/discover/homepage";
import { SitePage } from "@/components/discover/chrome";
import { EventView } from "@/components/discover/eventpage";
import { geminiHackathon } from "./eventFixtures";
import { HOME, HOME_CITIES } from "./homeFixtures";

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
  "w10-01": eventPage(geminiHackathon()),
};
