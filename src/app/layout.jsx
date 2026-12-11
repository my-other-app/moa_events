import { Bebas_Neue, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import { SITE_URL } from "@/config";
import { DEFAULT_DESCRIPTION, HOME_TITLE, OG_IMAGE, SITE_NAME, TITLE_TEMPLATE } from "@/seo/metadata";
import { TopicsNavProvider } from "@/components/discover/topicsnav";
import { hasTopics } from "@/server/topics";
import { THEME_SCRIPT } from "@/utils/theme";
import Providers from "./providers";

/*
 * Every stylesheet, once, in the order the old single bundle had them (the
 * cascade depends on it). Components no longer import their own.
 */
/* The design tokens first: shared (@moa/dc, scripts/sync-tokens.mjs), then the site's own. */
import "@/styles/tokens.css";
import "@/styles/tokens-dark.css";
import "@/styles/site-tokens.css";
import "@/index.css";
import "@/styles/legacy-base.css";
import "@/styles/discover.css";
import "@/styles/account.css";
import "@/styles/signin-email.css";
import "@/styles/cards-hero.css";
import "@/styles/event-page.css";
import "@/styles/hosts.css";
import "@/styles/register.css";
import "@/styles/ticket.css";
import "@/styles/ticketing.css";
import "@/styles/registerbutton.css";
import "@/styles/download.css";
import "@/styles/notfound.css";
import "@/styles/live.css";
import "@/styles/liveroom.css";
import "@/styles/compete.css";
import "@/styles/calendar.css";
import "@/styles/pages.css";
import "@/styles/forclubs.css";
import "@/styles/pricing.css";
import "@/styles/topics.css";
import "@/styles/verify.css";
import "@/styles/share.css";
import "@/styles/speakers.css";
import "@/styles/profiles.css";
import "@/styles/help.css";
import "@/styles/developers.css";
import "@/styles/poster.css";
import "@/styles/quests.css";
import "@/styles/games.css";
import "@/styles/browse.css";
import "@/styles/motion.css";

/*
 * The site's type, self-hosted by next/font with size-adjusted fallbacks so
 * nothing moves when it arrives. Only Latin is preloaded; the other subsets
 * (Latin Extended has the ₹) are declared and load when a page uses them.
 * No italics: the site sets none (every <em> is upright). The stylesheets
 * name them through these variables (--dc-font, --dc-display and friends). DM Sans loads its
 * variable optical-size axis (axes: ["opsz"]) and follows the font size
 * (font-optical-sizing: auto in index.css; opsz = px, as Figma renders it).
 */
const dmSans = DM_Sans({ subsets: ["latin"], style: ["normal"], axes: ["opsz"], display: "swap", variable: "--font-dm-sans" });
/* App/Mono (IBM Plex Mono 500): agenda times, codes, certificate and ticket numbers, on every page. */
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: "500", display: "swap", variable: "--font-plex-mono" });
const bebasNeue = Bebas_Neue({ subsets: ["latin"], weight: "400", display: "swap", variable: "--font-bebas-neue" });

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: TITLE_TEMPLATE },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  // Small, square, at stable addresses (Google shows the 48px one in results). The old
  // /logo.svg is a 690 KB picture in an SVG: kept in public/, no longer the page's icon.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    siteName: SITE_NAME,
    locale: "en_IN",
    type: "website",
    title: HOME_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: DEFAULT_DESCRIPTION, images: [OG_IMAGE.url] },
};

export const viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

/*
 * Whether the footer links to /topics: read here once (cached five minutes,
 * never waiting long, false on any failure), so every page's first paint
 * agrees. The read makes the few fully static pages (/privacy, /terms, the
 * signed-in shells) regenerate at most every five minutes too.
 */
export default async function RootLayout({ children }) {
  const topics = await hasTopics();
  return (
    // The kept theme goes on <html> before the first paint (utils/theme.js), hence the hydration note.
    <html lang="en-IN" className={`dc ${dmSans.variable} ${bebasNeue.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers>
          <TopicsNavProvider on={topics}>{children}</TopicsNavProvider>
        </Providers>
      </body>
    </html>
  );
}
