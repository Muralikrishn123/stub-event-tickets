/**
 * Booking, cancellation and seat changes.
 *
 * Overselling is prevented without transactions: the seat count only ever
 * changes through a single atomic MongoDB update whose filter includes the
 * condition ("at least N seats left", "booking still confirmed"). If two
 * requests race, MongoDB applies the update to at most the documents that
 * still match, so the loser gets `null` back and is refused.
 */
const { Event } = require('../models/Event');
const { Booking } = require('../models/Booking');
const { NotFoundError, ConflictError } = require('../errors');
const rules = require('../domain/bookingRules');

function snapshot(event) {
  return {
    id: String(event._id),
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
  };
}

/** Booking JSON, with the event's current details when it still exists. */
function present(booking, liveEvent) {
  const json = booking.toJSON();
  json.userId = String(json.userId);
  json.event = { ...json.event, ...(liveEvent ? snapshot(liveEvent) : {}) };
  return json;
}

async function book({ userId, eventId, tickets }, now = new Date()) {
  // Reject a bad ticket count before touching the database.
  rules.assertValidTicketCount(tickets, Number.MAX_SAFE_INTEGER);

  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  rules.assertEventBookable(event, now);
  rules.assertValidTicketCount(tickets, event.seatsAvailable);

  // The atomic step: take the seats only if they are still there.
  const updated = await Event.findOneAndUpdate(
    { _id: event._id, seatsAvailable: { $gte: tickets }, startsAt: { $gt: now } },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after' },
  );

  if (!updated) {
    // Someone else got there first: report why, using fresh data.
    const latest = await Event.findById(eventId);
    if (!latest) throw new NotFoundError('Event not found');
    rules.assertEventBookable(latest, now);
    rules.assertValidTicketCount(tickets, latest.seatsAvailable);
    throw new ConflictError('Those seats were just taken, please try again', 'NOT_ENOUGH_SEATS');
  }

  try {
    const booking = await Booking.create({
      userId,
      eventId: updated._id,
      event: snapshot(updated),
      tickets,
      unitPrice: updated.price,
      totalPrice: rules.calculateTotal(updated.price, tickets),
      bookedAt: now,
    });
    return present(booking, updated);
  } catch (err) {
    // Saving the booking failed: put the seats back so none are lost.
    await Event.updateOne({ _id: updated._id }, { $inc: { seatsAvailable: tickets } });
    throw err;
  }
}

async function cancel({ userId, bookingId }, now = new Date()) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new NotFoundError('Booking not found');

  const event = await Event.findById(booking.eventId);
  const startsAt = event ? event.startsAt : booking.event.startsAt;
  rules.assertCancellable(booking, userId, startsAt, now);

  // Flip the status only if it is still confirmed, so a double click or two
  // parallel requests can never return the seats twice.
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: now },
    { returnDocument: 'after' },
  );
  if (!cancelled) throw new ConflictError('This booking is already cancelled', 'ALREADY_CANCELLED');

  if (event) {
    await Event.updateOne({ _id: event._id }, { $inc: { seatsAvailable: booking.tickets } });
  }
  return present(cancelled, event);
}

async function listForUser(userId) {
  const bookings = await Booking.find({ userId }).sort({ bookedAt: -1, _id: -1 });
  const events = await Event.find({ _id: { $in: bookings.map((b) => b.eventId) } });
  const byId = new Map(events.map((e) => [String(e._id), e]));
  return bookings.map((b) => present(b, byId.get(String(b.eventId))));
}

async function addSeats(eventId, seats) {
  const event = await Event.findByIdAndUpdate(
    eventId,
    { $inc: { seatsAvailable: seats, totalSeats: seats } },
    { returnDocument: 'after' },
  );
  if (!event) throw new NotFoundError('Event not found');
  return event.toJSON();
}

module.exports = { book, cancel, listForUser, addSeats };
