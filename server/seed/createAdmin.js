/**
 * Create (or promote + rotate the password of) an admin user.
 * No password is hardcoded.
 *
 * Admin credentials come from the environment:
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='<strong, 12+ chars>' npm run create-admin
 *
 * If ADMIN_PASSWORD is set it is used exactly as-is on every run (fixed,
 * never regenerated). Local dev only: if it is not set (and NODE_ENV is
 * not "production"), the password previously saved in the gitignored
 * server/.admin-credentials.local.txt is reused; only if none exists is
 * a strong random one generated, printed once, and saved there.
 * ADMIN_EMAIL defaults to admin@tripshare.in locally.
 * In production ADMIN_PASSWORD must be set.
 *
 * Optional: ADMIN_NAME, ADMIN_PHONE (10 digits), ADMIN_CITY,
 *           MONGO_URI / MONGO_URL (defaults to local MongoDB).
 *
 * If a user with ADMIN_EMAIL already exists, they are promoted to
 * role 'admin' and their password is reset (this is how you rotate a
 * previously seeded/weak admin password).
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { resolveAdminCredentials } = require('../utils/credentials');

async function createAdmin() {
  const { email, password, generated, reused } = resolveAdminCredentials();

  const uri = process.env.MONGO_URL || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tripshare_india';
  await mongoose.connect(uri);

  try {
    const hashed = await bcrypt.hash(password, 10);
    const existing = await User.findOne({ email });

    if (existing) {
      existing.role = 'admin';
      existing.password = hashed;
      existing.resetToken = null;
      existing.resetTokenExpires = null;
      await existing.save();
      console.log(`Existing user promoted to admin and password rotated: ${email}`);
    } else {
      await User.create({
        fullName: process.env.ADMIN_NAME || 'Admin User',
        email,
        phone: process.env.ADMIN_PHONE || '9999999999',
        city: process.env.ADMIN_CITY || 'Delhi',
        password: hashed,
        role: 'admin',
        verified: true
      });
      console.log(`Admin user created: ${email}`);
    }
    console.log(
      generated || reused
        ? 'Log in with the password saved in server/.admin-credentials.local.txt (gitignored). Set ADMIN_PASSWORD in server/.env to fix your own password.'
        : 'Log in via POST /api/auth/login with ADMIN_EMAIL / ADMIN_PASSWORD, then use the returned token for /api/admin/* routes.'
    );
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  createAdmin().catch((err) => {
    console.error('Failed to create admin:', err.message);
    process.exit(1);
  });
}

module.exports = createAdmin;
