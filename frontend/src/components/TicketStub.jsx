import { QRCodeSVG } from 'qrcode.react';
import { themeFor } from '../lib/categories';
import { formatDay, formatTime } from '../lib/dates';
import { formatPrice } from '../lib/eventStatus';

/**
 * A booked ticket. The right-hand stub (QR code) is a separate element so
 * My Bookings can animate it tearing away when the booking is cancelled.
 */
export default function TicketStub({ booking, tearing = false, children }) {
  const { event } = booking;
  const theme = themeFor(event.category);
  const cancelled = booking.status === 'cancelled';

  return (
    <div className={`relative flex flex-col sm:flex-row ${cancelled ? 'opacity-70 grayscale' : ''}`}>
      <div className={`stub-main ${theme.card} flex-1 rounded-t-2xl p-5 sm:rounded-l-2xl sm:rounded-tr-none`}>
        <p className={`font-mono text-[10px] tracking-[0.25em] uppercase ${theme.accent}`}>
          {theme.glyph} Stub · {theme.label}
        </p>
        <h3 className="mt-2 text-lg leading-tight font-extrabold tracking-tight">{event.name}</h3>
        <p className="mt-1 text-sm opacity-80">{event.venue}</p>

        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-60">When</dt>
            <dd className="font-semibold">
              {formatDay(event.startsAt)}
              <br />
              {formatTime(event.startsAt)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-60">Admit</dt>
            <dd className="text-2xl font-extrabold">{booking.tickets}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-60">Paid</dt>
            <dd className="font-semibold">{formatPrice(booking.totalPrice)}</dd>
            <dd className="font-mono text-[10px] opacity-60">
              {booking.tickets} × {formatPrice(booking.unitPrice)}
            </dd>
          </div>
        </dl>

        {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
      </div>

      <div aria-hidden className={`perforation ${theme.card} ${theme.accent} h-[2px] sm:h-auto sm:w-[2px]`} />

      <div
        className={`stub-tail ${theme.card} flex items-center gap-4 rounded-b-2xl p-5 sm:w-40 sm:flex-col sm:justify-center sm:rounded-r-2xl sm:rounded-bl-none ${tearing ? 'tear-away' : ''}`}
      >
        <div className="rounded-md bg-white p-1.5">
          <QRCodeSVG value={`STUB:${booking.id}:${event.code}`} size={84} level="M" title="Ticket QR code" />
        </div>
        <p className="font-mono text-[10px] leading-relaxed tracking-wider opacity-75 sm:text-center">
          {event.code}
          <br />#{String(booking.id).slice(-8).toUpperCase()}
        </p>
      </div>

      {cancelled && (
        <span className="stamp stamp-in pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl text-stamp">
          Void
        </span>
      )}
    </div>
  );
}
