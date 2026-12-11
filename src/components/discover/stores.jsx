import { APP_STORE_URL, PLAY_STORE_URL } from "@/config";
import Icon from "./icons";

/** The stores' marks, drawn once in one colour so the two badges match. */
export function AppleGlyph() {
  return (
    <svg className="dc-store-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
      />
    </svg>
  );
}

export function PlayGlyph() {
  return (
    <svg className="dc-store-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"
      />
    </svg>
  );
}

/**
 * The two store badges, drawn here in the site's own type and colours
 * rather than pasted in as images. The Play one always links; the App
 * Store one links once NEXT_PUBLIC_APP_STORE_URL is set and until then says it is
 * coming soon, as plain text. `tone="light"` is for a dark background.
 * `glyph="download"`: Figma's footer Store Button draws a download arrow on both, not the stores' marks.
 */
const DownloadGlyph = () => <Icon name="download" size={19.2} className="dc-store-glyph" />;

export function StoreButtons({ tone = "dark", size = "md", glyph = "store", appStoreUrl = APP_STORE_URL, playStoreUrl = PLAY_STORE_URL }) {
  const cls = `dc-store dc-store--${size}${tone === "light" ? " dc-store--on-dark" : ""}`;
  const Play = glyph === "download" ? DownloadGlyph : PlayGlyph;
  const Apple = glyph === "download" ? DownloadGlyph : AppleGlyph;
  return (
    <div className="dc-stores">
      <a className={cls} href={playStoreUrl} target="_blank" rel="noopener noreferrer" aria-label="Get it on Google Play">
        <Play />
        <span className="dc-store-text" aria-hidden="true">
          <small>Get it on</small>
          <strong>Google Play</strong>
        </span>
      </a>
      {appStoreUrl ? (
        <a className={cls} href={appStoreUrl} target="_blank" rel="noopener noreferrer" aria-label="Download on the App Store">
          <Apple />
          <span className="dc-store-text" aria-hidden="true">
            <small>Download on the</small>
            <strong>App Store</strong>
          </span>
        </a>
      ) : (
        <span className={`${cls} is-soon`}>
          <Apple />
          <span className="dc-store-text">
            <small>Coming soon on the</small> <strong>App Store</strong>
          </span>
        </span>
      )}
    </div>
  );
}

/**
 * The stores' own badges (Q40, owner 11 Dec: Figma's note asks for them on the app band): Apple's
 * "Download on the App Store" (its SVG, unchanged) and Google's "Get it on Google Play" (its PNG, the clear
 * space around it trimmed), each 52 tall. The footer keeps Figma's download-arrow buttons (Q20).
 */
export function OfficialBadges({ appStoreUrl = APP_STORE_URL, playStoreUrl = PLAY_STORE_URL }) {
  return (
    <div className="dc-stores dc-badges">
      <a className="dc-badge" href={playStoreUrl} target="_blank" rel="noopener noreferrer">
        <img src="/brand/stores/google-play-badge.png" width={175} height={52} alt="Get it on Google Play" />
      </a>
      {appStoreUrl ? (
        <a className="dc-badge" href={appStoreUrl} target="_blank" rel="noopener noreferrer">
          <img src="/brand/stores/app-store-badge.svg" width={156} height={52} alt="Download on the App Store" />
        </a>
      ) : null}
    </div>
  );
}
