/**
 * The booking business rules, kept as plain functions with no Express or
 * MongoDB in them. Services call these before touching the database, and
 * they are unit tested on their own.
 */
const { ValidationError, ConflictError, ForbiddenError } = require('../errors');

function hasStarted(startsAt, now) {
  return new Date(startsAt) <= now;
}

function eventStartedError() {
  return new ConflictError('This event has already started', 'EVENT_STARTED');
}

function assertValidTicketCount(tickets, seatsAvailable) {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new ValidationError('Tickets must be a whole number of at least 1');
  }
  if (seatsAvailable === 0) {
    throw new ConflictError('This event is sold out', 'SOLD_OUT');
  }
  if (tickets > seatsAvailable) {
    throw new ConflictError(`Only ${seatsAvailable} seats are available`, 'NOT_ENOUGH_SEATS');
  }
}

function assertEventBookable(event, now) {
  if (hasStarted(event.startsAt, now)) throw eventStartedError();
}

function calculateTotal(unitPrice, tickets) {
  return Math.round(unitPrice * tickets * 100) / 100;
}

function assertCancellable(booking, userId, eventStartsAt, now) {
  if (String(booking.userId) !== String(userId)) {
    throw new ForbiddenError('Only the person who made this booking can cancel it');
  }
  if (booking.status === 'cancelled') {
    throw new ConflictError('This booking is already cancelled', 'ALREADY_CANCELLED');
  }
  if (hasStarted(eventStartsAt, now)) throw eventStartedError();
}

module.exports = {
  hasStarted,
  assertValidTicketCount,
  assertEventBookable,
  calculateTotal,
  assertCancellable,
};
