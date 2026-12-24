/**
 * Entry point: `npm start` connects to MongoDB and listens.
 * Requiring this module (e.g. from tests) only exports the Express app
 * from app.js — it does NOT connect or listen.
 */
require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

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
  connectDB().then(() => {
    app.listen(PORT, () => console.log(`TripShare India API running on http://localhost:${PORT}`));
  });
}

module.exports = app;
