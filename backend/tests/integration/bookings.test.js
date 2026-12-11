const request = require('supertest');
const db = require('../helpers/db');
const { createApp } = require('../../src/app');
const { Event } = require('../../src/models/Event');
const { registerUser, registerAdmin, createEvent } = require('../helpers/fixtures');

const app = createApp();

beforeAll(db.connect, db.CONNECT_TIMEOUT_MS);
afterEach(db.clear);
afterAll(db.disconnect);

const as = (token) => ({ Authorization: `Bearer ${token}` });

let admin;
let alice;
let bob;

beforeEach(async () => {
  admin = await registerAdmin(app);
  alice = await registerUser(app);
  bob = await registerUser(app);
});

const book = (token, eventId, tickets) =>
  request(app).post(`/api/events/${eventId}/book`).set(as(token)).send({ tickets });

const seatsOf = async (eventId) => (await Event.findById(eventId)).seatsAvailable;

/** Moves an event into the past directly in the database. */
const startEvent = (eventId) => Event.updateOne({ _id: eventId }, { startsAt: new Date(Date.now() - 60_000) });

describe('POST /api/events/:id/book', () => {
  it('books tickets, reduces seats and stores a confirmed booking with the total', async () => {
    const event = await createEvent(app, admin.token, { price: 2000, seatsAvailable: 100 });

    const res = await book(alice.token, event.id, 3);

    expect(res.status).toBe(201);
    expect(res.body.booking).toEqual({
      id: expect.any(String),
      userId: alice.user.id,
      tickets: 3,
      unitPrice: 2000,
      totalPrice: 6000,
      status: 'confirmed',
      bookedAt: expect.any(String),
      cancelledAt: null,
      event: {
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        startsAt: event.startsAt,
      },
    });
    expect(await seatsOf(event.id)).toBe(97);
  });

  it('keeps the price paid even if the admin changes the price later', async () => {
    const event = await createEvent(app, admin.token, { price: 500 });
    await book(alice.token, event.id, 2);

    await request(app).put(`/api/events/${event.id}`).set(as(admin.token)).send({ price: 9999 });
    const mine = await request(app).get('/api/bookings/me').set(as(alice.token));

    expect(mine.body.bookings[0]).toEqual(expect.objectContaining({ unitPrice: 500, totalPrice: 1000 }));
  });

  it.each([0, -1, 1.5, '2', null, undefined])('rejects %p tickets and leaves seats unchanged', async (tickets) => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });

    const res = await book(alice.token, event.id, tickets);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects more tickets than seats available', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 5 });

    const res = await book(alice.token, event.id, 6);

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({ code: 'NOT_ENOUGH_SEATS', message: 'Only 5 seats are available' });
    expect(await seatsOf(event.id)).toBe(5);
  });

  it('lets the last seats be booked, then reports sold out', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 2 });

    expect((await book(alice.token, event.id, 2)).status).toBe(201);
    const res = await book(bob.token, event.id, 1);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SOLD_OUT');
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent(app, admin.token);
    await startEvent(event.id);

    const res = await book(alice.token, event.id, 1);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('returns 404 for an unknown event and 401 without a token', async () => {
    expect((await book(alice.token, '64b7f0c2a1b2c3d4e5f60718', 1)).status).toBe(404);
    expect((await request(app).post('/api/events/64b7f0c2a1b2c3d4e5f60718/book').send({ tickets: 1 })).status).toBe(401);
  });

  it('never oversells when many people book the last seats at the same time', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 5 });
    const buyers = await Promise.all(Array.from({ length: 10 }, () => registerUser(app)));

    // 10 people each try to book 1 ticket at once; only 5 seats exist.
    const results = await Promise.all(buyers.map((b) => book(b.token, event.id, 1)));

    const succeeded = results.filter((r) => r.status === 201);
    const refused = results.filter((r) => r.status === 409);
    expect(succeeded).toHaveLength(5);
    expect(refused).toHaveLength(5);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('never oversells when concurrent multi-ticket orders compete', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });
    const buyers = await Promise.all(Array.from({ length: 6 }, () => registerUser(app)));

    // 6 orders of 3 tickets = 18 wanted, only 10 exist: at most 3 orders can win.
    const results = await Promise.all(buyers.map((b) => book(b.token, event.id, 3)));

    const booked = results.filter((r) => r.status === 201).length;
    expect(booked).toBe(3);
    expect(await seatsOf(event.id)).toBe(1);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(as(admin.token)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event).toEqual(expect.objectContaining({ seatsAvailable: 60, totalSeats: 60 }));
  });

  it('reopens a sold out event', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 1 });
    await book(alice.token, event.id, 1);

    await request(app).post(`/api/events/${event.id}/add-seats`).set(as(admin.token)).send({ seats: 2 });

    expect((await book(bob.token, event.id, 2)).status).toBe(201);
  });

  it.each([0, -5, 2.5, 'ten'])('rejects %p seats', async (seats) => {
    const event = await createEvent(app, admin.token);

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(as(admin.token)).send({ seats });

    expect(res.status).toBe(400);
  });

  it('is admin only and 404s for unknown events', async () => {
    const event = await createEvent(app, admin.token);

    expect((await request(app).post(`/api/events/${event.id}/add-seats`).set(as(alice.token)).send({ seats: 5 })).status).toBe(403);
    expect((await request(app).post('/api/events/64b7f0c2a1b2c3d4e5f60718/add-seats').set(as(admin.token)).send({ seats: 5 })).status).toBe(404);
  });
});

describe('GET /api/bookings/me', () => {
  it('shows only my bookings, newest first', async () => {
    const e1 = await createEvent(app, admin.token);
    const e2 = await createEvent(app, admin.token);
    const first = await book(alice.token, e1.id, 1);
    const second = await book(alice.token, e2.id, 2);
    await book(bob.token, e1.id, 4);

    const res = await request(app).get('/api/bookings/me').set(as(alice.token));

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b) => b.id)).toEqual([second.body.booking.id, first.body.booking.id]);
  });

  it('still shows a booking after its event is deleted', async () => {
    const event = await createEvent(app, admin.token, { name: 'Gone Gig' });
    await book(alice.token, event.id, 1);
    await request(app).delete(`/api/events/${event.id}`).set(as(admin.token));

    const res = await request(app).get('/api/bookings/me').set(as(alice.token));

    expect(res.body.bookings[0].event.name).toBe('Gone Gig');
  });

  it('requires a token', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  const cancel = (token, bookingId) => request(app).post(`/api/bookings/${bookingId}/cancel`).set(as(token));

  it('cancels my booking and returns the seats', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });
    const { body } = await book(alice.token, event.id, 4);

    const res = await cancel(alice.token, body.booking.id);

    expect(res.status).toBe(200);
    expect(res.body.booking).toEqual(expect.objectContaining({ status: 'cancelled', cancelledAt: expect.any(String) }));
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('only lets the person who booked cancel', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });
    const { body } = await book(alice.token, event.id, 2);

    const res = await cancel(bob.token, body.booking.id);

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('does not let a booking be cancelled twice', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });
    const { body } = await book(alice.token, event.id, 2);
    await cancel(alice.token, body.booking.id);

    const res = await cancel(alice.token, body.booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns seats only once even when cancel is sent twice at the same time', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });
    const { body } = await book(alice.token, event.id, 3);

    const results = await Promise.all([cancel(alice.token, body.booking.id), cancel(alice.token, body.booking.id)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('does not allow cancelling once the event has started', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });
    const { body } = await book(alice.token, event.id, 2);
    await startEvent(event.id);

    const res = await cancel(alice.token, body.booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await cancel(alice.token, '64b7f0c2a1b2c3d4e5f60718')).status).toBe(404);
  });
});
