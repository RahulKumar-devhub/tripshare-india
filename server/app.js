/**
 * Express app factory. Requiring this module builds the app WITHOUT
 * connecting to MongoDB or listening on a port, so tests can import it
 * (see server/test/) and server.js owns the actual startup.
 */
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const { corsMiddleware, apiRateLimiter, authRateLimiter } = require('./middleware/security');

const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/tripRoutes');
const buddyRoutes = require('./routes/buddyRoutes');
const destinationRoutes = require('./routes/destinationRoutes');
const invitationRoutes = require('./routes/invitationRoutes');
const storyRoutes = require('./routes/storyRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const userRoutes = require('./routes/userRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const contactRoutes = require('./routes/contactRoutes');
const stayRoutes = require('./routes/stayRoutes');
const messageRoutes = require('./routes/messageRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

// Behind Render's proxy the real client IP arrives in X-Forwarded-For;
// rate limiting needs trust proxy to key on it. Set TRUST_PROXY=1 on
// Render (render.yaml does). Never set it to `true` blindly: clients
// could then spoof X-Forwarded-For to dodge the limiter.
if (process.env.TRUST_PROXY) {
  const hops = Number.parseInt(process.env.TRUST_PROXY, 10);
  app.set('trust proxy', Number.isFinite(hops) ? hops : process.env.TRUST_PROXY === 'true' ? 1 : false);
} else if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security headers (nosniff, frameguard, HSTS, referrer-policy, no
// X-Powered-By). crossOriginResourcePolicy is relaxed so a
// separately-hosted frontend (e.g. GitHub Pages/Vercel) can still load
// /uploads images from here.
app.use(
  helmet({
    contentSecurityPolicy: false, // set per-path below
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

// Content-Security-Policy, split by what the response actually is:
// - /api + /uploads are JSON/files, never HTML, so they get a locked-down
//   policy (nothing may load or frame them).
// - Everything else is the built React client this server also serves
//   (see "Serve Frontend" below). Its policy allows exactly what the
//   client uses: its own bundles, the inline hero-reveal script and
//   React inline styles, Google Fonts, https images (Unsplash plus
//   user-supplied trip/story/profile image URLs), Socket.io (ws/wss),
//   and Razorpay Checkout (script + frame + API calls).
const apiContentSecurityPolicy = helmet.contentSecurityPolicy({
  useDefaults: false,
  directives: {
    defaultSrc: ["'none'"],
    frameAncestors: ["'none'"],
    baseUri: ["'none'"],
    formAction: ["'none'"]
  }
});
const clientContentSecurityPolicy = helmet.contentSecurityPolicy({
  useDefaults: false,
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'", 'https://checkout.razorpay.com'],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
    imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
    // The production build bakes in VITE_API_URL (client/.env.production),
    // so allow that API origin even when this server hosts the client
    // under a different name.
    connectSrc: ["'self'", 'ws:', 'wss:', 'https://*.razorpay.com', 'https://tripshare-india-api.onrender.com'],
    frameSrc: ['https://checkout.razorpay.com', 'https://api.razorpay.com'],
    workerSrc: ["'self'", 'blob:'],
    manifestSrc: ["'self'"],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'self'"]
  }
});
app.use((req, res, next) => {
  const isApiOrUpload = req.path.startsWith('/api') || req.path.startsWith('/uploads');
  return (isApiOrUpload ? apiContentSecurityPolicy : clientContentSecurityPolicy)(req, res, next);
});

// CORS allowlist (CORS_ORIGINS env; defaults localhost + GitHub Pages).
app.use(corsMiddleware());

// Razorpay webhook signature is HMAC over the RAW body, so this path must
// get raw parsing BEFORE the global JSON parser consumes the stream.
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Rate limiting: general API limit + stricter limit on credential routes.
// The Razorpay webhook is exempt from the general limiter (Razorpay
// retries from its own IPs; authenticity is the HMAC signature).
const generalLimiter = apiRateLimiter();
app.use('/api', (req, res, next) => {
  if (req.path === '/payments/webhook') return next();
  return generalLimiter(req, res, next);
});
app.use('/api/auth', authRateLimiter());

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// --- API routes ---
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/buddies', buddyRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/stays', stayRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ai', aiRoutes);

// API index: what lives where. Auth = "Authorization: Bearer <JWT>"
// from POST /api/auth/login|signup unless marked public/admin.
app.get('/api', (req, res) =>
  res.json({
    success: true,
    name: 'TripShare India API',
    version: '1.0.0',
    health: 'GET /api/health',
    realtime: {
      transport: 'Socket.io (same origin, path /socket.io)',
      auth: 'handshake auth: { token: <JWT> }',
      events: {
        'message:new': 'server -> recipient+sender when a message is sent via POST /api/messages',
        'messages:read': 'server -> sender when the recipient reads the thread',
        typing: 'client -> server { recipientId, isTyping }; relayed to accepted buddies only'
      }
    },
    routes: [
      { path: '/api/auth', methods: 'POST /signup, POST /login, GET /me, POST /forgot-password, POST /reset-password', auth: 'public (GET /me needs JWT)' },
      { path: '/api/destinations', methods: 'GET /, GET /:slug', auth: 'public' },
      { path: '/api/stays', methods: 'GET /, GET /:id', auth: 'public (writes admin)' },
      { path: '/api/events', methods: 'GET /, GET /:id', auth: 'public (writes admin)', note: 'experiences' },
      { path: '/api/trips', methods: 'GET /, GET /:id, POST /, PUT /:id, DELETE /:id, POST /:id/join, POST /:id/leave, GET /my*', auth: 'JWT for writes/my' },
      { path: '/api/buddies', methods: 'POST /match, POST /connect, GET /requests, PUT /requests/:id, GET /connected, GET /status/:userId', auth: 'JWT' },
      { path: '/api/messages', methods: 'GET /conversations, GET /thread/:userId, GET /unread-count, POST /, PUT /read/:senderId', auth: 'JWT, accepted buddies only' },
      { path: '/api/notifications', methods: 'GET /, PUT /:id/read, PUT /read-all', auth: 'JWT' },
      { path: '/api/users', methods: 'GET /profile/:id, PUT /profile, GET|POST /saved, saved-trips, favourites', auth: 'JWT (profile view public)' },
      { path: '/api/bookings', methods: 'POST /, GET /my, GET /detail/:id, PUT|POST /:id/cancel', auth: 'JWT' },
      { path: '/api/payments', methods: 'GET /config, POST /create-order, POST /verify, POST /demo-confirm, GET /my', auth: 'JWT (config public)' },
      { path: '/api/expenses', methods: 'POST /, GET /my, GET /trip/:tripId, DELETE /:id', auth: 'JWT' },
      { path: '/api/stories', methods: 'GET /, GET /:id, POST /, POST /:id/like, POST /:id/comments', auth: 'JWT for writes' },
      { path: '/api/invitations', methods: 'POST /, GET /my, PUT /:id/respond', auth: 'JWT' },
      { path: '/api/contact', methods: 'POST /, GET /my, PUT /:id', auth: 'JWT' },
      { path: '/api/ai', methods: 'POST /plan, POST /chat', auth: 'public, rate-limited' },
      { path: '/api/admin', methods: 'GET /stats, /metrics, /analytics, /users, /bookings, /payments, /trips, /messages, ...', auth: 'admin JWT' }
    ]
  })
);

// Health check
app.get('/api/health', (req, res) =>
  res.json({
    success: true,
    message: 'TripShare India API is running at full capacity.',
    timestamp: new Date().toISOString()
  })
);

// 404 handler for unknown API routes
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API route not found.' }));

// --- Serve Frontend ---
const clientDistDir = path.join(__dirname, '..', 'client', 'dist');
const clientStaticDir = fs.existsSync(clientDistDir) ? clientDistDir : path.join(__dirname, '..', 'client');

app.use(express.static(clientStaticDir));

app.get(/^(?!\/api|\/uploads).*/, (req, res) => {
  res.sendFile(path.join(clientStaticDir, 'index.html'));
});

// Generic error handler. Client errors (bad JSON, payload too large)
// keep their status/message; server errors never leak internals in prod.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    message:
      status >= 500 && process.env.NODE_ENV === 'production'
        ? 'Server error.'
        : err.message || 'Server error.'
  });
});

module.exports = app;
