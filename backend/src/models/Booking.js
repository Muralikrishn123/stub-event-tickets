const mongoose = require('mongoose');
const { cleanJSON } = require('./toJSON');

const STATUSES = ['confirmed', 'cancelled'];

const bookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    // A copy of the event as it was when booked, so the ticket still makes
    // sense if the event is later edited or deleted.
    event: {
      id: { type: String, required: true },
      code: { type: String, required: true },
      name: { type: String, required: true },
      venue: { type: String, required: true },
      category: { type: String, required: true },
      startsAt: { type: Date, required: true },
    },
    tickets: { type: Number, required: true, min: 1 },
    // Ticket price at the time of booking; later price changes do not affect it.
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: 'confirmed' },
    bookedAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: cleanJSON(['eventId', 'createdAt', 'updatedAt']) },
);

const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);

module.exports = { Booking, STATUSES };
