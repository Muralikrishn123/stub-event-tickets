import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { canCancel } from '../lib/eventStatus';
import { downloadIcs } from '../lib/ics';
import TicketStub from '../components/TicketStub';
import PageHeader from '../components/PageHeader';

const TEAR_MS = 700;

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .myBookings()
      .then((data) => setBookings(data.bookings))
      .catch((err) => setError(err.message));
  }, []);

  function replace(updated) {
    setBookings((list) => list.map((b) => (b.id === updated.id ? updated : b)));
  }

  const active = bookings?.filter((b) => b.status === 'confirmed').length ?? 0;

  return (
    <section>
      <PageHeader
        kicker="Your wallet"
        title="My Bookings"
        subtitle={bookings ? `${active} active · ${bookings.length} total` : 'Loading your tickets…'}
      />

      {error && (
        <p role="alert" className="rounded-lg bg-stamp/10 px-4 py-3 font-semibold text-stamp-dark">
          {error}
        </p>
      )}

      {bookings?.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-ink/20 p-12 text-center">
          <p className="text-2xl font-extrabold">No tickets yet</p>
          <p className="mt-2 text-ink-soft">Your booked tickets will be kept here.</p>
          <Link to="/" className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 font-bold text-paper hover:bg-stamp">
            Find an event
          </Link>
        </div>
      )}

      <ul className="grid gap-6">
        {bookings?.map((booking) => (
          <BookingItem key={booking.id} booking={booking} onUpdated={replace} />
        ))}
      </ul>
    </section>
  );
}

function BookingItem({ booking, onUpdated }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [error, setError] = useState(null);

  async function tear() {
    setError(null);
    setTearing(true);
    try {
      const [{ booking: updated }] = await Promise.all([
        api.cancelBooking(booking.id),
        new Promise((resolve) => setTimeout(resolve, TEAR_MS)),
      ]);
      onUpdated(updated);
      toast.show(`Cancelled. ${booking.tickets} ${booking.tickets === 1 ? 'seat is' : 'seats are'} back on sale`);
    } catch (err) {
      setError(err.message);
    } finally {
      setTearing(false);
      setConfirming(false);
    }
  }

  const cancellable = canCancel(booking);

  return (
    <li className="fade-up">
      <TicketStub booking={booking} tearing={tearing}>
        {booking.status === 'confirmed' && (
          <button
            type="button"
            onClick={() => downloadIcs(booking)}
            className="rounded-lg border border-current/40 px-3 py-1.5 text-xs font-bold hover:bg-current/10"
          >
            Add to calendar
          </button>
        )}

        {cancellable && !confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-lg border border-current/40 px-3 py-1.5 text-xs font-bold hover:bg-current/10"
          >
            Cancel booking
          </button>
        )}

        {cancellable && confirming && (
          <span className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold">Tear this ticket? Seats go back on sale.</span>
            <button
              type="button"
              onClick={tear}
              disabled={tearing}
              className="rounded-lg bg-stamp px-3 py-1.5 font-bold text-white hover:bg-stamp-dark"
            >
              Yes, tear it
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={tearing}
              className="rounded-lg px-3 py-1.5 font-bold underline"
            >
              Keep it
            </button>
          </span>
        )}
      </TicketStub>

      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-stamp-dark">
          {error}
        </p>
      )}
    </li>
  );
}
