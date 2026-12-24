/**
 * Auto-seed on server startup (called from server.js after MongoDB connects,
 * before listening).
 *
 * Behaviour:
 *  - If the destinations collection is EMPTY, seed the full catalogue
 *    (demo users, stays, experiences, trips, sample social/booking rows,
 *    destinations last) via seedDatabase({ wipe: false }). This is what
 *    populates a fresh production DB (e.g. first Render deploy) with no
 *    manual `npm run seed` step.
 *  - If destinations already exist, seeding is skipped entirely.
 *  - Either way, the admin account is ensured from ADMIN_EMAIL /
 *    ADMIN_PASSWORD when ADMIN_PASSWORD is set: created if missing,
 *    promoted to role 'admin' if present, password synced to the env
 *    value only if it does not already match. So adding ADMIN_PASSWORD
 *    later + restarting is enough to get admin access.
 *  - Idempotent and non-destructive: nothing is ever deleted or
 *    overwritten (seedDatabase inserts only missing rows).
 *  - Fail-soft: any error is logged loudly and swallowed — the server
 *    still starts. Because destinations are inserted last, a failed seed
 *    leaves destinations empty and is retried on the next startup.
 *  - Opt out with AUTO_SEED=false.
 *
 * Admin password handling mirrors utils/credentials.js: no hardcoded
 * password. If ADMIN_PASSWORD is unset in production, content still
 * seeds, but the seeded admin gets a random discarded password (admin
 * login disabled) and a clear warning is logged — set ADMIN_PASSWORD
 * (12+ chars) in the environment and restart to enable admin login.
 * In local dev without ADMIN_PASSWORD, the existing generated/saved
 * local credentials flow is reused.
 */
const bcrypt = require('bcryptjs');
const Destination = require('../models/Destination');
const User = require('../models/User');
const { seedDatabase } = require('./seed');
const { generateStrongPassword, resolveAdminCredentials } = require('../utils/credentials');

/**
 * Resolve admin credentials for startup. Returns
 * { email, password, generated, reused, fromEnv } or null when no usable
 * admin password is configured (production without ADMIN_PASSWORD, or an
 * invalid/short one) — in that case admin-ensure is skipped but content
 * seeding still proceeds.
 */
function resolveStartupAdminCredentials(logger = console) {
  const email = (process.env.ADMIN_EMAIL || 'admin@tripshare.in').trim().toLowerCase();
  if (process.env.ADMIN_PASSWORD) {
    try {
      return { ...resolveAdminCredentials({ deferWrite: true, quiet: true }), fromEnv: true };
    } catch (err) {
      logger.error(
        `[auto-seed] ADMIN_PASSWORD is set but invalid (${err.message}). ` +
          'Admin account will NOT be ensured; fix ADMIN_PASSWORD and restart.'
      );
      return null;
    }
  }
  if (process.env.NODE_ENV === 'production') {
    logger.warn(
      '[auto-seed] ADMIN_PASSWORD is not set: seeding content, but admin ' +
        `login for ${email} stays disabled. Set ADMIN_EMAIL + ADMIN_PASSWORD ` +
        '(12+ chars) in the environment and restart to enable it.'
    );
    return null;
  }
  // Local dev / test: reuse the saved-or-generated local password flow.
  return { ...resolveAdminCredentials({ deferWrite: true }), fromEnv: false };
}

/**
 * Create/promote the admin user from resolved credentials.
 * Existing user: role promoted to 'admin'; password updated only when it
 * does not already match (env is the source of truth, but a matching
 * password is left untouched so restarts are no-ops).
 */
async function ensureAdmin(credentials, logger = console) {
  if (!credentials) return false;
  const { email, password } = credentials;
  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({
      fullName: process.env.ADMIN_NAME || 'Admin User',
      email,
      phone: process.env.ADMIN_PHONE || '9999999999',
      city: process.env.ADMIN_CITY || 'Delhi',
      password: await bcrypt.hash(password, 10),
      role: 'admin',
      verified: true
    });
    logger.log(`[auto-seed] Admin user created: ${email}`);
    return true;
  }
  let changed = false;
  if (existing.role !== 'admin') {
    existing.role = 'admin';
    changed = true;
  }
  const passwordMatches = await bcrypt.compare(password, existing.password || '');
  if (!passwordMatches) {
    existing.password = await bcrypt.hash(password, 10);
    existing.resetToken = null;
    existing.resetTokenExpires = null;
    changed = true;
  }
  if (changed) {
    await existing.save();
    logger.log(`[auto-seed] Admin user ensured (promoted/password synced): ${email}`);
  } else {
    logger.log(`[auto-seed] Admin user already present: ${email}`);
  }
  return true;
}

async function autoSeedIfEmpty({ logger = console } = {}) {
  if (String(process.env.AUTO_SEED || '').toLowerCase() === 'false') {
    logger.log('[auto-seed] AUTO_SEED=false — skipping startup seed and admin ensure.');
    return { seeded: false, skipped: 'disabled', adminEnsured: false };
  }

  const adminCredentials = resolveStartupAdminCredentials(logger);
  let seeded = false;
  let summary = null;
  let seedError = null;

  try {
    const destinationCount = await Destination.countDocuments();
    if (destinationCount > 0) {
      logger.log(
        `[auto-seed] Destinations already present (${destinationCount}) — skipping seed.`
      );
    } else {
      logger.log('[auto-seed] Destinations collection is empty — seeding catalogue...');
      // Without configured admin credentials, seed the admin profile with a
      // random discarded password so content seeding is not blocked.
      const seedAdminCredentials = adminCredentials || {
        email: (process.env.ADMIN_EMAIL || 'admin@tripshare.in').trim().toLowerCase(),
        password: generateStrongPassword(),
        generated: true,
        reused: false
      };
      summary = await seedDatabase({ wipe: false, adminCredentials: seedAdminCredentials });
      seeded = true;
      logger.log('[auto-seed] Seed complete:', summary);
    }
  } catch (err) {
    seedError = err;
    logger.error(
      '[auto-seed] Seed FAILED — server will still start; seed will retry ' +
        'on next startup (destinations are inserted last). Error:',
      err
    );
  }

  // Admin ensure runs even if seeding failed or was skipped, and its own
  // failure must not crash startup either.
  let adminEnsured = false;
  try {
    adminEnsured = await ensureAdmin(adminCredentials, logger);
  } catch (err) {
    logger.error('[auto-seed] Ensuring admin user FAILED — server will still start. Error:', err);
  }

  return { seeded, summary, adminEnsured, error: seedError };
}

module.exports = { autoSeedIfEmpty, ensureAdmin, resolveStartupAdminCredentials };
