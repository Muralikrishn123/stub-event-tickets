/**
 * Property-based test: fast-check generates hundreds of random sequences of
 * book / cancel / add-seats operations and checks that, whatever happens,
 * the seat count never goes negative and always balances:
 *
 *   seats available = starting seats + seats added - tickets in confirmed bookings
 */
const fc = require('fast-check');
const {
  assertValidTicketCount,
  assertCancellable,
} = require('../../src/domain/bookingRules');

const NOW = new Date('2026-12-12T10:00:00Z');
const STARTS_AT = new Date('2026-12-31T20:00:00Z');

const operation = fc.oneof(
  fc.record({ type: fc.constant('book'), user: fc.constantFrom('a', 'b'), tickets: fc.integer({ min: -2, max: 12 }) }),
  fc.record({ type: fc.constant('cancel'), user: fc.constantFrom('a', 'b'), index: fc.nat(30) }),
  fc.record({ type: fc.constant('addSeats'), seats: fc.integer({ min: 1, max: 20 }) }),
);

function run(initialSeats, operations) {
  const state = { seats: initialSeats, added: 0, bookings: [] };

  for (const op of operations) {
    try {
      if (op.type === 'book') {
        assertValidTicketCount(op.tickets, state.seats);
        state.seats -= op.tickets;
        state.bookings.push({ userId: op.user, tickets: op.tickets, status: 'confirmed' });
      } else if (op.type === 'cancel') {
        const booking = state.bookings[op.index];
        if (!booking) continue;
        assertCancellable(booking, op.user, STARTS_AT, NOW);
        booking.status = 'cancelled';
        state.seats += booking.tickets;
      } else {
        state.seats += op.seats;
        state.added += op.seats;
      }
    } catch (err) {
      // A rejected operation must be a known business error and change nothing.
      expect(err.status).toBeGreaterThanOrEqual(400);
    }
  }
  return state;
}

describe('seat invariants (property-based)', () => {
  it('never oversells and always balances the seat count', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 30 }), fc.array(operation, { maxLength: 60 }), (initial, ops) => {
        const state = run(initial, ops);
        const confirmed = state.bookings
          .filter((b) => b.status === 'confirmed')
          .reduce((sum, b) => sum + b.tickets, 0);

        expect(state.seats).toBeGreaterThanOrEqual(0);
        expect(state.seats).toBe(initial + state.added - confirmed);
      }),
      { numRuns: 500 },
    );
  });
});
