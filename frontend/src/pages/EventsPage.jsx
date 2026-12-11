import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import BookingSheet from '../components/BookingSheet';
import EventStub from '../components/EventStub';
import FeaturedEvent from '../components/FeaturedEvent';
import FilterBar, { EMPTY_FILTERS, hasFilters } from '../components/FilterBar';
import PageHeader from '../components/PageHeader';
import useNow from '../hooks/useNow';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { pickFeatured } from '../lib/featured';

const SEARCH_DELAY_MS = 250;

/** Turns form values into API params: dates become a full-day range. */
function toSearchParams(filters) {
  return {
    ...filters,
    from: filters.from ? new Date(`${filters.from}T00:00:00`).toISOString() : '',
    to: filters.to ? new Date(`${filters.to}T23:59:59`).toISOString() : '',
  };
}

export default function EventsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const now = useNow();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (current) => {
    try {
      const data = hasFilters(current)
        ? await api.searchEvents(toSearchParams(current))
        : await api.listEvents();
      setEvents(data.events);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Debounce typing so every keystroke does not hit the API.
  useEffect(() => {
    const id = setTimeout(() => load(filters), SEARCH_DELAY_MS);
    return () => clearTimeout(id);
  }, [filters, load]);

  // Feature the hottest event only on the unfiltered list, so search results stay focused.
  const featured = !hasFilters(filters) && events ? pickFeatured(events, now) : null;

  async function book(event, tickets) {
    const { booking } = await api.book(event.id, tickets);
    toast.show(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}`);
    // Refresh so the seat gauge shows the new count.
    load(filters);
    return booking;
  }

  return (
    <section>
      <PageHeader
        kicker={`Hello, ${user.name.split(' ')[0]}`}
        title="What’s on"
        subtitle="Concerts, conferences, matches and plays. Grab a stub before they’re gone."
      />

      {featured && <FeaturedEvent event={featured} onBook={setSelected} />}

      <FilterBar filters={filters} onChange={setFilters} />

      {error && (
        <p role="alert" className="mb-6 rounded-lg bg-stamp/10 px-4 py-3 font-semibold text-stamp-dark">
          {error}
        </p>
      )}

      {events === null && !error && <SkeletonList />}

      {events?.length === 0 && (
        <div className="rounded-3xl border-2 border-dashed border-ink/20 p-12 text-center">
          <p className="text-2xl font-extrabold">Nothing on that bill</p>
          <p className="mt-2 text-ink-soft">
            {hasFilters(filters) ? 'Try loosening your filters.' : 'No upcoming events yet. Check back soon.'}
          </p>
        </div>
      )}

      <div className="grid gap-6">
        {events?.map((event, i) => (
          <EventStub
            key={event.id}
            event={event}
            now={now}
            onBook={setSelected}
            style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
          />
        ))}
      </div>

      {selected && <BookingSheet event={selected} onConfirm={book} onClose={() => setSelected(null)} />}
    </section>
  );
}

function SkeletonList() {
  return (
    <div className="grid gap-6" aria-label="Loading events">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-52 animate-pulse rounded-2xl bg-paper-deep" />
      ))}
    </div>
  );
}
