const express = require('express');
const authService = require('../services/authService');
const { validate } = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../validation/authSchemas');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', validate(registerSchema), async (req, res) => {
  res.status(201).json(await authService.register(req.valid.body));
});

router.post('/login', validate(loginSchema), async (req, res) => {
  res.json(await authService.login(req.valid.body));
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: await authService.getUser(req.user.id) });
});

module.exports = router;
