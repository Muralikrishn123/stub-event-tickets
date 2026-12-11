const { Event } = require('../models/Event');
const { ConflictError, NotFoundError } = require('../errors');

function duplicateCode(code) {
  return new ConflictError(`Event code ${code} is already in use`, 'DUPLICATE_EVENT_CODE');
}

/** Saves through `write`, turning a unique-index clash on `code` into a clear 409. */
async function withUniqueCode(code, write) {
  try {
    return await write();
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.code) throw duplicateCode(code);
    throw err;
  }
}

async function findOrThrow(id) {
  const event = await Event.findById(id);
  if (!event) throw new NotFoundError('Event not found');
  return event;
}

async function create(data) {
  if (await Event.exists({ code: data.code })) throw duplicateCode(data.code);
  const event = await withUniqueCode(data.code, () =>
    Event.create({ ...data, totalSeats: data.seatsAvailable }),
  );
  return event.toJSON();
}

async function update(id, changes) {
  const event = await findOrThrow(id);
  if (changes.code && (await Event.exists({ code: changes.code, _id: { $ne: event._id } }))) {
    throw duplicateCode(changes.code);
  }
  event.set(changes);
  await withUniqueCode(changes.code, () => event.save());
  return event.toJSON();
}

async function remove(id) {
  const { deletedCount } = await Event.deleteOne({ _id: id });
  if (!deletedCount) throw new NotFoundError('Event not found');
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Upcoming events only, soonest first, narrowed by any filters given. */
async function search(filters = {}, now = new Date()) {
  const { q, venue, category, from, to, minPrice, maxPrice } = filters;
  // Never return events that have already started, even if `from` is in the past.
  const query = { startsAt: from && from > now ? { $gte: from } : { $gt: now } };
  if (to) query.startsAt.$lte = to;
  if (q) query.name = { $regex: escapeRegex(q), $options: 'i' };
  if (venue) query.venue = { $regex: escapeRegex(venue), $options: 'i' };
  if (category) query.category = category;
  if (minPrice !== undefined || maxPrice !== undefined) {
    query.price = {};
    if (minPrice !== undefined) query.price.$gte = minPrice;
    if (maxPrice !== undefined) query.price.$lte = maxPrice;
  }

  const events = await Event.find(query).sort({ startsAt: 1 });
  return events.map((e) => e.toJSON());
}

module.exports = { create, update, remove, search, findOrThrow };
