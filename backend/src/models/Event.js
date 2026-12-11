const mongoose = require('mongoose');
const { cleanJSON } = require('./toJSON');

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const eventSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    startsAt: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    // Seats still on sale. Changed only by atomic $inc updates (book, cancel, add seats).
    seatsAvailable: { type: Number, required: true, min: 0 },
    // Every seat ever put on sale; used for the "sold" gauge.
    totalSeats: { type: Number, required: true, min: 0 },
    // Optional photo shown on the ticket; the frontend draws artwork when it is missing.
    imageUrl: { type: String, default: null },
  },
  { timestamps: true, toJSON: cleanJSON(['createdAt', 'updatedAt']) },
);

eventSchema.index({ startsAt: 1 });

const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);

module.exports = { Event, CATEGORIES };
