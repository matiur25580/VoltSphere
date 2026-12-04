import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { env } from '../config/env.js';
import { createCsrfToken, requireSameOrigin } from './csrf.js';

const app = express();
app.use(cookieParser());
app.post('/cookie-session', requireSameOrigin, (_req, res) => {
  res.status(204).end();
});

describe('same-origin cookie request guard', () => {
  it('allows requests with a valid signed double-submit token from the configured UI origin', async () => {
    const token = createCsrfToken();
    const response = await request(app)
      .post('/cookie-session')
      .set('Origin', env.CORS_ORIGIN)
      .set('Cookie', `csrfToken=${token}`)
      .set('X-CSRF-Token', token);
    expect(response.status).toBe(204);
  });

  it('rejects requests without an Origin header', async () => {
    const token = createCsrfToken();
    const response = await request(app)
      .post('/cookie-session')
      .set('Cookie', `csrfToken=${token}`)
      .set('X-CSRF-Token', token);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_ORIGIN_REJECTED');
  });

  it('rejects cross-origin requests even when a token is present', async () => {
    const token = createCsrfToken();
    const response = await request(app)
      .post('/cookie-session')
      .set('Origin', 'https://attacker.example')
      .set('Cookie', `csrfToken=${token}`)
      .set('X-CSRF-Token', token);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_ORIGIN_REJECTED');
  });

  it('rejects requests without a CSRF token', async () => {
    const response = await request(app).post('/cookie-session').set('Origin', env.CORS_ORIGIN);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_TOKEN_REJECTED');
  });

  it('rejects mismatched cookie and header tokens', async () => {
    const cookieToken = createCsrfToken();
    const response = await request(app)
      .post('/cookie-session')
      .set('Origin', env.CORS_ORIGIN)
      .set('Cookie', `csrfToken=${cookieToken}`)
      .set('X-CSRF-Token', createCsrfToken());
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_TOKEN_REJECTED');
  });

  it('rejects a token with an invalid signature', async () => {
    const token = `${createCsrfToken().split('.').slice(0, 2).join('.')}.invalid`;
    const response = await request(app)
      .post('/cookie-session')
      .set('Origin', env.CORS_ORIGIN)
      .set('Cookie', `csrfToken=${token}`)
      .set('X-CSRF-Token', token);
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CSRF_TOKEN_REJECTED');
  });
});
