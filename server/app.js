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

// Security headers. CSP is disabled for now: this server also serves the
// built React client, which uses inline styles and external images
// (Unsplash) plus Razorpay checkout — a correct CSP needs a client audit
// first, and a wrong one would blank the site. The other helmet headers
// (nosniff, frameguard, HSTS, referrer-policy, no X-Powered-By) apply.
// crossOriginResourcePolicy is relaxed so a separately-hosted frontend
// (e.g. GitHub Pages/Vercel) can still load /uploads images from here.
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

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
