import { Link } from "@/lib/router";
import { formatWhen, imageUrl } from "@/utils/format";
import { coverFields, eventHref, heroPicks } from "@/utils/cover";
import { eventHosts, hostsShort } from "@/utils/hosts";
import { sizeFor } from "@/utils/pictures";
import { Avatar, PosterImg } from "./bits";
import { DateBadge, EventCover } from "./cover";
import { HostFaces } from "./hosts";
import { HeroSearch } from "./homeislands";
import { HeroCities } from "./homesections";
import Icon from "./icons";

/** The widest a fan tile's poster is drawn (--fan-w in styles/cards-hero.css). */
const FAN_POSTER_W = 216;

/** One event in the fan: its poster or cover, the date on it, the name and club underneath. */
function FanTile({ event }) {
  const when = formatWhen(event.starts_at);
  const live = event.status === "live";
  // Its club, and the clubs co-hosting it with them ("A and B", "A + 2").
  const hosts = event.club ? eventHosts(event) : [];
  return (
    <Link className="dc-fan-tile" to={eventHref(event)} aria-label={`${event.name}${when ? `, ${when}` : ""}`}>
      <span className="dc-fan-media">
        <PosterImg src={imageUrl(event.poster, sizeFor("poster", FAN_POSTER_W))} alt="" loading="eager" fallback={<EventCover event={coverFields(event)} />} extra={<DateBadge iso={event.starts_at} />} />
        {live ? <span className="dc-pill dc-pill--live">Live now</span> : null}
      </span>
      <span className="dc-fan-caption">
        <span className="dc-fan-name">{event.name}</span>
        {hosts.length ? (
          <span className="dc-fan-club">
            {hosts.length > 1 ? <HostFaces hosts={hosts} size={18} more={false} /> : <Avatar name={event.club.name} src={event.club.logo} size={18} />}
            <span>{hostsShort(hosts)}</span>
          </span>
        ) : null}
      </span>
    </Link>
  );
}

/** The kinds of thing on here, drawn, for when there are no events to show yet. */
const IDLE = [
  { id: 3, label: "Hackathons" },
  { id: 1, label: "Workshops" },
  { id: 4, label: "Meetups" },
];

function Fan({ events }) {
  if (!events.length) {
    return (
      <div className="dc-fan dc-fan--3 dc-fan--idle" aria-hidden="true">
        {IDLE.map((t, i) => (
          <span key={t.id} className={`dc-fan-slot dc-fan-slot--${i + 1}`}>
            <span className="dc-fan-tile">
              <span className="dc-fan-media">
                <EventCover event={{ id: t.id + 6, category: { id: t.id } }} label={t.label} />
              </span>
            </span>
          </span>
        ))}
      </div>
    );
  }
  return (
    <ul className={`dc-fan dc-fan--${events.length}`} aria-label="Coming up">
      {events.map((e, i) => (
        <li key={e.id} className={`dc-fan-slot dc-fan-slot--${i + 1}`}>
          <FanTile event={e} />
        </li>
      ))}
    </ul>
  );
}

/**
 * The front of the site: what this is in one line, a search for what and
 * where, the categories one tap away, and a fan of real events coming up
 * that open straight into their pages. Rendered on the server from the
 * home page's data; the search (and its place) is the island.
 */
export function HomeHero({ data = null, cities = [] }) {
  const events = heroPicks(data, 3);
  const live = events.find((e) => e.status === "live");

  return (
    <section className="dc-hero2" aria-labelledby="dc-hero-title">
      <div className="dc-hero2-copy">
        {live ? (
          <Link className="dc-hero2-live" to={eventHref(live)}>
            <span className="dc-hero2-livedot" aria-hidden="true" />
            <span className="dc-hero2-livelabel">Live now</span>
            <span className="dc-hero2-livename">{live.name}</span>
            <Icon name="arrowRight" size={14} />
          </Link>
        ) : null}
        <p className="hm-eyebrow">Events and clubs near you</p>
        <h1 id="dc-hero-title" className="dc-hero2-title">
          <span>Find your people.</span> <span className="dc-hl">Show up.</span>
        </h1>
        <p className="dc-hero2-lede">Hackathons, workshops and meetups run by student and tech clubs across India. Free to browse, one tap to register.</p>

        <HeroSearch />

        <HeroCities cities={cities} />
      </div>

      <div className="dc-hero2-visual">
        <span className="dc-hero2-sun" aria-hidden="true" />
        <span className="dc-hero2-dots" aria-hidden="true" />
        <CoverSpark />
        <Fan events={events} />
      </div>
    </section>
  );
}

/** A small drawn spark beside the fan. */
function CoverSpark() {
  return (
    <svg className="dc-hero2-spark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M20 2 L23 17 L38 20 L23 23 L20 38 L17 23 L2 20 L17 17 Z" />
    </svg>
  );
}

