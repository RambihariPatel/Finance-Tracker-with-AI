import request from 'supertest';
import mongoose from 'mongoose';
import app from '../server/app.js';

describe('Finance Tracker Backend API & Services', () => {
  test('GET / returns API running message', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('Finance Tracker API');
  });

  test('GET /health returns 503 when DB is disconnected', async () => {
    if (mongoose.connection.readyState === 0) {
      const res = await request(app).get('/health');
      expect(res.status).toBe(503);
      expect(res.body.db).toBe('disconnected');
    }
  });

  test('CORS allows localhost and vercel.app origins', async () => {
    const res = await request(app)
      .get('/')
      .set('Origin', 'https://my-finance-app.vercel.app');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('https://my-finance-app.vercel.app');
  });

  test('Protected routes reject requests without token with 401', async () => {
    const endpoints = [
      ['get', '/api/auth/me'],
      ['get', '/api/transactions'],
      ['get', '/api/budget'],
      ['delete', '/api/budget'],
      ['get', '/api/dashboard/summary'],
      ['get', '/api/goals'],
      ['get', '/api/subscriptions'],
      ['get', '/api/groups'],
    ];

    for (const [method, path] of endpoints) {
      const res = await request(app)[method](path);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    }
  });

  test('Unknown route returns 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
