/**
 * Helmet headers, CORS allowlist and rate limiting. No DB needed:
 * health + validation-rejected logins never touch MongoDB.
 * AUTH_RATE_LIMIT_MAX is tiny here so the 429 path is exercised.
 */
process.env.AUTH_RATE_LIMIT_MAX = '3';
delete process.env.CORS_ORIGINS;
delete process.env.CLIENT_ORIGIN;

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, request } = require('./helpers');

const app = loadApp();

describe('helmet + rate-limit headers', () => {
  test('health response carries security headers and rate-limit info', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(res.headers['x-frame-options'] || res.headers['content-security-policy']);
    assert.equal(res.headers['x-powered-by'], undefined);
    const rateLimitHeader =
      res.headers['ratelimit'] || res.headers['ratelimit-limit'] || res.headers['x-ratelimit-limit'];
    assert.ok(rateLimitHeader, 'expected a RateLimit header');
  });
});

describe('CORS allowlist (defaults)', () => {
  test('GitHub Pages origin is allowed', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://rahulkumar-devhub.github.io');
    assert.equal(res.headers['access-control-allow-origin'], 'https://rahulkumar-devhub.github.io');
  });

  test('localhost origin (any port) is allowed', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
  });

  test('unknown origin gets no CORS header (not a wildcard)', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');
    assert.equal(res.headers['access-control-allow-origin'], undefined);
  });
});

describe('auth rate limiting', () => {
  test('exceeding AUTH_RATE_LIMIT_MAX returns 429 JSON', async () => {
    // Malformed payloads are rejected by validation (400) but still count
    // toward the auth limiter, which runs before the routes.
    for (let i = 0; i < 3; i += 1) {
      const res = await request(app).post('/api/auth/login').send({ email: 'bad' });
      assert.equal(res.status, 400);
    }
    const limited = await request(app).post('/api/auth/login').send({ email: 'bad' });
    assert.equal(limited.status, 429);
    assert.equal(limited.body.success, false);
  });
});
