import { Link } from "@/lib/router";
import { formatWhen, imageUrl } from "@/utils/format";
import { coverFields, eventHref, heroPicks } from "@/utils/cover";
import { sizeFor } from "@/utils/pictures";
import { PosterImg } from "./bits";
import { EventCover } from "./cover";
import { HeroChips, HeroSearch } from "./homeislands";
import Icon from "./icons";

/** The hero poster's width (Figma's Poster, 300×375, 4:5). */
const ART_W = 300;

/** The word on the poster's tag: the event's type, else Online, else Event. */
const tagOf = (e) => e.category?.name || (e.is_online ? "Online" : "Event");

/**
 * The hero's art (Figma W1.1, Poster 44:620): the poster of the first event the home lists, with its
 * type on a tag, opening its page. With nothing coming up, a drawn cover for Hackathons.
 */
function HeroPoster({ event }) {
  if (!event) {
    return (
      <span className="hm-art" aria-hidden="true">
        <EventCover event={{ id: 9, category: { id: 3 } }} label="" />
        <span className="hm-art-tag">Hackathons</span>
      </span>
    );
  }
  const when = formatWhen(event.starts_at);
  return (
    <Link className="hm-art" to={eventHref(event)} aria-label={`${event.name}${when ? `, ${when}` : ""}`}>
      <PosterImg src={imageUrl(event.poster, sizeFor("poster", ART_W))} alt="" loading="eager" fallback={<EventCover event={coverFields(event)} label="" />} />
      <span className="hm-art-tag">{tagOf(event)}</span>
    </Link>
  );
}

/**
 * The front of the site: what this is in one line, a search for what and
 * where, Near me and a few cities one tap away, and the poster of the first
 * event the home lists, opening its page. Rendered on the server from the
 * home page's data; the search (and its place) is the island.
 */
export function HomeHero({ data = null, cities = [] }) {
  // The first the home lists (near you, then this week, …), live first, as Figma's hero shows.
  const events = heroPicks(data, 1, { soonest: false });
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

        <HeroChips cities={cities} />
      </div>

      <div className="dc-hero2-visual">
        <HeroPoster event={events[0]} />
      </div>
    </section>
  );
}
