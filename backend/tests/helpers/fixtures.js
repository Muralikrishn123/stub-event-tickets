/** Small builders shared by the integration tests. */
const request = require('supertest');
const { User } = require('../../src/models/User');

const DAY = 24 * 60 * 60 * 1000;

function inDays(days) {
  return new Date(Date.now() + days * DAY).toISOString();
}

let counter = 0;

function eventData(overrides = {}) {
  counter += 1;
  return {
    code: `EVT-${counter}`,
    name: `Test Event ${counter}`,
    venue: 'HITEX Exhibition Centre, Hyderabad',
    category: 'concert',
    startsAt: inDays(10),
    price: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

async function registerUser(app, overrides = {}) {
  counter += 1;
  const body = {
    name: `User ${counter}`,
    email: `user${counter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user, password: body.password };
}

async function registerAdmin(app) {
  const { token, user } = await registerUser(app);
  await User.updateOne({ _id: user.id }, { role: 'admin' });
  // Log in again so the token carries the admin role.
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: 'password123' });
  return { token: res.body.token, user: res.body.user, oldToken: token };
}

async function createEvent(app, adminToken, overrides = {}) {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(eventData(overrides));
  if (res.status !== 201) throw new Error(`createEvent failed: ${JSON.stringify(res.body)}`);
  return res.body.event;
}

module.exports = { DAY, inDays, eventData, registerUser, registerAdmin, createEvent };
