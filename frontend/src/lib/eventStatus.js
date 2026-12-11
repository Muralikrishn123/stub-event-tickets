/** UI-side mirrors of the backend rules, used to enable or disable buttons. */

export const MAX_TICKETS_PER_ORDER = 10;

export function hasStarted(startsAt, now = new Date()) {
  return new Date(startsAt) <= now;
}

export function getBookability(event, now = new Date()) {
  if (hasStarted(event.startsAt, now)) return { canBook: false, reason: 'started' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'sold-out' };
  return { canBook: true, reason: null };
}

export function maxTicketsFor(event) {
  return Math.min(MAX_TICKETS_PER_ORDER, event.seatsAvailable);
}

export function canCancel(booking, now = new Date()) {
  return booking.status === 'confirmed' && !hasStarted(booking.event.startsAt, now);
}

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(amount) {
  // Show paise only when there are any, so ₹1,25,000 stays clean.
  if (Number.isInteger(amount)) return rupees.format(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
}
