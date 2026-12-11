const express = require('express');
const bookingService = require('../services/bookingService');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/me', async (req, res) => {
  res.json({ bookings: await bookingService.listForUser(req.user.id) });
});

router.post('/:id/cancel', async (req, res) => {
  const booking = await bookingService.cancel({ userId: req.user.id, bookingId: req.params.id });
  res.json({ booking });
});

module.exports = router;
