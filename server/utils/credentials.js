/**
 * Admin / demo credential resolution — NO hardcoded passwords anywhere.
 *
 * Admin: ADMIN_EMAIL / ADMIN_PASSWORD from the environment.
 *  - If ADMIN_PASSWORD is set, it is used as-is (must be >= 12 characters).
 *    It is FIXED: re-running seed/create-admin keeps that exact password,
 *    nothing is regenerated. Change it by changing the env var and
 *    re-running `npm run create-admin`.
 *  - If it is NOT set and NODE_ENV is not "production" (local dev): a
 *    previously generated password saved in the gitignored
 *    server/.admin-credentials.local.txt for the same ADMIN_EMAIL is
 *    REUSED (no regeneration surprise on re-seed). Only when no saved
 *    password exists is a strong random one generated, printed ONCE to
 *    the console, and written to that file (mode 0600).
 *  - If it is NOT set in production, this throws — set ADMIN_PASSWORD.
 *
 * Demo seed users: each gets its own strong random password. In local dev
 * they are written to the same gitignored local file; in production they are
 * generated and discarded, so demo accounts cannot be logged into at all.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LOCAL_CREDENTIALS_FILE = path.join(
  __dirname,
  '..',
  '.admin-credentials.local.txt'
);

function generateStrongPassword(length = 20) {
  const sets = [
    'ABCDEFGHJKLMNPQRSTUVWXYZ',
    'abcdefghijkmnpqrstuvwxyz',
    '23456789',
    '!@#$%^&*()-_=+'
  ];
  const all = sets.join('');
  const pick = (chars) => chars[crypto.randomInt(chars.length)];
  // Guarantee one of each class, fill the rest randomly, then shuffle.
  const out = sets.map(pick);
  while (out.length < length) out.push(pick(all));
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join('');
}

function writeLocalCredentials(lines, file = LOCAL_CREDENTIALS_FILE) {
  const header = [
    '# TripShare India — LOCAL credentials (generated, do not commit/share)',
    `# Generated: ${new Date().toISOString()}`,
    '# This file is gitignored. Delete it after saving the passwords safely.',
    ''
  ].join('\n');
  fs.writeFileSync(file, `${header}${lines.join('\n')}\n`, {
    mode: 0o600
  });
  try {
    fs.chmodSync(file, 0o600);
  } catch (_) {
    /* best effort on non-POSIX filesystems */
  }
  return file;
}

/**
 * Read a previously saved local admin password for `email` from the
 * gitignored credentials file, or null. The value is never printed.
 */
function readSavedLocalAdminPassword(email, file = LOCAL_CREDENTIALS_FILE) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    let savedEmail = '';
    let savedPassword = '';
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith('ADMIN_EMAIL=')) savedEmail = line.slice('ADMIN_EMAIL='.length).trim().toLowerCase();
      if (line.startsWith('ADMIN_PASSWORD=')) savedPassword = line.slice('ADMIN_PASSWORD='.length).trim();
    }
    if (savedEmail === email && savedPassword.length >= 12 && !savedPassword.startsWith('(')) {
      return savedPassword;
    }
  } catch (_) {
    /* no saved file yet */
  }
  return null;
}

/**
 * Resolve admin email/password.
 * Returns { email, password, generated, reused }.
 * When generated (local dev only), also prints + writes the local file
 * unless write handling is deferred to the caller (seed users).
 */
function resolveAdminCredentials({ deferWrite = false, credentialsFile = LOCAL_CREDENTIALS_FILE, quiet = false } = {}) {
  const email = (process.env.ADMIN_EMAIL || 'admin@tripshare.in')
    .trim()
    .toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD || '';

  if (envPassword) {
    if (envPassword.length < 12) {
      throw new Error(
        'ADMIN_PASSWORD must be at least 12 characters. Use a strong, unique password.'
      );
    }
    return { email, password: envPassword, generated: false, reused: false };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'ADMIN_PASSWORD is not set. In production you must set ADMIN_EMAIL and a strong ADMIN_PASSWORD in the environment.'
    );
  }

  const saved = readSavedLocalAdminPassword(email, credentialsFile);
  if (saved) {
    if (!quiet) console.warn(
      '[credentials] WARNING: ADMIN_PASSWORD is not set. Reusing the admin ' +
        'password previously saved in server/.admin-credentials.local.txt ' +
        '(gitignored) so re-running seed/create-admin does not change it. ' +
        'Set ADMIN_PASSWORD in server/.env to choose a fixed password yourself.'
    );
    return { email, password: saved, generated: false, reused: true };
  }

  const password = generateStrongPassword();
  if (!quiet) {
  console.log('==============================================================');
  console.log('[credentials] WARNING: ADMIN_PASSWORD not set — generated a strong');
  console.log('[credentials] random admin password for LOCAL DEV only:');
  console.log(`[credentials]   Admin email:    ${email}`);
  console.log(`[credentials]   Admin password: ${password}`);
  console.log('[credentials] (shown once; also saved to the gitignored file');
  console.log('[credentials]  server/.admin-credentials.local.txt)');
  console.log('==============================================================');
  }
  if (!deferWrite) {
    writeLocalCredentials([`ADMIN_EMAIL=${email}`, `ADMIN_PASSWORD=${password}`], credentialsFile);
  }
  return { email, password, generated: true, reused: false };
}

module.exports = {
  generateStrongPassword,
  resolveAdminCredentials,
  readSavedLocalAdminPassword,
  writeLocalCredentials,
  LOCAL_CREDENTIALS_FILE
};
