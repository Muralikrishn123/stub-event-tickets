import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { themeFor } from '../lib/categories';
import { formatDay, formatTime } from '../lib/dates';
import { formatPrice, maxTicketsFor } from '../lib/eventStatus';
import { downloadIcs } from '../lib/ics';
import TicketStub from './TicketStub';

/**
 * Booking modal: choose tickets with a stepper, watch the receipt update,
 * confirm, and the ticket "prints" out of the slot.
 */
export default function BookingSheet({ event, onConfirm, onClose }) {
  const [tickets, setTickets] = useState(1);
  const [status, setStatus] = useState('idle'); // idle | submitting | done
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);

  const max = maxTicketsFor(event);
  const theme = themeFor(event.category);
  const total = Math.round(event.price * tickets * 100) / 100;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function confirm() {
    setStatus('submitting');
    setError(null);
    try {
      const result = await onConfirm(event, tickets);
      setBooking(result);
      setStatus('done');
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        className="fade-up w-full max-w-xl rounded-t-3xl bg-paper p-6 shadow-2xl sm:rounded-3xl sm:p-8"
      >
        {status !== 'done' ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={`font-mono text-xs tracking-[0.2em] uppercase text-ink-soft`}>
                  {theme.glyph} {theme.label} · {event.code}
                </p>
                <h2 id="booking-title" className="mt-1 text-2xl font-extrabold tracking-tight">
                  {event.name}
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {event.venue} · {formatDay(event.startsAt)}, {formatTime(event.startsAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-2 text-2xl leading-none text-ink-soft hover:text-ink"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="mt-6 flex items-center justify-between rounded-2xl border-2 border-dashed border-ink/20 p-4">
              <span className="font-semibold">How many tickets?</span>
              <div className="flex items-center gap-3">
                <StepButton label="Remove a ticket" disabled={tickets <= 1} onClick={() => setTickets((t) => t - 1)}>
                  −
                </StepButton>
                <output aria-label="Tickets" aria-live="polite" className="w-8 text-center font-mono text-2xl font-bold">
                  {tickets}
                </output>
                <StepButton label="Add a ticket" disabled={tickets >= max} onClick={() => setTickets((t) => t + 1)}>
                  +
                </StepButton>
              </div>
            </div>
            <p className="mt-2 text-right font-mono text-[11px] text-ink-soft">
              max {max} per order · {event.seatsAvailable} left
            </p>

            {/* A till receipt: dotted leaders between label and amount. */}
            <div className="mt-5 rounded-xl bg-white/70 p-4 font-mono text-sm shadow-inner">
              <ReceiptLine label={`${tickets} × ticket @ ${formatPrice(event.price)}`} value={formatPrice(total)} />
              <ReceiptLine label="Booking fee" value="₹0" />
              <div className="my-2 border-t border-dashed border-ink/30" />
              <ReceiptLine label="TOTAL" value={<span data-testid="receipt-total">{formatPrice(total)}</span>} bold />
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-lg bg-stamp/10 px-3 py-2 text-sm font-semibold text-stamp-dark">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={confirm}
              disabled={status === 'submitting'}
              className="mt-6 w-full rounded-2xl bg-ink px-5 py-4 text-lg font-extrabold text-paper transition hover:bg-stamp active:scale-[0.99] disabled:opacity-60"
            >
              {status === 'submitting' ? 'Printing…' : `Confirm · ${formatPrice(total)}`}
            </button>
          </>
        ) : (
          <div>
            <h2 id="booking-title" className="text-center text-2xl font-extrabold tracking-tight">
              Enjoy the show!
            </h2>
            <p className="mt-1 text-center text-sm text-ink-soft">Your ticket is printing.</p>
            <div className="print-slot mt-5">
              <div className="ticket-print">
                <TicketStub booking={booking} />
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => downloadIcs(booking)}
                className="flex-1 rounded-xl border-2 border-ink px-4 py-3 font-bold hover:bg-ink hover:text-paper"
              >
                Add to calendar
              </button>
              <Link
                to="/bookings"
                className="flex-1 rounded-xl bg-ink px-4 py-3 text-center font-bold text-paper hover:bg-stamp"
              >
                View my bookings
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StepButton({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-10 w-10 place-items-center rounded-full border-2 border-ink text-xl font-bold transition hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
    >
      {children}
    </button>
  );
}

function ReceiptLine({ label, value, bold }) {
  return (
    <div className={`flex items-baseline gap-2 py-0.5 ${bold ? 'font-bold' : ''}`}>
      <span>{label}</span>
      <span aria-hidden className="flex-1 border-b border-dotted border-ink/30" />
      <span>{value}</span>
    </div>
  );
}
