/**
 * Admin password resolution. Uses a temp credentials file — the real
 * server/.admin-credentials.local.txt is never read or written here.
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { resolveAdminCredentials } = require('../utils/credentials');

const savedEnv = { ...process.env };
let tmpFile;

before(() => {
  tmpFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tripshare-test-')), 'creds.local.txt');
});
after(() => {
  process.env = savedEnv;
  fs.rmSync(path.dirname(tmpFile), { recursive: true, force: true });
});

describe('resolveAdminCredentials', () => {
  test('ADMIN_PASSWORD from env is fixed across runs (no regeneration)', () => {
    process.env.NODE_ENV = 'production';
    process.env.ADMIN_EMAIL = 'admin@example.com';
    process.env.ADMIN_PASSWORD = 'FixedAdmin@12345';
    const first = resolveAdminCredentials({ credentialsFile: tmpFile, quiet: true });
    const second = resolveAdminCredentials({ credentialsFile: tmpFile, quiet: true });
    assert.equal(first.password, 'FixedAdmin@12345');
    assert.equal(second.password, 'FixedAdmin@12345');
    assert.equal(first.generated, false);
  });

  test('short ADMIN_PASSWORD is refused', () => {
    process.env.ADMIN_PASSWORD = 'short';
    assert.throws(() => resolveAdminCredentials({ credentialsFile: tmpFile, quiet: true }), /at least 12/);
  });

  test('production without ADMIN_PASSWORD throws', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ADMIN_PASSWORD;
    assert.throws(() => resolveAdminCredentials({ credentialsFile: tmpFile, quiet: true }), /ADMIN_PASSWORD is not set/);
  });

  test('local dev generates once, then reuses the saved password', () => {
    process.env.NODE_ENV = 'development';
    process.env.ADMIN_EMAIL = 'admin@example.com';
    delete process.env.ADMIN_PASSWORD;
    const first = resolveAdminCredentials({ credentialsFile: tmpFile, quiet: true });
    assert.equal(first.generated, true);
    assert.ok(first.password.length >= 12);
    const second = resolveAdminCredentials({ credentialsFile: tmpFile, quiet: true });
    assert.equal(second.reused, true);
    assert.equal(second.password, first.password);
  });
});
