/**
 * Lane B previews (docs/WEBSITE_PIXEL_LANE_B.md): W5 topics, W6 clubs, W7.2 speaker, W9 search,
 * each with the frame's own sample copy.
 */
import { parseEventsPage, parseClubsPage } from "@/api/parse";
import { SitePage } from "@/components/discover/chrome";
import { SearchView, parseSearchExtras } from "@/components/discover/searchpage";
import { SpeakerView } from "@/components/speakers/speakerpage";
import { parseSpeakerPage } from "@/utils/speakers";
import { CARD_POSTER } from "./eventFixtures";

const GDG = { id: 7, name: "GDG Cloud Trivandrum", slug: "gdg-cloud-trivandrum", logo: null };
const KDC = { id: 8, name: "Kochi Devs Collective", slug: "kochi-devs-collective", logo: null };

const card = (id, slug, name, starts_at, location_name, club, over = {}) => ({
  id, slug, name, poster: CARD_POSTER, starts_at, location_name, is_online: false, has_fee: false, fee: null,
  club, going: 0, capacity: 0, status: "upcoming", url: `https://myotherapp.in/events/${slug}`, ...over,
});

// Figma W9.1 (340:37581): "flutter" — 6 events (3 drawn), 2 clubs, 1 speaker, 1 topic, 4 posts.
const SEARCH_EVENTS_PAGE = {
  items: [
    card(503, "flutter-forward-kochi", "Flutter Forward Kochi", "2027-01-09T10:00:00+05:30", "Infopark, Kochi", KDC, { has_fee: true, fee: 299, fee_from: 299, has_multiple_prices: true }),
    card(511, "flutter-animations-workshop", "Flutter animations workshop", "2027-02-13T10:00:00+05:30", "Kochi", KDC),
    card(512, "flutter-firebase-study-jam", "Flutter + Firebase study jam", "2027-01-30T10:00:00+05:30", "Technopark", GDG),
  ],
  total: 6,
  offset: 0,
  limit: 6,
};
const SEARCH_CLUBS_PAGE = {
  items: [
    { id: 8, name: "Kochi Devs Collective", slug: "kochi-devs-collective", location_name: "Kochi" },
    { id: 12, name: "Flutter Kerala", slug: "flutter-kerala", location_name: "online" },
  ],
  total: 2,
  offset: 0,
  limit: 8,
};

// Figma W7.2 (340:35505): Sara Jacob, unclaimed, one talk ahead and two behind (room, city, slides and recording are
// the batch's new talk fields).
const SARA = {
  slug: "sara-jacob",
  name: "Sara Jacob",
  headline: "ML engineer, Tidewater Analytics",
  city: "Kochi",
  bio: "Builds agent tooling for support teams. Previously ran the Kochi ML study group and mentors at college hackathons.",
  photo: null,
  links: { linkedin: "https://www.linkedin.com/in/sara-jacob", github: "https://github.com/sarajacob" },
  topics: [],
  claimed: false,
  followers_count: 0,
  talks: {
    upcoming: [
      { event_id: 501, slug: "build-with-ai-gemini-hackathon", name: "Build with AI: Gemini Hackathon", date: "2026-12-20T10:30:00+05:30", talk_title: "AI agents for teams — workshop", room: "Room B", city: "Thiruvananthapuram", club: GDG },
    ],
    past: [
      { event_id: 470, slug: "kochi-devs-collective-meetup-oct", name: "Kochi Devs Collective meetup", date: "2026-10-14T18:30:00+05:30", talk_title: "Agents in production — a field guide", slides_url: "https://example.com/slides", recording_url: "https://example.com/recording", club: KDC },
      { event_id: 431, slug: "campus-coders-aug", name: "Campus Coders", date: "2026-08-02T16:00:00+05:30", talk_title: "Intro to embeddings", slides_url: "https://example.com/slides-2" },
    ],
  },
};

export const PREVIEWS_B = {
  // W7.2 Speakers — Speaker page (340:35505…).
  "w7-2": () => (
    <SitePage>
      <SpeakerView page={parseSpeakerPage(SARA)} />
    </SitePage>
  ),
  // W9.1 Search — Results (340:37581…).
  "w9-1": () => (
    <SitePage>
      <SearchView
        q="flutter"
        events={parseEventsPage(SEARCH_EVENTS_PAGE)}
        clubs={parseClubsPage(SEARCH_CLUBS_PAGE)}
        topics={[{ kind: "topic", name: "Mobile", href: "/topics/mobile" }]}
        extras={parseSearchExtras({ speakers: [{ slug: "kevin-t", name: "Kevin T.", headline: "Flutter developer" }], posts_total: 4 })}
      />
    </SitePage>
  ),
  // W9.2 Search — No results (340:38303…).
  "w9-2": () => (
    <SitePage>
      <SearchView
        q="quantum hackathn"
        events={parseEventsPage({ items: [], total: 0 })} clubs={parseClubsPage({ items: [], total: 0 })} topics={[]}
        extras={parseSearchExtras({
          suggestion: "quantum hackathon",
          related_topic: { slug: "deep-tech", name: "Deep tech" },
          popular: [{ label: "Hackathons in Kochi" }, { label: "AI workshops" }, { label: "Free events this weekend" }, { label: "Flutter" }],
        })}
      />
    </SitePage>
  ),
};
