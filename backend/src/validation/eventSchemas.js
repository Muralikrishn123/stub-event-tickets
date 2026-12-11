/** Request schemas for the events API. Routes stay focused on HTTP flow. */
const { z } = require('zod');
const { CATEGORIES } = require('../models/Event');

const isoDate = z.coerce.date({ error: 'Enter a valid date and time' });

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
  category: z.enum(CATEGORIES, { error: `Category must be one of ${CATEGORIES.join(', ')}` }),
  startsAt: isoDate,
  price: z.number({ error: 'Price must be a number' }).min(0, 'Price cannot be negative'),
  // Only https URLs, so a stored link can never run script or load mixed content.
  imageUrl: z.preprocess(
    (v) => (v === '' ? null : v),
    z.url({ protocol: /^https$/, error: 'Image must be an https:// link' }).max(1000).nullable().optional(),
  ),
};

const createSchema = z.object({
  ...eventFields,
  seatsAvailable: z
    .number({ error: 'Seats must be a number' })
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
    .number({ error: (issue) => (issue.input === undefined ? 'Seats is required' : 'Seats must be a number') })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat'),
});

module.exports = { createSchema, updateSchema, searchSchema, seatsSchema };
