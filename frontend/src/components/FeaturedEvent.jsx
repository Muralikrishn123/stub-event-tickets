import { themeFor } from '../lib/categories';
import { formatDay, formatTime, splitCountdown } from '../lib/dates';
import { formatPrice } from '../lib/eventStatus';
import { soldPercent } from '../lib/featured';
import useNow from '../hooks/useNow';
import EventArt from './EventArt';
import Tilt from './Tilt';

const PARTS = [
  ['days', 'days'],
  ['hours', 'hrs'],
  ['minutes', 'min'],
  ['seconds', 'sec'],
];

function demand(event) {
  const sold = soldPercent(event);
  if (event.seatsAvailable <= 10) return `Only ${event.seatsAvailable} left · ${sold}% sold`;
  if (sold >= 50) return `Selling fast · ${sold}% sold`;
  return `${sold}% sold`;
}

/**
 * The "next big event" banner: an oversized ticket for the event selling
 * fastest, with a countdown that ticks every second.
 */
export default function FeaturedEvent({ event, onBook, now }) {
  const ticking = useNow(1000);
  const current = now ?? ticking;
  const theme = themeFor(event.category);
  const left = splitCountdown(event.startsAt, current);

  return (
    <Tilt className="fade-up mb-10 rounded-3xl">
      <section
        aria-labelledby="featured-title"
        className={`relative flex flex-col overflow-hidden rounded-3xl text-white shadow-2xl md:flex-row ${theme.glow}`}
      >
        <div className="stub-main relative min-h-[300px] flex-1 overflow-hidden rounded-t-3xl bg-ink md:rounded-l-3xl md:rounded-tr-none">
          <div className="absolute inset-0">
            <EventArt event={event} anchor="bottom" />
          </div>
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/10" />

          <div className="relative flex h-full flex-col justify-between gap-6 p-6 sm:p-9">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-stamp px-3 py-1 font-mono text-[11px] font-bold tracking-[0.2em] uppercase">
                ★ Featured
              </span>
              <span className={`${theme.chip} rounded-full px-3 py-1 text-xs font-semibold`}>
                {theme.glyph} {theme.label}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                {demand(event)}
              </span>
            </div>

            <div>
              <h2 id="featured-title" className="max-w-xl text-4xl leading-[0.95] font-extrabold tracking-tight text-balance sm:text-6xl">
                {event.name}
              </h2>
              <p className="mt-3 text-white/80">
                {event.venue} · {formatDay(event.startsAt)}, {formatTime(event.startsAt)}
              </p>
            </div>

            {left && (
              <div role="timer" aria-label="Time until doors open" className="flex gap-2 sm:gap-3">
                {PARTS.map(([key, label]) => (
                  <div key={key} className="min-w-[64px] rounded-xl bg-white/10 px-3 py-2 text-center backdrop-blur-md ring-1 ring-white/15">
                    <span key={left[key]} className="tick block font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                      {String(left[key]).padStart(2, '0')}
                    </span>
                    <span className="block font-mono text-[10px] tracking-[0.2em] text-white/60 uppercase">{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div aria-hidden className="perforation h-[2px] bg-ink text-white/40 md:h-auto md:w-[2px]" />

        <div className="stub-tail flex flex-col justify-between gap-6 rounded-b-3xl bg-ink p-6 sm:p-8 md:w-64 md:rounded-r-3xl md:rounded-bl-none">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-white/50 uppercase">From</p>
            <p className="text-4xl font-extrabold tracking-tight">{formatPrice(event.price)}</p>
            <p className="mt-1 font-mono text-xs text-white/50">No. {event.code}</p>
          </div>
          {/* A decorative barcode built from the event code. */}
          <div aria-hidden className="flex h-12 items-end gap-[2px] opacity-70">
            {Array.from(event.code + event.code).map((ch, i) => (
              <span key={i} className="bg-white" style={{ width: (ch.charCodeAt(0) % 3) + 1, height: '100%' }} />
            ))}
          </div>
          <button
            type="button"
            onClick={() => onBook(event)}
            className="rounded-2xl bg-stamp px-5 py-4 text-lg font-extrabold transition hover:bg-white hover:text-ink active:scale-[0.98]"
          >
            Grab tickets →
          </button>
        </div>
      </section>
    </Tilt>
  );
}
