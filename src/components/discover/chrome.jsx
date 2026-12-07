import Link from "next/link";
import { SiteFooter } from "./footer";
import { SiteHeader } from "./header";

/*
 * The frame of every public page: the header (search, the account menu,
 * "Get the app"; header.jsx) and the footer (footer.jsx) around the page.
 */
export { SiteFooter, SiteHeader };

/**
 * A discovery page: header, the page, footer. (Next scrolls a new page to
 * the top on navigation, as the old SPA did here by hand.) `checkout`: the
 * quiet header of registering and paying (Figma W11), with no way off the
 * page but home, help and the theme.
 */
/**
 * A breadcrumb for the redesign's flow pages (Figma W12, W14): links, then
 * where you are. `trail` is [[label, href], ..., [label]].
 */
export function Crumbs({ trail }) {
  return (
    <nav className="dc-crumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map(([label, href], i) =>
          href && i < trail.length - 1 ? (
            <li key={label}>
              <Link href={href}>{label}</Link>
            </li>
          ) : (
            <li key={label} aria-current="page">
              {label}
            </li>
          ),
        )}
      </ol>
    </nav>
  );
}

export function SitePage({ children, checkout = false }) {
  return (
    <div className="dc-page dc-scope">
      <a className="dc-skip" href="#dc-main">
        Skip to content
      </a>
      <SiteHeader checkout={checkout} />
      <main id="dc-main" className="dc-main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
