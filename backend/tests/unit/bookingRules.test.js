const {
  assertValidTicketCount,
  assertEventBookable,
  calculateTotal,
  assertCancellable,
} = require('../../src/domain/bookingRules');

const NOW = new Date('2026-12-12T10:00:00Z');
const future = new Date('2026-12-20T18:00:00Z');
const past = new Date('2026-12-01T18:00:00Z');

describe('assertValidTicketCount', () => {
  it('accepts a whole number between 1 and the seats available', () => {
    expect(() => assertValidTicketCount(1, 10)).not.toThrow();
    expect(() => assertValidTicketCount(10, 10)).not.toThrow();
  });

  it.each([0, -2, 1.5, NaN, '2', null, undefined])('rejects %p tickets', (tickets) => {
    expect(() => assertValidTicketCount(tickets, 10)).toThrow(
      expect.objectContaining({ status: 400, code: 'VALIDATION_ERROR' }),
    );
  });

  it('rejects more tickets than seats available and says how many are left', () => {
    expect(() => assertValidTicketCount(4, 3)).toThrow(
      expect.objectContaining({
        status: 409,
        code: 'NOT_ENOUGH_SEATS',
        message: 'Only 3 seats are available',
      }),
    );
  });

  it('reports a sold out event clearly', () => {
    expect(() => assertValidTicketCount(1, 0)).toThrow(
      expect.objectContaining({ code: 'SOLD_OUT' }),
    );
  });
});

describe('assertEventBookable', () => {
  it('allows booking an event that has not started', () => {
    expect(() => assertEventBookable({ startsAt: future }, NOW)).not.toThrow();
  });

  it('rejects an event whose date and time have passed', () => {
    expect(() => assertEventBookable({ startsAt: past }, NOW)).toThrow(
      expect.objectContaining({ status: 409, code: 'EVENT_STARTED' }),
    );
  });

  it('rejects an event starting exactly now', () => {
    expect(() => assertEventBookable({ startsAt: NOW }, NOW)).toThrow(
      expect.objectContaining({ code: 'EVENT_STARTED' }),
    );
  });
});

describe('calculateTotal', () => {
  it('multiplies the ticket price by the number of tickets', () => {
    expect(calculateTotal(2000, 3)).toBe(6000);
  });

  it('avoids floating point noise on decimal prices', () => {
    expect(calculateTotal(19.99, 3)).toBe(59.97);
  });
});

describe('assertCancellable', () => {
  const booking = { userId: 'u1', status: 'confirmed' };

  it('lets the owner cancel a confirmed booking before the event starts', () => {
    expect(() => assertCancellable(booking, 'u1', future, NOW)).not.toThrow();
  });

  it('forbids cancelling somebody else’s booking', () => {
    expect(() => assertCancellable(booking, 'u2', future, NOW)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });

  it('rejects cancelling a booking twice', () => {
    expect(() =>
      assertCancellable({ ...booking, status: 'cancelled' }, 'u1', future, NOW),
    ).toThrow(expect.objectContaining({ status: 409, code: 'ALREADY_CANCELLED' }));
  });

  it('rejects cancelling once the event has started', () => {
    expect(() => assertCancellable(booking, 'u1', past, NOW)).toThrow(
      expect.objectContaining({ status: 409, code: 'EVENT_STARTED' }),
    );
  });
});
