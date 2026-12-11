const request = require('supertest');
const jwt = require('jsonwebtoken');
const db = require('../helpers/db');
const { createApp } = require('../../src/app');

const app = createApp();

beforeAll(db.connect, db.CONNECT_TIMEOUT_MS);
afterEach(db.clear);
afterAll(db.disconnect);

const alice = { name: 'Alice Rao', email: 'alice@example.com', password: 'password123' };

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without the password', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Alice Rao',
      email: 'alice@example.com',
      role: 'user',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('normalises the email so the same address cannot register twice', async () => {
    await request(app).post('/api/auth/register').send(alice);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...alice, email: '  ALICE@example.com ' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('never lets a client register itself as an admin', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...alice, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it.each([
    [{ ...alice, email: 'not-an-email' }, 'email'],
    [{ ...alice, password: 'short' }, 'password'],
    [{ ...alice, name: '' }, 'name'],
  ])('rejects invalid input (%#)', async (body, field) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => request(app).post('/api/auth/register').send(alice));

  it('returns a signed token for the right password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: alice.email, password: alice.password });

    expect(res.status).toBe(200);
    const payload = jwt.decode(res.body.token);
    expect(payload).toEqual(expect.objectContaining({ sub: res.body.user.id, role: 'user' }));
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: alice.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a valid token', async () => {
    const { body } = await request(app).post('/api/auth/register').send(alice);

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(alice.email);
  });

  it.each([undefined, 'Bearer nonsense', 'Basic abc'])('rejects header %p', async (header) => {
    const req = request(app).get('/api/auth/me');
    if (header) req.set('Authorization', header);
    const res = await req;

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
