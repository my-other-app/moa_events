import { Link } from "@/lib/router";
import Icon from "./icons";

/**
 * Figma's Breadcrumb (W5–W7): 13/600 links in the teal link colour, a 14px chevron 6px either side, the current page
 * muted. `trail` is [[label, href | null], …]; the last is the page itself. A step with no href (a page the site
 * doesn't have yet) is drawn as a link would be, without one.
 */
export function Trail({ trail }) {
  return (
    <nav className="fc-crumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map(([label, href], i) =>
          i < trail.length - 1 ? (
            <li key={label}>
              {href ? <Link to={href}>{label}</Link> : <span className="fc-crumbs-step">{label}</span>}
              <Icon name="chevronRight" size={14} />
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
