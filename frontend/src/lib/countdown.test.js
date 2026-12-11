import { describe, it, expect } from 'vitest';
import { splitCountdown } from './dates';
import { pickFeatured, soldPercent } from './featured';

describe('splitCountdown', () => {
  it('splits the time left into days, hours, minutes and seconds', () => {
    const now = new Date('2026-12-12T00:00:00Z');
    expect(splitCountdown('2026-12-14T03:04:05Z', now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
  });

  it('returns null once the time has passed', () => {
    const now = new Date('2026-12-12T00:00:00Z');
    expect(splitCountdown('2026-12-11T23:59:59Z', now)).toBeNull();
  });
});

describe('soldPercent', () => {
  it('works out how full the house is', () => {
    expect(soldPercent({ seatsAvailable: 25, totalSeats: 100 })).toBe(75);
    expect(soldPercent({ seatsAvailable: 10 })).toBe(0);
  });
});

describe('pickFeatured', () => {
  const now = new Date('2026-12-12T00:00:00Z');
  const ev = (id, seatsAvailable, totalSeats, startsAt = '2026-12-20T10:00:00Z') => ({ id, seatsAvailable, totalSeats, startsAt });

  it('features the bookable event selling fastest', () => {
    const events = [ev('a', 90, 100), ev('b', 20, 100), ev('c', 0, 100)];
    expect(pickFeatured(events, now).id).toBe('b');
  });

  it('skips events that have started or sold out', () => {
    const events = [ev('a', 1, 100, '2026-12-11T10:00:00Z'), ev('b', 0, 100), ev('c', 50, 100)];
    expect(pickFeatured(events, now).id).toBe('c');
  });

  it('returns null when nothing can be booked', () => {
    expect(pickFeatured([ev('a', 0, 10)], now)).toBeNull();
  });
});
