import { Link } from "@/lib/router";
import { CONTACT_EMAIL } from "@/config";
import Icon from "./icons";

/** A footer page that waits on the owner's words (@/content/placeholders): its title, one line, a way to write to us. */
export function PlaceholderPage({ doc }) {
  return (
    <div className="dc-wrap" data-dark="">
      <article className="dc-legal" aria-labelledby="dc-ph-title">
        <header className="dc-legal-head">
          <h1 id="dc-ph-title">{doc.title}</h1>
          <p className="dc-legal-updated">{doc.lede}</p>
        </header>
        <div className="dc-prose">
          <p>
            Questions until then? Write to us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
          <p>
            <Link className="dc-btn dc-btn--ghost" to="/">
              Back to events <Icon name="arrowRight" size={16} />
            </Link>
          </p>
        </div>
      </article>
    </div>
  );
}
