const agendaTime = (iso, tz) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
const agendaDay = (iso, tz) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
const weekday = (iso, tz) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short" }).format(new Date(iso));
const dayOf = (iso, tz) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

/**
 * The run of show as a timeline, grouped by day when it spans more than
 * one; parallel tracks are marked. Times are in the event's own zone.
 */
export function Agenda({ agenda, id = "agenda", title = "Agenda", nowId = null }) {
  const tz = agenda.timezone || "Asia/Kolkata";
  const days = [...new Set(agenda.items.map((i) => dayOf(i.starts_at, tz)))];
  const headingId = `${id}-title`;
  // Two or three days (Figma W10.04): one list, each row with its day word over its time; longer runs, a list a day.
  const inline = days.length > 1 && days.length <= 3;
  const groups = inline ? [days[0]] : days;
  return (
    <section id={id} className="ep-section ep-agenda" aria-labelledby={headingId}>
      <h2 className="ep-h2" id={headingId}>
        {title}
      </h2>
      {groups.map((day) => {
        const items = inline ? agenda.items : agenda.items.filter((i) => dayOf(i.starts_at, tz) === day);
        return (
          <div key={day} className="ep-agenda-day">
            {/* Over a few days (Figma W10.04) each row says its day above its time; over a longer run, a heading per day. */}
            {days.length > 1 && !inline && <h3 className="ep-agenda-dayhead">{agendaDay(items[0].starts_at, tz)}</h3>}
            <ol className="ep-agenda-list">
              {items.map((i) => (
                <li key={i.id} className={`ep-agenda-item${nowId !== null && i.id === nowId ? " is-now" : ""}`}>
                  <div className="ep-agenda-time">
                    {inline ? <span className="ep-agenda-wday">{weekday(i.starts_at, tz)}</span> : null}
                    <time dateTime={i.starts_at}>{agendaTime(i.starts_at, tz)}</time>
                    {i.ends_at && <span className="ep-agenda-end">– {agendaTime(i.ends_at, tz)}</span>}
                  </div>
                  <div className="ep-agenda-body">
                    <p className="ep-agenda-title">
                      {i.title}
                      {i.parallel && <span className={`ep-agenda-parallel${i.speaker || i.location ? " ep-agenda-parallel--wide" : ""}`}>Parallel</span>}
                    </p>
                    {(i.speaker || i.location) && (
                      <p className="ep-agenda-meta">
                        <span>{[i.speaker, i.location].filter(Boolean).join(" · ")}</span>
                        {/* On a phone the tag follows the shorter meta line, so the row keeps Figma's height (Q13). */}
                        {i.parallel && (
                          <span className="ep-agenda-parallel ep-agenda-parallel--phone" aria-hidden="true">
                            Parallel
                          </span>
                        )}
                      </p>
                    )}
                    {i.description && <p className="ep-agenda-desc">{i.description}</p>}
                  </div>
                  {/* An event on now marks the row that is on (Figma W10.06, LiveAgenda). */}
                  {nowId !== null && i.id === nowId ? <span className="ep-agenda-now">Now</span> : null}
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </section>
  );
}

export default Agenda;
