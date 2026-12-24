/**
 * Security middleware: CORS allowlist + rate limiting.
 *
 * CORS: cross-origin browser access is restricted to an allowlist.
 *  - Set CORS_ORIGINS to a comma-separated list of exact origins, e.g.
 *      CORS_ORIGINS=https://tripshare-india.onrender.com,https://example.com
 *    When set, ONLY those origins are allowed cross-origin.
 *  - When unset, defaults are localhost (any port, http/https) and
 *    https://rahulkumar-devhub.github.io (Rahul's GitHub Pages site).
 *  - Legacy CLIENT_ORIGIN is honoured only when it is a specific origin;
 *    CLIENT_ORIGIN=* is IGNORED (wildcard CORS was the old insecure default).
 * Requests with no Origin header (curl, mobile apps, Razorpay webhooks,
 * same-origin server calls) are always allowed through — CORS only governs
 * what browsers may read cross-origin, it is not authentication.
 * A disallowed origin simply gets no Access-Control-Allow-Origin header
 * (the browser then blocks the page from reading the response); the request
 * itself is not errored, so same-origin use of the served client keeps
 * working even if the service's own URL is not in the list.
 */
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');

const DEFAULT_ALLOWED_ORIGINS = ['https://rahulkumar-devhub.github.io'];
const LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

function parseAllowedOrigins(env = process.env) {
  const fromEnv = (env.CORS_ORIGINS || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  if (fromEnv.length) return { origins: fromEnv, allowLocalhost: false, source: 'CORS_ORIGINS' };

  const origins = [...DEFAULT_ALLOWED_ORIGINS];
  const legacy = normalizeOrigin(env.CLIENT_ORIGIN);
  if (legacy && legacy !== '*' && !origins.includes(legacy)) origins.push(legacy);
  if (legacy === '*') {
    console.warn(
      '[security] CLIENT_ORIGIN=* is ignored: wildcard CORS is disabled. ' +
        'Set CORS_ORIGINS to your exact frontend origin(s).'
    );
  }
  return { origins, allowLocalhost: true, source: 'defaults' };
}

function isOriginAllowed(origin, config = parseAllowedOrigins()) {
  if (!origin) return true; // non-browser / same-origin / webhook
  const normalized = normalizeOrigin(origin);
  if (config.origins.includes(normalized)) return true;
  if (config.allowLocalhost && LOCALHOST_ORIGIN_RE.test(normalized)) return true;
  return false;
}

function corsMiddleware(env = process.env) {
  const config = parseAllowedOrigins(env);
  return cors({
    origin(origin, callback) {
      // Never error: a disallowed origin just receives no CORS headers.
      callback(null, isOriginAllowed(origin, config));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400
  });
}

const positiveInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
};

const jsonRateLimitHandler = (req, res) =>
  res.status(429).json({
    success: false,
    message: 'Too many requests. Please wait a few minutes and try again.'
  });

/**
 * General API limiter. Defaults: 300 requests / 15 min / IP.
 * Override with RATE_LIMIT_WINDOW_MS / RATE_LIMIT_MAX.
 * Behind Render's proxy, TRUST_PROXY=1 must be set (see app.js) so the
 * limiter keys on the real client IP from X-Forwarded-For.
 */
function apiRateLimiter(env = process.env) {
  return rateLimit({
    windowMs: positiveInt(env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    limit: positiveInt(env.RATE_LIMIT_MAX, 300),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: jsonRateLimitHandler
  });
}

/**
 * Stricter limiter for credential endpoints (login/signup/reset):
 * default 30 requests / 15 min / IP. Override with AUTH_RATE_LIMIT_MAX.
 */
function authRateLimiter(env = process.env) {
  return rateLimit({
    windowMs: positiveInt(env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    limit: positiveInt(env.AUTH_RATE_LIMIT_MAX, 30),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: jsonRateLimitHandler
  });
}

module.exports = {
  DEFAULT_ALLOWED_ORIGINS,
  parseAllowedOrigins,
  isOriginAllowed,
  corsMiddleware,
  apiRateLimiter,
  authRateLimiter
};
