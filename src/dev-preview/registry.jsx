import { parseEventPage, parseEventsPage, parseHome } from "@/api/parse";
import { EventsView } from "@/components/discover/eventspage";
import { eventsHead, eventsPageState } from "@/seo/listings";
import { HomeView } from "@/components/discover/homepage";
import { SitePage } from "@/components/discover/chrome";
import { EventView } from "@/components/discover/eventpage";
import { everySection, civicTechHackathon, introToRust, flutterForwardKochi, geminiHackathon, geminiLive, startupLegalCancelled } from "./eventFixtures";
import { HOME, HOME_CITIES } from "./homeFixtures";
import { EVENTS_PAGE } from "./listFixtures";
import RegisterPreview, { SignedInPreview, CancelPreview, ClaimPreview, PosterSharePreview, RequestPreview, TicketPreview, TransferPreview } from "./registerPreview";
import { registerClub, registerEvent } from "@/server/eventscoped";
import { parseShareRow } from "@/utils/share";

/** W10.11's share row: WhatsApp, LinkedIn, X, Copy link (GET /events/{id}/share). */
const EVERY_SHARE = ["whatsapp", "linkedin", "x", "copy"].map((platform) => ({
  platform,
  text: "Build with AI: Gemini Hackathon",
  url: `https://myotherapp.in/events/build-with-ai-gemini-hackathon?utm_medium=share&utm_source=${platform}`,
}));

/** name → the page it renders (dev only; see app/dev-preview). */
// The reader's own line ("14 from your college", batch 5) is read in the browser when signed in; fixtures give Figma's.
const eventPage = (raw, viewer = { count: 14 }, shareRow = null) => () => (
  <SitePage>
    <EventView page={parseEventPage(raw)} shareRow={shareRow} viewerPreview={viewer} />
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
  // Figma's phone frame (W2.1 390) draws five of the six.
  "w2-1-phone": () => {
    const state = eventsPageState(new URLSearchParams(""));
    const page = { ...EVENTS_PAGE, items: EVENTS_PAGE.items.slice(0, 5) };
    return (
      <SitePage>
        <EventsView state={state} page={parseEventsPage(page)} heading={eventsHead(state, {}).heading} />
      </SitePage>
    );
  },
  // W11.1 Sign in first (344:51438…): signed out, the address typed.
  "w11-1": () => {
    const page = parseEventPage(geminiHackathon());
    return <RegisterPreview event={registerEvent(page.event, page)} club={registerClub(page.club)} signedIn={false} draft={{ values: { email: "meera.i@example.com" } }} />;
  },
  // W11.2 Your details (344:51872…): Meera signed in, her answers typed (the form's questions: e2e/tools/api-stubs.json).
  "w11-2": () => {
    const page = parseEventPage(geminiHackathon());
    const draft = { answers: { first_hackathon: "No — this is my first", build: "Something that helps my college bus timings…" } };
    return <RegisterPreview event={registerEvent(page.event, { sponsors: [{}] })} club={registerClub(page.club)} draft={draft} />;
  },
  // W11.3 Pay (344:52494…): Meera signed in, the Student ticket from the event page, a promo link's code
  // (captured at ?step=pay&ticket_type=21&code=EARLYGDG, e2e/tools/frames.txt).
  // Figma's card names GDG Cloud Trivandrum as the club to message (its sample copy), so the fixture does too.
  "w11-3": () => {
    const page = parseEventPage(flutterForwardKochi());
    const club = registerClub(parseEventPage(geminiHackathon()).club);
    return <RegisterPreview event={registerEvent(page.event, page)} club={club} />;
  },
  // W11.4 Payment failed (344:52949…): the W11.3 fixture without the code; the capture presses Pay and a stand-in
  // Razorpay fails the try (e2e/tools/capture.mjs), at ?step=pay&ticket_type=21 (e2e/tools/frames.txt).
  "w11-4": () => {
    const page = parseEventPage(flutterForwardKochi());
    const club = registerClub(parseEventPage(geminiHackathon()).club);
    return (
      <RegisterPreview event={registerEvent(page.event, page)} club={club} />
    );
  },
  // W11.5 You're going (344:53365…): Meera's free ticket, signed in; the poster offer with referrals (api-stubs "w11-5").
  "w11-5": () => {
    const page = parseEventPage(geminiHackathon({ entry_point: "Gate 2" }));
    const done = {
      ticket_id: "GH-0412",
      name: "Meera Iyer",
      email: "meera.i@example.com",
      paid: false,
      amount: 0,
      account: "meera.i@example.com",
    };
    return (
      <RegisterPreview
        event={registerEvent(page.event, page)}
        club={registerClub(page.club)}
        done={done}
      />
    );
  },
  // W11.6 Application sent (344:53764…): the civic tech hackathon as the frame's card names it, under review.
  "w11-6": () => {
    const page = parseEventPage(
      civicTechHackathon({
        name: "Civic tech hackathon",
        location_name: "Kerala Startup Mission, Kochi",
      }),
    );
    const club = registerClub(parseEventPage(geminiHackathon()).club);
    const done = {
      kind: "request",
      request: {
        id: 61,
        token: "PxRequestToken0123456789abcdefgh",
        status: "pending",
      },
      name: "Meera Iyer",
      email: "meera.i@example.com",
      pays: false,
      amount: 0,
    };
    return (
      <RegisterPreview
        event={registerEvent(page.event, page)}
        club={club}
        done={done}
      />
    );
  },
  // W11.7 Joined the waitlist (344:54228…): Meera, signed in, #39 in line for the full Gemini hackathon (api-stubs "w11-7").
  "w11-7": () => {
    const page = parseEventPage(
      geminiHackathon({ going: 475, seats_left: 0, interests: [] }),
    );
    return (
      <RegisterPreview
        event={registerEvent(page.event, page)}
        club={{ ...registerClub(page.club), whatsapp_updates: true }}
      />
    );
  },
  // W12.1 Your ticket (345:56090…): Meera's ticket, read in the browser (e2e/tools/api-stubs.json "w12-1").
  "w12-1": () => <TicketPreview ticketid="GH-0412" />,
  // W12.2 Cancel (345:56507…): Meera's paid Student ticket for Flutter Forward Kochi, ₹199 back (api-stubs "w12-2").
  "w12-2": () => <CancelPreview ticketid="GH-0412" />,
  // W12.4 Tell your friends (345:57300…): Meera's poster for the Gemini hackathon, referrals on with a hoodie for
  // the top 3 (api-stubs "w12-4"; the link is Figma's sample, the real one is https://myotherapp.in/l/<code>).
  "w12-4": () => <PosterSharePreview ticketid="GH-0412" />,
  // W12.5 Claim a waitlist spot (345:57716…): Meera's free spot at the Gemini hackathon, held 11 h 42 min (api-stubs "w12-5").
  "w12-5": () => <ClaimPreview token="PxClaimToken0123456789abcdefghij" />,
  // W12.6 Request status (345:58059…): an application under review at the civic tech hackathon (api-stubs "w12-6").
  "w12-6": () => <RequestPreview token="PxRequestToken0123456789abcdefgh" />,
  // W12.3 Transfer (345:56872…): the form, the email field focused (e2e/tools/capture.mjs).
  "w12-3": () => <TransferPreview ticketid="GH-0412" />,
  "w10-01": eventPage(geminiHackathon()),
  // W10.03 Sold out: every seat taken, 38 in line (the waitlist numbers come from the tickets, read in the browser).
  "w10-03": eventPage(geminiHackathon({ going: 475, seats_left: 0, interests: [] }), null),
  // W10.05 Registration closed (334:5530…): closed on Sat 19 Dec, 475 going, no reader line.
  "w10-05": eventPage(geminiHackathon({ registration_open: false, going: 475, seats_left: null, interests: [] }), null),
  // W10.06 Live now (343:47451…): the room's banner line comes from the browser (e2e/tools/api-stubs.json).
  "w10-06": eventPage(geminiLive(), null),
  // W10.08 Cancelled (343:49434…).
  "w10-08": eventPage(startupLegalCancelled(), null),
  // W10.02 Paid, ticket types (343:45486…): the card's tickets come from the browser (e2e/tools/api-stubs.json).
  "w10-02": eventPage(flutterForwardKochi(), null),
  // W10.04 Needs approval (343:46427…).
  "w10-04": eventPage(civicTechHackathon(), null),
  // W10.09 Online (343:50318…).
  "w10-09": eventPage(introToRust(), null),
  // W10.11 Every section the product has (633:106162…): the share row as the server reads it (src/server/share.js).
  "w10-11": eventPage(everySection(), null, parseShareRow(EVERY_SHARE)),
  // W10.10 You're going (343:51161…): Meera signed in, holding ticket GH-0412 (GET /events/info: e2e/tools/api-stubs.json
  // "w10-10"); the door is at Gate 2 (`entry_point`).
  "w10-10": () => (
    <SignedInPreview>
      {eventPage(geminiHackathon({ entry_point: "Gate 2" }))()}
    </SignedInPreview>
  ),
};
