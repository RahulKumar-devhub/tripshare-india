/**
 * Admin / demo credential resolution — NO hardcoded passwords anywhere.
 *
 * Admin: ADMIN_EMAIL / ADMIN_PASSWORD from the environment.
 *  - If ADMIN_PASSWORD is set, it is used (must be >= 12 characters).
 *  - If it is NOT set and NODE_ENV is not "production" (local dev), a strong
 *    random password is generated, printed ONCE to the console, and written
 *    to server/.admin-credentials.local.txt (gitignored, mode 0600).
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

function writeLocalCredentials(lines) {
  const header = [
    '# TripShare India — LOCAL credentials (generated, do not commit/share)',
    `# Generated: ${new Date().toISOString()}`,
    '# This file is gitignored. Delete it after saving the passwords safely.',
    ''
  ].join('\n');
  fs.writeFileSync(LOCAL_CREDENTIALS_FILE, `${header}${lines.join('\n')}\n`, {
    mode: 0o600
  });
  try {
    fs.chmodSync(LOCAL_CREDENTIALS_FILE, 0o600);
  } catch (_) {
    /* best effort on non-POSIX filesystems */
  }
  return LOCAL_CREDENTIALS_FILE;
}

/**
 * Resolve admin email/password. Returns { email, password, generated }.
 * When generated (local dev only), also prints + writes the local file
 * unless `extraLines` handling is deferred to the caller (seed users).
 */
function resolveAdminCredentials({ deferWrite = false } = {}) {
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
    return { email, password: envPassword, generated: false };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'ADMIN_PASSWORD is not set. In production you must set ADMIN_EMAIL and a strong ADMIN_PASSWORD in the environment.'
    );
  }

  const password = generateStrongPassword();
  console.log('==============================================================');
  console.log('[credentials] ADMIN_PASSWORD not set — generated a strong');
  console.log('[credentials] random admin password for LOCAL DEV only:');
  console.log(`[credentials]   Admin email:    ${email}`);
  console.log(`[credentials]   Admin password: ${password}`);
  console.log('[credentials] (shown once; also saved to the gitignored file');
  console.log('[credentials]  server/.admin-credentials.local.txt)');
  console.log('==============================================================');
  if (!deferWrite) {
    writeLocalCredentials([`ADMIN_EMAIL=${email}`, `ADMIN_PASSWORD=${password}`]);
  }
  return { email, password, generated: true };
}

module.exports = {
  generateStrongPassword,
  resolveAdminCredentials,
  writeLocalCredentials,
  LOCAL_CREDENTIALS_FILE
};
