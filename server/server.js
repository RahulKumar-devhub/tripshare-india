/**
 * Entry point: `npm start` connects to MongoDB, auto-seeds an empty DB
 * (see seed/autoSeed.js), attaches Socket.io for real-time chat, listens.
 * Requiring this module (e.g. from tests) only exports the Express app
 * from app.js — it does NOT connect or listen.
 */
require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./realtime/socket');
const { autoSeedIfEmpty } = require('./seed/autoSeed');

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

if (require.main === module) {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      console.error(
        'JWT_SECRET is not set. Refusing to start in production without it ' +
          '(set a long random value, e.g. `openssl rand -hex 32`).'
      );
      process.exit(1);
    }
    console.warn('[security] JWT_SECRET is not set — auth will fail until you set it in server/.env.');
  }

  const PORT = process.env.PORT || 5000;
  connectDB().then(async () => {
    // Auto-seed before listening so the first requests see the catalogue.
    // autoSeedIfEmpty never throws (failures are logged and retried next
    // startup), but guard with a timeout anyway so a slow seed can never
    // block the port from opening on Render — it continues in background.
    const timeoutMs = Number.parseInt(process.env.AUTO_SEED_TIMEOUT_MS, 10) || 25000;
    let timer;
    const timedOut = new Promise((resolve) => {
      timer = setTimeout(() => resolve('timeout'), timeoutMs);
    });
    const result = await Promise.race([autoSeedIfEmpty(), timedOut]);
    clearTimeout(timer);
    if (result === 'timeout') {
      console.warn(
        `[auto-seed] Still running after ${timeoutMs}ms — starting server anyway; seed continues in background.`
      );
    }

    const httpServer = http.createServer(app);
    initSocket(httpServer);
    httpServer.listen(PORT, () =>
      console.log(`TripShare India API running on http://localhost:${PORT} (Socket.io chat enabled)`)
    );
  });
}

module.exports = app;
