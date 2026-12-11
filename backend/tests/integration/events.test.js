const request = require('supertest');
const db = require('../helpers/db');
const { createApp } = require('../../src/app');
const { inDays, eventData, registerUser, registerAdmin, createEvent } = require('../helpers/fixtures');

const app = createApp();

beforeAll(db.connect, db.CONNECT_TIMEOUT_MS);
afterEach(db.clear);
afterAll(db.disconnect);

let admin;
let user;

beforeEach(async () => {
  admin = await registerAdmin(app);
  user = await registerUser(app);
});

const as = (token) => ({ Authorization: `Bearer ${token}` });

describe('POST /api/events', () => {
  it('lets an admin create an event with every required field', async () => {
    const data = eventData({ code: 'cld-26', price: 4500, seatsAvailable: 500 });

    const res = await request(app).post('/api/events').set(as(admin.token)).send(data);

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({
      id: expect.any(String),
      code: 'CLD-26',
      name: data.name,
      venue: data.venue,
      category: 'concert',
      startsAt: data.startsAt,
      price: 4500,
      seatsAvailable: 500,
      totalSeats: 500,
      imageUrl: null,
    });
  });

  it('forbids non-admins', async () => {
    const res = await request(app).post('/api/events').set(as(user.token)).send(eventData());

    expect(res.status).toBe(403);
  });

  it('requires a token', async () => {
    const res = await request(app).post('/api/events').send(eventData());

    expect(res.status).toBe(401);
  });

  it('rejects a duplicate event code with a clear error, ignoring case', async () => {
    await createEvent(app, admin.token, { code: 'IPL-FINAL' });

    const res = await request(app)
      .post('/api/events')
      .set(as(admin.token))
      .send(eventData({ code: 'ipl-final' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'DUPLICATE_EVENT_CODE',
      message: 'Event code IPL-FINAL is already in use',
    });
  });

  it.each([
    ['an unknown category', { category: 'circus' }, 'category'],
    ['a negative price', { price: -1 }, 'price'],
    ['fractional seats', { seatsAvailable: 2.5 }, 'seatsAvailable'],
    ['an invalid date', { startsAt: 'next friday' }, 'startsAt'],
    ['a missing name', { name: '' }, 'name'],
  ])('rejects %s', async (_, override, field) => {
    const res = await request(app).post('/api/events').set(as(admin.token)).send(eventData(override));

    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
  });
});

describe('event images', () => {
  const photo = 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200';

  it('stores an optional https image URL on create', async () => {
    const res = await request(app).post('/api/events').set(as(admin.token)).send(eventData({ imageUrl: photo }));

    expect(res.status).toBe(201);
    expect(res.body.event.imageUrl).toBe(photo);
  });

  it('returns imageUrl as null when no image is given', async () => {
    const event = await createEvent(app, admin.token);

    expect(event.imageUrl).toBeNull();
  });

  it.each(['javascript:alert(1)', 'http://insecure.example.com/a.jpg', 'not a url'])(
    'rejects %p as an image URL',
    async (imageUrl) => {
      const res = await request(app).post('/api/events').set(as(admin.token)).send(eventData({ imageUrl }));

      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'imageUrl' })]));
    },
  );

  it('lets an admin change or remove the image', async () => {
    const event = await createEvent(app, admin.token, { imageUrl: photo });

    const changed = await request(app).put(`/api/events/${event.id}`).set(as(admin.token)).send({ imageUrl: `${photo}&v=2` });
    const removed = await request(app).put(`/api/events/${event.id}`).set(as(admin.token)).send({ imageUrl: null });

    expect(changed.body.event.imageUrl).toBe(`${photo}&v=2`);
    expect(removed.status).toBe(200);
    expect(removed.body.event.imageUrl).toBeNull();
  });
});

describe('GET /api/events', () => {
  it('requires a token', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });

  it('lists only upcoming events, soonest first', async () => {
    const later = await createEvent(app, admin.token, { startsAt: inDays(20) });
    const sooner = await createEvent(app, admin.token, { startsAt: inDays(2) });
    await createEvent(app, admin.token, { startsAt: inDays(-1) });

    const res = await request(app).get('/api/events').set(as(user.token));

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.id)).toEqual([sooner.id, later.id]);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await createEvent(app, admin.token, { code: 'A', name: 'Sunburn Arena', venue: 'Gachibowli, Hyderabad', category: 'concert', price: 2000, startsAt: inDays(5) });
    await createEvent(app, admin.token, { code: 'B', name: 'React India', venue: 'Goa', category: 'conference', price: 8000, startsAt: inDays(15) });
    await createEvent(app, admin.token, { code: 'C', name: 'Hamlet', venue: 'Ravindra Bharathi, Hyderabad', category: 'theatre', price: 500, startsAt: inDays(25) });
    await createEvent(app, admin.token, { code: 'D', name: 'Old Sunburn', venue: 'Hyderabad', category: 'concert', price: 100, startsAt: inDays(-3) });
  });

  const search = (query) => request(app).get('/api/events/search').query(query).set(as(user.token));
  const codes = (res) => res.body.events.map((e) => e.code);

  it('matches part of the name, ignoring case, and skips past events', async () => {
    expect(codes(await search({ q: 'sUnBuRn' }))).toEqual(['A']);
  });

  it('filters by venue', async () => {
    expect(codes(await search({ venue: 'hyderabad' }))).toEqual(['A', 'C']);
  });

  it('filters by category', async () => {
    expect(codes(await search({ category: 'conference' }))).toEqual(['B']);
  });

  it('filters by date range', async () => {
    expect(codes(await search({ from: inDays(10), to: inDays(20) }))).toEqual(['B']);
  });

  it('filters by price range', async () => {
    expect(codes(await search({ minPrice: 1000, maxPrice: 5000 }))).toEqual(['A']);
  });

  it('combines filters', async () => {
    expect(codes(await search({ venue: 'Hyderabad', maxPrice: 1000 }))).toEqual(['C']);
  });

  it('treats regex characters in the search text literally', async () => {
    const res = await search({ q: '.*' });

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual([]);
  });

  it('rejects a min price above the max price', async () => {
    const res = await search({ minPrice: 500, maxPrice: 100 });

    expect(res.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update an event', async () => {
    const event = await createEvent(app, admin.token);

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(as(admin.token))
      .send({ name: 'Renamed', price: 999 });

    expect(res.status).toBe(200);
    expect(res.body.event).toEqual(expect.objectContaining({ name: 'Renamed', price: 999, code: event.code }));
  });

  it('rejects changing the code to one another event already uses', async () => {
    await createEvent(app, admin.token, { code: 'TAKEN' });
    const event = await createEvent(app, admin.token, { code: 'MINE' });

    const res = await request(app).put(`/api/events/${event.id}`).set(as(admin.token)).send({ code: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('allows saving an event with its own unchanged code', async () => {
    const event = await createEvent(app, admin.token, { code: 'SAME' });

    const res = await request(app).put(`/api/events/${event.id}`).set(as(admin.token)).send({ code: 'SAME', name: 'X' });

    expect(res.status).toBe(200);
  });

  it('does not let seats be edited directly (use add-seats)', async () => {
    const event = await createEvent(app, admin.token, { seatsAvailable: 10 });

    const res = await request(app).put(`/api/events/${event.id}`).set(as(admin.token)).send({ seatsAvailable: 9999 });

    expect(res.status).toBe(400);
  });

  it('forbids non-admins and returns 404 for unknown ids', async () => {
    const event = await createEvent(app, admin.token);

    expect((await request(app).put(`/api/events/${event.id}`).set(as(user.token)).send({ name: 'x' })).status).toBe(403);
    expect((await request(app).put('/api/events/64b7f0c2a1b2c3d4e5f60718').set(as(admin.token)).send({ name: 'x' })).status).toBe(404);
    expect((await request(app).put('/api/events/not-an-id').set(as(admin.token)).send({ name: 'x' })).status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await createEvent(app, admin.token);

    const res = await request(app).delete(`/api/events/${event.id}`).set(as(admin.token));
    const list = await request(app).get('/api/events').set(as(user.token));

    expect(res.status).toBe(204);
    expect(list.body.events).toEqual([]);
  });

  it('forbids non-admins', async () => {
    const event = await createEvent(app, admin.token);

    expect((await request(app).delete(`/api/events/${event.id}`).set(as(user.token))).status).toBe(403);
  });

  it('returns 404 when the event does not exist', async () => {
    expect((await request(app).delete('/api/events/64b7f0c2a1b2c3d4e5f60718').set(as(admin.token))).status).toBe(404);
  });
});
