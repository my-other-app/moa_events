/**
 * The site's settings. Values the browser needs are NEXT_PUBLIC_* (Next
 * writes them into the client bundle at build time, so each must be read as
 * `process.env.NEXT_PUBLIC_…` literally). Server code may also read the
 * non-public API_BASE_URL (src/server/api.js). Every variable is listed in
 * the README.
 */

const clean = (v) => (typeof v === "string" && v.trim() ? v.trim().replace(/\/+$/, "") : null);

/** The API's origin, without /api/v1 (every call names its own path). */
export const DEFAULT_API_BASE_URL = "https://api.myotherapp.in";
export const API_BASE_URL = clean(process.env.NEXT_PUBLIC_API_BASE_URL) || DEFAULT_API_BASE_URL;

/** Where "Get the app" sends people: the two store listings (a build setting can point elsewhere). */
export const PLAY_STORE_URL = clean(process.env.NEXT_PUBLIC_PLAY_STORE_URL) || "https://play.google.com/store/apps/details?id=app.myotherapp.in";
export const APP_STORE_URL = clean(process.env.NEXT_PUBLIC_APP_STORE_URL) || "https://apps.apple.com/in/app/myotherapp/id6827996489";

/** The clubs' own dashboard, for "For clubs". */
export const CLUBS_URL = "https://club-dashboard.myotherapp.in";

export const CONTACT_EMAIL = "support@myotherapp.in";

/** Where a platform asks for API access (the public /developers page). */
export const DEVELOPERS_EMAIL = "developers@myotherapp.in";

/**
 * MyOtherApp's own profiles elsewhere (Instagram, LinkedIn, X, YouTube, …),
 * absolute links. They go into the site's Organization structured data
 * (sameAs), which is how Google ties the brand's profiles to the site.
 * Empty until the profiles exist; see docs/SEO.md.
 */
export const SOCIAL_PROFILES = [];

/**
 * The footer's LinkedIn · Instagram · X (Figma W0). Each shows only once its address is set (NEXT_PUBLIC_SOCIAL_*),
 * since the accounts' addresses are the owner's to give (§6.4 Q16); the pixel server sets placeholders.
 */
export const FOOTER_SOCIALS = [
  ["LinkedIn", process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN],
  ["Instagram", process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM],
  ["X", process.env.NEXT_PUBLIC_SOCIAL_X],
].filter(([, url]) => typeof url === "string" && /^https:\/\//.test(url));

export const SITE_NAME = "MyOtherApp";

/** The site's own address: canonical links and the links people share start here. */
export const SITE_URL = "https://myotherapp.in";
