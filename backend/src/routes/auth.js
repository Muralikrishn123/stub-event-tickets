const express = require('express');
const { z } = require('zod');
const authService = require('../services/authService');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');

const email = z.string().trim().toLowerCase().email('Enter a valid email address');

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email,
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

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
