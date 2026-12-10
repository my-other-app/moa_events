/**
 * Figma W2.1 "Events — All upcoming" sample data (334:6862): GET /discover/events
 * as the API answers it (six of 124).
 */
import { CARD_POSTER } from "./eventFixtures";

const GDG = { id: 7, name: "GDG Cloud Trivandrum", slug: "gdg-cloud-trivandrum", logo: null };
const KDC = { id: 8, name: "Kochi Devs Collective", slug: "kochi-devs-collective", logo: null };
const CC = { id: 9, name: "Campus Coders", slug: "campus-coders", logo: null };

const card = (id, slug, name, starts_at, location_name, club, over = {}) => ({
  id, slug, name, poster: CARD_POSTER, starts_at, location_name, is_online: false, has_fee: false, fee: null,
  club, going: 0, capacity: 0, status: "upcoming", url: `https://myotherapp.in/events/${slug}`, ...over,
});

export const EVENTS_PAGE = {
  items: [
    card(502, "intro-to-rust-hands-on-workshop", "Intro to Rust — hands-on workshop", "2026-12-16T17:30:00+05:30", null, CC, { is_online: true }),
    card(501, "build-with-ai-gemini-hackathon", "Build with AI: Gemini Hackathon", "2026-12-20T09:00:00+05:30", "Technopark Phase 3, Thiruvananthapuram", GDG, { capacity: 475, going: 467, seats_left: 8 }),
    card(504, "design-systems-meetup", "Design systems meetup", "2026-12-22T18:30:00+05:30", "Infopark, Kochi", KDC),
    card(503, "flutter-forward-kochi", "Flutter Forward Kochi", "2027-01-09T10:00:00+05:30", "Infopark, Kochi", KDC, { has_fee: true, fee: 299, fee_from: 299, has_multiple_prices: true }),
    card(505, "women-in-cloud-study-jam", "Women in Cloud — study jam", "2027-01-16T10:00:00+05:30", "Technopark, Thiruvananthapuram", GDG),
    card(506, "agents-hack-night", "Agents hack night", "2027-01-22T18:30:00+05:30", "Technopark, Thiruvananthapuram", GDG),
  ],
  total: 124,
  offset: 0,
  limit: 12,
  // Figma W2.1: the reader's area from their IP ("124 events in Kerala and online", "New events near Thiruvananthapuram").
  where: { city: "Thiruvananthapuram", region: "Kerala", lat: 8.52, lng: 76.94, source: "ip" },
  categories: [
    { id: 1, name: "Hackathons", upcoming: 38 },
    { id: 2, name: "Workshops", upcoming: 112 },
    { id: 3, name: "Meetups", upcoming: 64 },
  ],
  topics: [],
};
