"use client";

/*
 * The footer of every public page (Figma W0, the footer under every frame).
 * A client component on purpose: it is the same on every page, so the
 * browser keeps its code once instead of every page sending its whole markup
 * twice (as HTML and as data).
 *
 * Figma's columns link for link (owner Q11, 9 Dec): Refund policy and
 * Grievance officer are real pages; Partners (For sponsors, For colleges),
 * Careers, Press and Changelog are placeholders for the owner to fill. Run a
 * hackathon, Customer stories, Guides, Compare and Hackathons are
 * placeholders too (owner Q19, 9 Dec), noindex until written.
 */
import { Link } from "@/lib/router";
import { FOOTER_SOCIALS } from "@/config";
import { feeds } from "@/seo/urls";
import { StoreButtons } from "./stores";
import { useTopicsNav } from "./topicsnav";

export function SiteFooter() {
  const year = new Date().getFullYear();
  // "Topics" only once the site has them.
  const topics = useTopicsNav();
  return (
    <footer className="dc-footer dc-scope">
      <div className="dc-wrap">
        <div className="dc-footer-grid">
          <div className="dc-footer-brand">
            <p className="dc-brand dc-brand--foot" aria-label="MyOtherApp">
              <span className="dc-word" aria-hidden="true">
                MyOtherApp
              </span>
              <span className="dc-word-dot" aria-hidden="true" />
            </p>
            <p>Events and clubs near you — hackathons, workshops, meetups and more, run by the clubs on MyOtherApp.</p>
            <nav aria-label="Get the app" className="dc-footer-apps">
              <StoreButtons size="sm" glyph="download" />
            </nav>
          </div>
          <nav aria-label="Discover more">
            <h2>Discover</h2>
            <ul>
              <li>
                <Link to="/events?sort=distance">Events near you</Link>
              </li>
              <li>
                <Link to="/events?type=online">Online events</Link>
              </li>
              <li>
                <Link to="/events/in">Events by city</Link>
              </li>
              <li>
                <Link to="/hackathons">Hackathons</Link>
              </li>
              {topics ? (
                <li>
                  <Link to="/topics">Topics</Link>
                </li>
              ) : null}
              <li>
                <Link to="/clubs">Clubs</Link>
              </li>
              <li>
                <Link to="/threads">Threads</Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="For organisers">
            <h2>For organisers</h2>
            <ul>
              <li>
                <Link to="/for-clubs">For clubs</Link>
              </li>
              <li>
                <Link to="/pricing">Pricing</Link>
              </li>
              <li>
                <Link to="/run-a-hackathon">Run a hackathon</Link>
              </li>
              <li>
                <Link to="/customer-stories">Customer stories</Link>
              </li>
              <li>
                <Link to="/guides">Guides</Link>
              </li>
              <li>
                <Link to="/compare">Compare</Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Partners">
            <h2>Partners</h2>
            <ul>
              <li>
                <Link to="/partners">For sponsors</Link>
              </li>
              <li>
                <Link to="/partners">For colleges</Link>
              </li>
              <li>
                <Link to="/developers">Developers API</Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="About MyOtherApp">
            <h2>Company</h2>
            <ul>
              <li>
                <Link to="/about">About</Link>
              </li>
              <li>
                <Link to="/support">Contact</Link>
              </li>
              <li>
                <Link to="/careers">Careers</Link>
              </li>
              <li>
                <Link to="/press">Press</Link>
              </li>
              <li>
                <Link to="/changelog">Changelog</Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Help and legal">
            <h2>Help &amp; legal</h2>
            <ul>
              <li>
                <Link to="/help">Help centre</Link>
              </li>
              <li>
                <Link to="/verify">Verify a certificate</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy</Link>
              </li>
              <li>
                <Link to="/terms">Terms</Link>
              </li>
              <li>
                <Link to="/refund-policy">Refund policy</Link>
              </li>
              <li>
                <Link to="/grievance-officer">Grievance officer</Link>
              </li>
            </ul>
          </nav>
        </div>
        <div className="dc-footer-legal">
          <p suppressHydrationWarning>© {year} MyOtherApp. Times are shown in India Standard Time.</p>
          <p className="dc-footer-social">
            {FOOTER_SOCIALS.map(([label, url]) => (
              <span key={label}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
                {" · "}
              </span>
            ))}
            <a className="dc-footer-feed" href={feeds.events()} type="application/rss+xml">
              RSS
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
