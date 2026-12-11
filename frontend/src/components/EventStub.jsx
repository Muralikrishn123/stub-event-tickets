import { themeFor } from '../lib/categories';
import { countdown, formatDay, formatTime } from '../lib/dates';
import { formatPrice, getBookability } from '../lib/eventStatus';
import SeatGauge from './SeatGauge';

const BUTTON_LABEL = { 'sold-out': 'Sold out', started: 'Doors closed' };

/**
 * An event drawn as a paper ticket: the main part carries the event details,
 * the tear-off stub carries the price, seats and the Book button.
 */
export default function EventStub({ event, onBook, now = new Date(), style }) {
  const theme = themeFor(event.category);
  const { canBook, reason } = getBookability(event, now);
  const startsIn = countdown(event.startsAt, now);

  return (
    <article
      className={`fade-up relative flex flex-col sm:flex-row ${theme.glow} rounded-2xl`}
      style={style}
      aria-label={event.name}
    >
      <div className={`stub-main ${theme.card} flex-1 rounded-t-2xl p-5 sm:rounded-l-2xl sm:rounded-tr-none sm:p-6`}>
        <div className="flex items-center justify-between gap-3">
          <span className={`${theme.chip} rounded-full px-2.5 py-0.5 text-xs font-semibold`}>
            <span aria-hidden>{theme.glyph}</span> {theme.label}
          </span>
          {startsIn && <span className="font-mono text-xs opacity-75">starts {startsIn}</span>}
        </div>

        <h3 className="mt-4 text-xl leading-tight font-extrabold tracking-tight text-balance sm:text-2xl">
          {event.name}
        </h3>
        <p className="mt-1.5 text-sm opacity-80">{event.venue}</p>

        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div>
            <dt className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-60">Date</dt>
            <dd className="font-semibold">{formatDay(event.startsAt)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-60">Time</dt>
            <dd className="font-semibold">{formatTime(event.startsAt)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-60">No.</dt>
            <dd className={`font-mono font-bold ${theme.accent}`}>{event.code}</dd>
          </div>
        </dl>
      </div>

      <div aria-hidden className={`perforation ${theme.card} ${theme.accent} h-[2px] w-full opacity-60 sm:h-auto sm:w-[2px]`} />

      <div
        className={`stub-tail ${theme.card} flex flex-col justify-between gap-4 rounded-b-2xl p-5 sm:w-48 sm:rounded-r-2xl sm:rounded-bl-none`}
      >
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-60">Admit one</p>
          <p className="text-2xl font-extrabold tracking-tight">{formatPrice(event.price)}</p>
        </div>

        <SeatGauge
          seatsAvailable={event.seatsAvailable}
          totalSeats={event.totalSeats}
          barClass={theme.gauge}
        />

        <button
          type="button"
          disabled={!canBook}
          onClick={() => onBook(event)}
          className={`rounded-xl px-4 py-2.5 text-sm font-bold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${theme.button}`}
        >
          {canBook ? 'Book' : BUTTON_LABEL[reason]}
        </button>
      </div>

      {!canBook && (
        <span
          aria-hidden
          className="stamp stamp-in pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-paper/10 text-2xl text-stamp backdrop-blur-[1px]"
        >
          {BUTTON_LABEL[reason]}
        </span>
      )}
    </article>
  );
}
