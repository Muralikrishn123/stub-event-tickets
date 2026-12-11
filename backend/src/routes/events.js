const express = require('express');
const { z } = require('zod');
const eventService = require('../services/eventService');
const bookingService = require('../services/bookingService');
const { CATEGORIES } = require('../models/Event');
const { validate } = require('../middleware/validate');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const isoDate = z.coerce.date({ errorMap: () => ({ message: 'Enter a valid date and time' }) });

const eventFields = {
  code: z
    .string()
    .trim()
    .min(1, 'Event code is required')
    .max(30)
    .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers and dashes only')
    .transform((c) => c.toUpperCase()),
  name: z.string().trim().min(1, 'Name is required').max(120),
  venue: z.string().trim().min(1, 'Venue is required').max(160),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: `Category must be one of ${CATEGORIES.join(', ')}` }) }),
  startsAt: isoDate,
  price: z.number({ invalid_type_error: 'Price must be a number' }).min(0, 'Price cannot be negative'),
};

const createSchema = z.object({
  ...eventFields,
  seatsAvailable: z
    .number({ invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative'),
});

// Seats are deliberately not editable here: they change only through
// bookings, cancellations and add-seats, so the count always adds up.
const updateSchema = z
  .object(eventFields)
  .partial()
  .strict()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update');

const optionalNumber = z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().min(0).optional());
const optionalDate = z.preprocess((v) => (v === '' ? undefined : v), isoDate.optional());
const optionalText = z.string().trim().max(120).optional();

const searchSchema = z
  .object({
    q: optionalText,
    venue: optionalText,
    category: z.preprocess((v) => (v === '' ? undefined : v), z.enum(CATEGORIES).optional()),
    from: optionalDate,
    to: optionalDate,
    minPrice: optionalNumber,
    maxPrice: optionalNumber,
  })
  .refine((f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice, {
    message: 'Min price cannot be more than max price',
    path: ['minPrice'],
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    message: 'The start date must be before the end date',
    path: ['from'],
  });

const seatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a number', required_error: 'Seats is required' })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat'),
});

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  res.json({ events: await eventService.search() });
});

router.get('/search', validate(searchSchema, 'query'), async (req, res) => {
  res.json({ events: await eventService.search(req.valid.query) });
});

router.post('/', requireAdmin, validate(createSchema), async (req, res) => {
  res.status(201).json({ event: await eventService.create(req.valid.body) });
});

router.put('/:id', requireAdmin, validate(updateSchema), async (req, res) => {
  res.json({ event: await eventService.update(req.params.id, req.valid.body) });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  await eventService.remove(req.params.id);
  res.status(204).end();
});

// The ticket count is checked by the booking rules (domain layer), which own
// the "whole number, at least 1, no more than the seats left" rule.
router.post('/:id/book', async (req, res) => {
  const booking = await bookingService.book({
    userId: req.user.id,
    eventId: req.params.id,
    tickets: req.body?.tickets,
  });
  res.status(201).json({ booking });
});

router.post('/:id/add-seats', requireAdmin, validate(seatsSchema), async (req, res) => {
  res.json({ event: await bookingService.addSeats(req.params.id, req.valid.body.seats) });
});

module.exports = router;
