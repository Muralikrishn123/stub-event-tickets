const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { User } = require('../models/User');
const { ConflictError, UnauthorizedError, NotFoundError } = require('../errors');

function issueToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function session(user) {
  return { token: issueToken(user), user: user.toJSON() };
}

async function register({ name, email, password }) {
  if (await User.exists({ email })) {
    throw new ConflictError('An account with this email already exists', 'EMAIL_TAKEN');
  }
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  try {
    // Role is never taken from the request: every new account is a plain user.
    const user = await User.create({ name, email, passwordHash, role: 'user' });
    return session(user);
  } catch (err) {
    // Two registrations racing for the same email: the unique index decides.
    if (err.code === 11000) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_TAKEN');
    }
    throw err;
  }
}

async function login({ email, password }) {
  const user = await User.findOne({ email });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  // Same message either way, so the API does not reveal which emails exist.
  if (!ok) throw new UnauthorizedError('Email or password is incorrect');
  return session(user);
}

async function getUser(id) {
  const user = await User.findById(id);
  if (!user) throw new NotFoundError('User not found');
  return user.toJSON();
}

module.exports = { register, login, getUser };
