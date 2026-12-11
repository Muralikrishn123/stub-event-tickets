const request = require('supertest');
const { createApp } = require('../../src/app');

describe('app', () => {
  const app = createApp();

  it('reports health on GET /api/health', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('error handling', () => {
  const app = createApp();

  it('answers malformed JSON with a 400 instead of crashing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('hides internal error details behind a generic 500', async () => {
    const { errorHandler } = require('../../src/middleware/errorHandler');
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

    errorHandler(new Error('database password is hunter2'), {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
  });
});
