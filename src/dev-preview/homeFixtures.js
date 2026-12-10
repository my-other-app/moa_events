/**
 * Figma W1.1 "Home — Signed out" sample data (331:3901): GET /discover/home as
 * the API answers it, and the city summaries the home's tiles read.
 */
import { CITIES } from "@/seo/cities";
import { CARD_POSTER, POSTER } from "./eventFixtures";

/** Figma's club cover art (Poster, Slate, Cover). */
export const CLUB_COVER = "/dev-preview/cover-slate.svg";

const club = (id, name, slug, extra = {}) => ({ id, name, slug, logo: null, ...extra });
const GDG = club(7, "GDG Cloud Trivandrum", "gdg-cloud-trivandrum");
const KDC = club(8, "Kochi Devs Collective", "kochi-devs-collective");
const CC = club(9, "Campus Coders", "campus-coders");

const card = (id, slug, name, starts_at, location_name, c, over = {}) => ({
  id, slug, name, poster: CARD_POSTER, starts_at, location_name, is_online: false, has_fee: false, fee: null,
  club: c, going: 0, capacity: 0, status: "upcoming", url: `https://myotherapp.in/events/${slug}`, ...over,
});

const GEMINI = card(501, "build-with-ai-gemini-hackathon", "Build with AI: Gemini Hackathon", "2026-12-20T09:00:00+05:30", "Technopark Phase 3, Thiruvananthapuram", GDG, { category: { id: 1, name: "Hackathons" } });

export const HOME = {
  where: null,
  // The hero's poster (Figma's Poster at 300×375, 4:5): the first event the home lists.
  near: [{ ...GEMINI, poster: POSTER }],
  this_week: [
    GEMINI,
    card(502, "intro-to-rust-hands-on-workshop", "Intro to Rust — hands-on workshop", "2026-12-16T17:30:00+05:30", null, CC, { is_online: true }),
    card(503, "flutter-forward-kochi", "Flutter Forward Kochi", "2027-01-09T10:00:00+05:30", "Infopark, Kochi", KDC),
  ],
  online: [],
  popular: [],
  categories: [
    { id: 1, name: "Hackathons", upcoming: 38 },
    { id: 2, name: "Workshops", upcoming: 112 },
    { id: 3, name: "Meetups", upcoming: 64 },
    { id: 4, name: "Talks", upcoming: 41 },
    { id: 5, name: "Competitions", upcoming: 19 },
    { id: 6, name: "Conferences", upcoming: 7 },
  ],
  clubs: [
    club(7, "GDG Cloud Trivandrum", "gdg-cloud-trivandrum", { cover: CLUB_COVER, location_name: "Thiruvananthapuram", followers: 1240, upcoming_events: 2, interests: ["Cloud", "AI"] }),
    club(8, "Kochi Devs Collective", "kochi-devs-collective", { cover: CLUB_COVER, location_name: "Kochi", followers: 860, upcoming_events: 1, interests: ["Mobile", "Open source"] }),
    club(9, "Campus Coders", "campus-coders", { cover: CLUB_COVER, location_name: "Kollam", followers: 310, upcoming_events: 1, interests: ["Programming", "Students"] }),
  ],
  clubs_more: [],
  threads: [],
  stats: { upcoming_events: 0, clubs: 0, cities: 0, online_upcoming: 53 },
};

const COUNTS = { thiruvananthapuram: 14, kochi: 9, kozhikode: 4, bengaluru: 22, chennai: 11, hyderabad: 8 };

/** The home's city tiles: Figma's six, in its order, with its counts. */
export const HOME_CITIES = ["thiruvananthapuram", "kochi", "kozhikode", "bengaluru", "chennai", "hyderabad"]
  .map((slug) => CITIES.find((c) => c.slug === slug))
  .filter(Boolean)
  .map((city) => ({ city, events: COUNTS[city.slug], moreEvents: false, realEvents: COUNTS[city.slug] }));
