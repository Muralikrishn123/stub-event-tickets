import { getBookability } from './eventStatus';

/** Percentage of all seats already sold (0–100). */
export function soldPercent(event) {
  const total = Math.max(event.totalSeats ?? event.seatsAvailable, event.seatsAvailable, 1);
  return Math.round(((total - event.seatsAvailable) / total) * 100);
}

/** The bookable event selling fastest, or the soonest one on a tie; null if none can be booked. */
export function pickFeatured(events, now = new Date()) {
  const bookable = events.filter((e) => getBookability(e, now).canBook);
  if (bookable.length === 0) return null;
  return [...bookable].sort(
    (a, b) => soldPercent(b) - soldPercent(a) || new Date(a.startsAt) - new Date(b.startsAt),
  )[0];
}
