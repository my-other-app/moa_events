/**
 * Figma "Website — Redesign" sample data (W10), as GET /discover/events/{ref}
 * answers it. Copy is the frame's own: Build with AI: Gemini Hackathon,
 * GDG Cloud Trivandrum, Sun 20 Dec 2026.
 */
/** Figma's Poster art: 4:5 for an event's own poster; stretched to the frame for a card (as the Event Card draws it). */
export const POSTER = "/dev-preview/poster-lime-45.svg";
export const CARD_POSTER = "/dev-preview/poster-lime.svg";

const club = { id: 7, name: "GDG Cloud Trivandrum", slug: "gdg-cloud-trivandrum", logo: null, tagline: null, followers: 1240, location_name: "Thiruvananthapuram" };
/** The event page's club with the batch 5 fields the frame shows: Verified, "9 events", Follow / Message the club. */
const pageClub = { ...club, verified: true, events_count: 9, events_last_year: 12, events_per_month: 1, message: { kind: "mailbox", address: "gdg-cloud-trivandrum@myotherapp.in" } };

const card = (id, slug, name, starts_at, location_name, clubRef, over = {}) => ({
  id, slug, name, poster: CARD_POSTER, starts_at, location_name, is_online: false, has_fee: false, fee: null,
  club: clubRef, going: 0, capacity: 0, status: "upcoming", url: `https://myotherapp.in/events/${slug}`, ...over,
});

const at = (hm) => `2026-12-20T${hm}:00+05:30`;

export function geminiHackathon(over = {}, pageOver = {}) {
  return {
    event: {
      id: 501,
      slug: "build-with-ai-gemini-hackathon",
      name: "Build with AI: Gemini Hackathon",
      about: "A day of building with Gemini and Gemma: talks in the morning, hacking from 13:00, demos and prizes at 17:00. Beginners welcome — mentors at every table.",
      poster: POSTER,
      poster_thumb: POSTER,
      starts_at: at("09:00"),
      ends_at: at("18:00"),
      duration_hours: 9,
      timezone: "Asia/Kolkata",
      is_online: false,
      location_name: "Technopark Phase 3, Thiruvananthapuram",
      location_link: "https://maps.app.goo.gl/technopark",
      // Batch 5: the crumb's city, the line under the map (Figma's copy).
      city: { slug: "thiruvananthapuram", name: "Thiruvananthapuram", state: "Kerala", known: true },
      venue_address: "Gate 2, Technopark Phase 3, Kazhakuttam, Thiruvananthapuram 695582",
      venue_notes: "Parking inside · Wheelchair access via the main lift",
      rescheduled: null,
      lat: 8.5581,
      lng: 76.8816,
      has_fee: false,
      fee: 0,
      has_prize: false,
      prize_amount: 0,
      capacity: 475,
      going: 389,
      seats_left: 86,
      reg_opens_at: "2026-11-20T10:00:00+05:30",
      reg_closes_at: "2026-12-19T18:00:00+05:30",
      status: "upcoming",
      registration_open: true,
      category: { id: 1, name: "Hackathon" },
      interests: ["Beginners welcome"],
      guidelines: null,
      contact: { name: null, email: null, phone: null },
      url: "https://myotherapp.in/events/build-with-ai-gemini-hackathon",
      ...over,
    },
    club: pageClub,
    // Figma draws the FAQ tab but no frame draws its section (§6.4 Q15): two questions so the tab shows.
    faq: [
      { id: 1, question: "Do I need a team?", answer: "No. Come alone and we match you at 12:30." },
      { id: 2, question: "What should I bring?", answer: "Your laptop and charger. There is power at every table." },
    ],
    speakers: [
      { id: 1, name: "Dr. Lakshmi N.", designation: "AI researcher", photo: null, bio: null, link: null },
      { id: 2, name: "Rohan P.", designation: "Android developer", photo: null, bio: null, link: null },
      { id: 3, name: "Sara Jacob", designation: "ML engineer", photo: null, bio: null, link: null },
      { id: 4, name: "Imran K.", designation: "Community lead", photo: null, bio: null, link: null },
    ],
    agenda: {
      timezone: "Asia/Kolkata",
      items: [
        { id: "a", starts_at: at("09:00"), ends_at: null, title: "Doors, coffee and badges", description: null, speaker: null, location: "Foyer", parallel: false },
        { id: "b", starts_at: at("09:30"), ends_at: null, title: "Keynote — what’s new in Gemini", description: null, speaker: "Dr. Lakshmi N.", location: "Main hall", parallel: false },
        { id: "c", starts_at: at("10:30"), ends_at: null, title: "Workshop — Gemma on Android", description: null, speaker: "Rohan P.", location: "Room A", parallel: true },
        { id: "d", starts_at: at("10:30"), ends_at: null, title: "Workshop — AI agents for teams", description: null, speaker: "Sara Jacob", location: "Room B", parallel: true },
        { id: "e", starts_at: at("13:00"), ends_at: null, title: "Hacking", description: null, speaker: null, location: "Main hall", parallel: false },
        { id: "f", starts_at: at("17:00"), ends_at: null, title: "Demos and prizes", description: null, speaker: "Imran K.", location: "Main hall", parallel: false },
      ],
    },
    team: [],
    team_source: "none",
    more_from_club: [],
    similar: [
      card(601, "agents-hack-night", "Agents hack night", "2027-01-22T18:30:00+05:30", "Technopark", club),
      card(602, "llm-evals-a-practical-meetup", "LLM evals — a practical meetup", "2027-01-07T18:00:00+05:30", "Kochi", { id: 8, name: "Kochi Devs Collective", slug: "kochi-devs-collective", logo: null }),
      card(603, "prompting-for-product-teams", "Prompting for product teams", "2027-01-10T11:00:00+05:30", null, { id: 9, name: "Campus Coders", slug: "campus-coders", logo: null }, { is_online: true }),
    ],
    ...pageOver,
  };
}

/**
 * W10.06 Live now (343:47451…): the same event, happening today (Figma's "now" is the server's, Mon 14 Dec; the
 * browser's clock is 15:00 so Hacking is on), 288 checked in, four agenda rows, walk-ins until 14:00.
 */
export function geminiLive() {
  const today = (hm) => `2026-12-14T${hm}:00+05:30`;
  const base = geminiHackathon({
    status: "live",
    starts_at: today("09:00"),
    ends_at: today("18:00"),
    reg_closes_at: today("14:00"),
    registration_open: true,
    checked_in: 288,
    interests: [],
  });
  const keep = new Set(["a", "b", "e", "f"]);
  const items = base.agenda.items.filter((x) => keep.has(x.id)).map((x) => ({ ...x, starts_at: x.starts_at.replace("2026-12-20", "2026-12-14") }));
  return { ...base, agenda: { ...base.agenda, items } };
}

const kochiDevs = { id: 8, name: "Kochi Devs Collective", slug: "kochi-devs-collective", logo: null, tagline: null, followers: 1240, location_name: "Kochi", verified: true, events_count: 9, events_last_year: 12, events_per_month: 1, message: { kind: "mailbox", address: "kochi-devs-collective@myotherapp.in" } };

/** W10.08 Cancelled (343:49434…): Startup Legal 101, called off on Tue 15 Dec, ₹99 refunded. Poster art: band-W10.08-*. */
export function startupLegalCancelled() {
  const base = geminiHackathon({
    id: 504,
    slug: "startup-legal-101",
    name: "Startup Legal 101",
    starts_at: "2027-01-23T11:00:00+05:30",
    ends_at: null,
    duration_hours: null,
    location_name: "Kaloor, Kochi",
    city: { slug: "kochi", name: "Kochi", state: "Kerala", known: true },
    status: "cancelled",
    registration_open: false,
    has_fee: true,
    fee: 99,
    going: 0,
    seats_left: null,
    category: null,
    interests: [],
    cancellation: { reason: "Our speaker is unwell — we’ll set a new date.", cancelled_at: "2026-12-15T10:00:00+05:30", refunds: "sent" },
  });
  return { ...base, club: kochiDevs };
}

/**
 * W10.02 Paid, ticket types (343:45486…): Flutter Forward Kochi, Sat 9 Jan 2027, From ₹299 · 142 going; the
 * Student / Professional tickets come from the browser (e2e/tools/api-stubs.json "w10-02"). Poster art: band-W10.02-*.
 */
export function flutterForwardKochi() {
  const day = (hm) => `2027-01-09T${hm}:00+05:30`;
  const base = geminiHackathon({
    id: 503,
    slug: "flutter-forward-kochi",
    name: "Flutter Forward Kochi",
    about: "A day of Flutter talks and hands-on labs: what’s new in Flutter, animations that feel native, and shipping to the web. Lunch included for Professional tickets.",
    starts_at: day("10:00"),
    ends_at: day("17:00"),
    duration_hours: 7,
    location_name: "Infopark Phase 1, Kochi",
    city: { slug: "kochi", name: "Kochi", state: "Kerala", known: true },
    venue_address: "Infopark Phase 1, Kakkanad, Kochi 682042",
    venue_notes: "Parking at Gate 1 · Wheelchair access",
    has_fee: true,
    fee: 299,
    fee_from: 299,
    has_multiple_prices: true,
    capacity: 0,
    going: 142,
    seats_left: null,
    reg_closes_at: "2027-01-08T18:00:00+05:30",
    category: { id: 2, name: "Conference" },
    interests: [],
    paid_self_cancel: true,
    paid_self_cancel_until: "2027-01-02T23:59:00+05:30",
  });
  return {
    ...base,
    club: kochiDevs,
    speakers: [
      { id: 11, name: "Kevin T.", designation: "Flutter developer", photo: null, bio: null, link: null },
      { id: 12, name: "Anjali M.", designation: "Cloud architect", photo: null, bio: null, link: null },
    ],
    agenda: {
      timezone: "Asia/Kolkata",
      items: [
        { id: "a", starts_at: day("10:00"), ends_at: null, title: "Welcome and keynote", description: null, speaker: "Kevin T.", location: "Hall 1", parallel: false },
        { id: "b", starts_at: day("11:00"), ends_at: null, title: "Lab — animations that feel native", description: null, speaker: "Anjali M.", location: "Lab 2", parallel: false },
        { id: "c", starts_at: day("13:00"), ends_at: null, title: "Lunch", description: null, speaker: null, location: "Terrace", parallel: false },
        { id: "d", starts_at: day("14:00"), ends_at: null, title: "Talk — Flutter on the web, for real", description: null, speaker: "Kevin T.", location: "Hall 1", parallel: false },
        { id: "e", starts_at: day("16:30"), ends_at: null, title: "Panel and Q&A", description: null, speaker: null, location: "Hall 1", parallel: false },
      ],
    },
  };
}

/**
 * W10.04 Needs approval (343:46427…): Civic Tech Hackathon, Kochi Devs Collective, Sat 30 – Sun 31 Jan 2027 from 09:00,
 * the club picks 120 from applications; Q34's fields carry Figma's values (hear by Mon 25 Jan, teams of up to 4, 3
 * questions). Poster art: band-W10.04-*.
 */
export function civicTechHackathon(over = {}) {
  const at = (d, hm) => `2027-01-${d}T${hm}:00+05:30`;
  const base = geminiHackathon({
    id: 505,
    slug: "civic-tech-hackathon",
    name: "Civic Tech Hackathon",
    about: "48 hours to build tools for local government and citizens, with data from three city departments. Mentors from KSUM; prizes for working prototypes.",
    starts_at: at(30, "09:00"),
    // Figma's "48 hours" pill is the hacking time the club gives; the day ends after the demos.
    ends_at: at(31, "17:00"),
    duration_hours: 48,
    location_name: "Kerala Startup Mission, Kalamassery",
    city: { slug: "kochi", name: "Kochi", state: "Kerala", known: true },
    venue_address: "Kerala Startup Mission, Kalamassery, Kochi 683503",
    venue_notes: "Overnight stay allowed on campus",
    capacity: 120,
    going: 0,
    seats_left: null,
    reg_closes_at: "2027-01-22T23:59:00+05:30",
    requires_approval: true,
    decide_by: "2027-01-25T18:00:00+05:30",
    team_max: 4,
    questions_count: 3,
    interests: [],
    ...over,
  });
  return {
    ...base,
    club: kochiDevs,
    speakers: [
      { id: 21, name: "Imran K.", designation: "Judge", photo: null, bio: null, link: null },
      { id: 22, name: "Dr. Lakshmi N.", designation: "Mentor", photo: null, bio: null, link: null },
    ],
    agenda: {
      timezone: "Asia/Kolkata",
      items: [
        { id: "a", starts_at: at(30, "09:00"), ends_at: null, title: "Problem statements and team forming", description: null, speaker: null, location: "Main hall", parallel: false },
        { id: "b", starts_at: at(30, "11:00"), ends_at: null, title: "Build starts", description: null, speaker: null, location: "All rooms", parallel: false },
        { id: "c", starts_at: at(31, "14:00"), ends_at: null, title: "Submissions close", description: null, speaker: null, location: null, parallel: false },
        { id: "d", starts_at: at(31, "15:00"), ends_at: null, title: "Demos and judging", description: null, speaker: null, location: "Main hall", parallel: false },
      ],
    },
  };
}

const campusCoders = { id: 9, name: "Campus Coders", slug: "campus-coders", logo: null, tagline: null, followers: 1240, location_name: null, verified: true, events_count: 9, events_last_year: 12, events_per_month: 1, message: { kind: "mailbox", address: "campus-coders@myotherapp.in" } };

/** W10.09 Online (343:50318…): Intro to Rust — hands-on workshop, Campus Coders, Wed 16 Dec 17:30–19:00 on Google Meet. */
export function introToRust() {
  const at = (hm) => `2026-12-16T${hm}:00+05:30`;
  const base = geminiHackathon({
    id: 506,
    slug: "intro-to-rust-hands-on-workshop",
    name: "Intro to Rust — hands-on workshop",
    about: "Write and run your first Rust program in 90 minutes. Bring a laptop with Rust installed — the setup guide is in your ticket email.",
    starts_at: at("17:30"),
    ends_at: at("19:00"),
    duration_hours: 1.5,
    is_online: true,
    online_platform: "Google Meet",
    location_name: null,
    location_link: null,
    city: null,
    venue_address: null,
    venue_notes: null,
    lat: null,
    lng: null,
    capacity: 0,
    going: 212,
    seats_left: null,
    reg_closes_at: "2026-12-16T17:00:00+05:30",
    category: { id: 3, name: "Workshop" },
    interests: [],
  });
  return {
    ...base,
    club: campusCoders,
    speakers: [{ id: 31, name: "Rohan P.", designation: "Systems developer", photo: null, bio: null, link: null }],
    agenda: {
      timezone: "Asia/Kolkata",
      items: [
        { id: "a", starts_at: at("17:30"), ends_at: null, title: "Setup check", description: null, speaker: null, location: "Online", parallel: false },
        { id: "b", starts_at: at("17:45"), ends_at: null, title: "Ownership, borrowing, and why it matters", description: null, speaker: "Rohan P.", location: "Online", parallel: false },
        { id: "c", starts_at: at("18:45"), ends_at: null, title: "Build a tiny CLI together", description: null, speaker: null, location: "Online", parallel: false },
      ],
    },
  };
}

/**
 * W10.11 Every section the product has (633:106162…): the Gemini hackathon with all of it — a co-host, topics, high
 * demand, the prizes by place, sponsors and partners, guidelines, the organising team, a contact, the share row.
 * The speakers carry bios (so they open, and the page says so). Games (Hero Cards, Scavenger hunt) are read in the
 * browser (e2e/tools/api-stubs.json "w10-11").
 */
export function everySection() {
  const bio = (who) => ({ bio: `${who} talks about building with Gemini.`, link: null });
  const base = geminiHackathon({
    interests: ["Beginners welcome"],
    topics: [
      { slug: "ai-ml", name: "AI & ML" },
      { slug: "cloud", name: "Cloud" },
    ],
    high_demand: true,
    has_prize: true,
    prize_amount: 50000,
    // Owner Q-list (W10.11, backend ask): the prizes by place, and the words under About.
    prizes: [
      { label: "1st", prize: "₹25,000 + Pixel 9" },
      { label: "2nd", prize: "₹15,000" },
      { label: "3rd", prize: "₹10,000" },
      { label: "Best use of Gemma", prize: "Pixel Buds Pro" },
    ],
    tags: ["Beginner-friendly", "AI & ML", "Cloud", "Hackathons"],
    guidelines: "- Bring your laptop and charger — power at every table.\n- Teams of 2 to 4. Solo? We match you at 12:30.\n- Code of conduct applies all day. Be kind.\n- Photo ID at the door for the Pro ticket.",
    contact: { name: "Arjun Menon", role: "Event lead", email: "arjun.m@example.com", phone: "+91 98470 55555" },
  });
  return {
    ...base,
    club: { ...base.club, verified: false },
    cohosts: [{ club_id: 31, name: "IEEE CET", slug: "ieee-cet", logo: null }],
    faq: [],
    speakers: base.speakers.map((s) => ({ ...s, ...bio(s.name) })),
    sponsors: [
      { id: 1, name: "Tidewater Analytics", label: "Gold", link: null, logo: null },
      { id: 2, name: "Kitchen Cart", label: "Food partner", link: null, logo: null },
    ],
    partners: [
      { id: 3, name: "DevSpace", label: "Venue partner", link: null, logo: null },
      { id: 4, name: "Tinkerhub CET", label: "Community", link: null, logo: null },
      { id: 5, name: "IEDC CET", label: "Community", link: null, logo: null },
    ],
    team: [
      { name: "Rahul P", role: "Club lead", photo: null },
      { name: "Arjun Menon", role: "Event lead", photo: null },
      { name: "Sneha R.", role: "Volunteers", photo: null },
      { name: "Meera S.", role: "Speakers", photo: null },
    ],
    team_source: "event",
  };
}
