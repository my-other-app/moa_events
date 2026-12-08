import { parseEventPage } from "@/api/parse";
import { SitePage } from "@/components/discover/chrome";
import { EventView } from "@/components/discover/eventpage";
import { geminiHackathon } from "./eventFixtures";

/** name → the page it renders (dev only; see app/dev-preview). */
const eventPage = (raw) => () => (
  <SitePage>
    <EventView page={parseEventPage(raw)} shareRow={null} />
  </SitePage>
);

export const PREVIEWS = {
  "w10-01": eventPage(geminiHackathon()),
};
