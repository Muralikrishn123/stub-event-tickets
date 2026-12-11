import { describe, it, expect } from 'vitest';
import { getBookability, maxTicketsFor, formatPrice, canCancel } from './eventStatus';

const NOW = new Date('2026-12-12T10:00:00Z');
const upcoming = { startsAt: '2026-12-20T18:00:00Z', seatsAvailable: 40 };

describe('getBookability', () => {
  it('is bookable when seats remain and the event has not started', () => {
    expect(getBookability(upcoming, NOW)).toEqual({ canBook: true, reason: null });
  });

  it('is not bookable when sold out', () => {
    expect(getBookability({ ...upcoming, seatsAvailable: 0 }, NOW)).toEqual({
      canBook: false,
      reason: 'sold-out',
    });
  });

  it('is not bookable once the event has started, even with seats left', () => {
    expect(getBookability({ ...upcoming, startsAt: '2026-12-12T09:00:00Z' }, NOW)).toEqual({
      canBook: false,
      reason: 'started',
    });
  });
});

describe('maxTicketsFor', () => {
  it('caps a single order at 10 tickets', () => {
    expect(maxTicketsFor({ seatsAvailable: 40 })).toBe(10);
  });

  it('never allows more than the seats available', () => {
    expect(maxTicketsFor({ seatsAvailable: 3 })).toBe(3);
  });
});

describe('canCancel', () => {
  const booking = { status: 'confirmed', event: { startsAt: '2026-12-20T18:00:00Z' } };

  it('allows cancelling a confirmed booking before the event', () => {
    expect(canCancel(booking, NOW)).toBe(true);
  });

  it('does not allow cancelling a cancelled booking or a started event', () => {
    expect(canCancel({ ...booking, status: 'cancelled' }, NOW)).toBe(false);
    expect(canCancel({ ...booking, event: { startsAt: '2026-12-01T00:00:00Z' } }, NOW)).toBe(false);
  });
});

describe('formatPrice', () => {
  it('formats rupees the Indian way', () => {
    expect(formatPrice(125000)).toBe('₹1,25,000');
    expect(formatPrice(499.5)).toBe('₹499.50');
  });
});
