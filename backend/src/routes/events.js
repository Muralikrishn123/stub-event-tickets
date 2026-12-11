const express = require('express');
const eventService = require('../services/eventService');
const bookingService = require('../services/bookingService');
const { createSchema, updateSchema, searchSchema, seatsSchema } = require('../validation/eventSchemas');
const { validate } = require('../middleware/validate');
const { requireAuth, requireAdmin } = require('../middleware/auth');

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
