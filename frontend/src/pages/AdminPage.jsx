import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import EventForm from '../components/EventForm';
import PageHeader from '../components/PageHeader';
import { themeFor } from '../lib/categories';
import { formatDay, formatTime } from '../lib/dates';
import { formatPrice } from '../lib/eventStatus';

/** Box Office: the admin view to create, edit and delete events and add seats. */
export default function AdminPage() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | event
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    api
      .listEvents()
      .then((data) => setEvents(data.events))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  function flash(message) {
    setNotice(message);
    setTimeout(() => setNotice(null), 2500);
  }

  async function save(payload) {
    if (editing === 'new') {
      await api.createEvent(payload);
      flash(`Created ${payload.code}`);
    } else {
      await api.updateEvent(editing.id, payload);
      flash(`Updated ${payload.code}`);
    }
    setEditing(null);
    load();
  }

  const totals = (events ?? []).reduce(
    (acc, e) => {
      const total = e.totalSeats ?? e.seatsAvailable;
      acc.capacity += total;
      acc.sold += total - e.seatsAvailable;
      return acc;
    },
    { capacity: 0, sold: 0 },
  );
  const occupancy = totals.capacity ? Math.round((totals.sold / totals.capacity) * 100) : 0;

  return (
    <section>
      <PageHeader kicker="Admin" title="Box office" subtitle="Run the house: events, prices and seats.">
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="rounded-2xl bg-stamp px-5 py-3 font-extrabold text-white shadow-lg hover:bg-stamp-dark"
        >
          + New event
        </button>
      </PageHeader>

      <div className="mb-8 grid grid-cols-3 gap-3 sm:gap-4">
        <Stat label="Upcoming events" value={events?.length ?? '–'} />
        <Stat label="Tickets sold" value={totals.sold} />
        <Stat label="House full" value={`${occupancy}%`} />
      </div>

      {notice && (
        <p role="status" className="fade-up mb-4 rounded-lg bg-ok/10 px-4 py-2 font-semibold text-ok">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-stamp/10 px-4 py-2 font-semibold text-stamp-dark">
          {error}
        </p>
      )}

      {editing && (
        <div className="fade-up mb-8 rounded-3xl border-2 border-ink bg-white/60 p-6">
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight">
            {editing === 'new' ? 'New event' : `Edit ${editing.code}`}
          </h2>
          <EventForm
            key={editing === 'new' ? 'new' : editing.id}
            event={editing === 'new' ? undefined : editing}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      <ul className="grid gap-3">
        {events?.map((event) => (
          <AdminRow
            key={event.id}
            event={event}
            onEdit={() => setEditing(event)}
            onChanged={(message) => {
              flash(message);
              load();
            }}
            onError={setError}
          />
        ))}
      </ul>
      {events?.length === 0 && <p className="text-ink-soft">No upcoming events. Create the first one.</p>}
    </section>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-ink p-4 text-paper sm:p-5">
      <p className="font-mono text-[10px] tracking-[0.2em] text-paper/60 uppercase">{label}</p>
      <p className="mt-1 font-mono text-2xl font-bold sm:text-4xl">{value}</p>
    </div>
  );
}

function AdminRow({ event, onEdit, onChanged, onError }) {
  const [seats, setSeats] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const theme = themeFor(event.category);
  const total = event.totalSeats ?? event.seatsAvailable;
  const soldPercent = total ? Math.round(((total - event.seatsAvailable) / total) * 100) : 0;

  async function run(action, message) {
    onError(null);
    try {
      await action();
      onChanged(message);
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <li className="grid items-center gap-4 rounded-2xl bg-white/70 p-4 shadow-sm md:grid-cols-[1fr_200px_auto]">
      <div className="flex items-center gap-4">
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-xl ${theme.chip}`} aria-hidden>
          {theme.glyph}
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold">{event.name}</p>
          <p className="truncate text-sm text-ink-soft">
            <span className="font-mono">{event.code}</span> · {formatDay(event.startsAt)} {formatTime(event.startsAt)} ·{' '}
            {formatPrice(event.price)}
          </p>
        </div>
      </div>

      <div>
        <div className="h-2 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full rounded-full bg-stamp" style={{ width: `${soldPercent}%` }} />
        </div>
        <p className="mt-1 font-mono text-xs text-ink-soft">
          {total - event.seatsAvailable}/{total} sold · {event.seatsAvailable} left
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => api.addSeats(event.id, Number(seats)), `Added ${seats} seats to ${event.code}`).then(() => setSeats(''));
          }}
        >
          <label className="sr-only" htmlFor={`seats-${event.id}`}>
            Seats to add to {event.name}
          </label>
          <input
            id={`seats-${event.id}`}
            type="number"
            min="1"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            placeholder="50"
            className="w-16 rounded-lg border-2 border-ink/15 px-2 py-1.5 font-mono text-sm"
          />
          <button type="submit" disabled={!seats} className="rounded-lg bg-ink px-3 py-1.5 text-sm font-bold text-paper disabled:opacity-40">
            + Seats
          </button>
        </form>
        <button type="button" onClick={onEdit} className="rounded-lg border-2 border-ink px-3 py-1 text-sm font-bold">
          Edit
        </button>
        {confirmDelete ? (
          <>
            <button
              type="button"
              onClick={() => run(() => api.deleteEvent(event.id), `Deleted ${event.code}`)}
              className="rounded-lg bg-stamp px-3 py-1.5 text-sm font-bold text-white"
            >
              Confirm delete
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="text-sm font-bold underline">
              Keep
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-lg px-3 py-1.5 text-sm font-bold text-stamp hover:bg-stamp/10">
            Delete
          </button>
        )}
      </div>
    </li>
  );
}
