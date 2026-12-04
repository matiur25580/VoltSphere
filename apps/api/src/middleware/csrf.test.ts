import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { env } from '../config/env.js';
import { requireSameOrigin } from './csrf.js';

const app = express();
app.post('/cookie-session', requireSameOrigin, (_req, res) => {
  res.status(204).end();
});

describe('same-origin cookie request guard', () => {
  it('allows requests from the configured UI origin', async () => {
    const response = await request(app).post('/cookie-session').set('Origin', env.CORS_ORIGIN);
    expect(response.status).toBe(204);
  });

  it('rejects requests without an Origin header', async () => {
    const response = await request(app).post('/cookie-session');
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_ORIGIN_REJECTED');
  });

  it('rejects cross-origin requests', async () => {
    const response = await request(app).post('/cookie-session').set('Origin', 'https://attacker.example');
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_ORIGIN_REJECTED');
  });
});
