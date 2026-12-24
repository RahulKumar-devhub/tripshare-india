/**
 * End-to-end local test for password-reset email.
 *
 * Usage (Mongo must be reachable; uses a throwaway test user and deletes it):
 *   MONGO_URI=mongodb://127.0.0.1:40817/tripshare node scripts/test-password-reset.js
 *
 * Phase 1: server runs with MAIL_TRANSPORT=json + MAIL_CAPTURE_FILE, so
 * Nodemailer's jsonTransport captures the exact email that SMTP would send.
 * Proves: email generated with reset link+token, token NOT in API response,
 * reset works once, second use fails, expired token fails, unknown email
 * gets the same generic response and no email.
 * Phase 2: server runs with no SMTP config; proves a clear console warning
 * is logged and no token/link is logged or returned.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');

const PORT = 5055;
const BASE = `http://127.0.0.1:${PORT}/api`;
const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tripshare_india';
const captureFile = path.join(os.tmpdir(), `tripshare-mail-capture-${process.pid}.jsonl`);
const email = `reset-test-${Date.now()}@example.com`;
const oldPassword = 'OldPassw0rd!x';
const newPassword = 'NewPassw0rd!y';

let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
  if (!cond) failures += 1;
}

async function api(route, body) {
  const res = await fetch(`${BASE}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function startServer(extraEnv) {
  const env = {
    ...process.env,
    MONGO_URI,
    JWT_SECRET: 'local-reset-test-secret',
    PORT: String(PORT),
    APP_URL: 'http://localhost:5173',
    NODE_ENV: 'development'
  };
  delete env.SMTP_HOST;
  delete env.SMTP_USER;
  delete env.SMTP_PASS;
  delete env.MAIL_TRANSPORT;
  delete env.MAIL_CAPTURE_FILE;
  Object.assign(env, extraEnv);
  const child = spawn('node', ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env
  });
  let output = '';
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  return { child, output: () => output };
}

async function waitForHealth() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return true;
    } catch (_) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

function capturedMails() {
  if (!fs.existsSync(captureFile)) return [];
  return fs.readFileSync(captureFile, 'utf8').trim().split('\n').filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function main() {
  fs.rmSync(captureFile, { force: true });

  // ---- Phase 1: captured mail (jsonTransport) ----
  let srv = startServer({ MAIL_TRANSPORT: 'json', MAIL_CAPTURE_FILE: captureFile });
  try {
    check('server starts (capture mode)', await waitForHealth());

    const signup = await api('/auth/signup', {
      fullName: 'Reset Test', email, phone: '9999999998', city: 'Delhi',
      password: oldPassword, confirmPassword: oldPassword
    });
    check('signup test user', signup.status === 201, `status=${signup.status}`);

    const forgot = await api('/auth/forgot-password', { email });
    check('forgot-password generic 200', forgot.status === 200 && forgot.json.success === true);
    check('token NOT in API response',
      !('resetToken' in forgot.json) && !/[a-f0-9]{64}/.test(JSON.stringify(forgot.json)));

    const mails = capturedMails();
    check('reset email generated (captured)', mails.length === 1, `mails=${mails.length}`);
    const mail = mails[0] || {};
    const body = `${mail.text || ''}\n${mail.html || ''}`;
    const linkMatch = body.match(/http:\/\/localhost:5173\/reset-password\?email=[^&\s]+&token=([a-f0-9]{64})/);
    check('email contains APP_URL reset link with token', Boolean(linkMatch));
    check('email addressed to user', JSON.stringify(mail.to || '').includes(email));
    const token = linkMatch && linkMatch[1];

    const reset = await api('/auth/reset-password', { email, resetToken: token, newPassword });
    check('reset with emailed token works', reset.status === 200, `status=${reset.status}`);

    const loginNew = await api('/auth/login', { email, password: newPassword });
    check('login with new password works', loginNew.status === 200);
    const loginOld = await api('/auth/login', { email, password: oldPassword });
    check('login with old password fails (401)', loginOld.status === 401);

    const reuse = await api('/auth/reset-password', { email, resetToken: token, newPassword: 'Another1!pass' });
    check('second use of same token fails (400)', reuse.status === 400, `status=${reuse.status}`);

    // Expired token: request a fresh one, then force-expire it in the DB.
    await api('/auth/forgot-password', { email });
    const mails2 = capturedMails();
    const body2 = `${mails2[1]?.text || ''}`;
    const token2 = (body2.match(/token=([a-f0-9]{64})/) || [])[1];
    check('second reset email generated with fresh token', Boolean(token2) && token2 !== token);
    await mongoose.connect(MONGO_URI);
    await mongoose.connection.db.collection('users').updateOne(
      { email }, { $set: { resetTokenExpires: new Date(Date.now() - 1000) } }
    );
    const expired = await api('/auth/reset-password', { email, resetToken: token2, newPassword: 'Expired1!pass' });
    check('expired token fails (400)', expired.status === 400, `status=${expired.status}`);

    const unknown = await api('/auth/forgot-password', { email: 'nobody-here@example.com' });
    check('unknown email: same generic response, no email sent',
      unknown.status === 200 && unknown.json.message === forgot.json.message &&
      capturedMails().length === 2);
  } finally {
    srv.child.kill();
    await new Promise((r) => setTimeout(r, 500));
  }

  // ---- Phase 2: SMTP not configured ----
  srv = startServer({});
  try {
    check('server starts (no SMTP)', await waitForHealth());
    const forgot = await api('/auth/forgot-password', { email });
    await new Promise((r) => setTimeout(r, 300));
    const out = srv.output();
    check('no-SMTP: generic 200, no token in response',
      forgot.status === 200 && !/[a-f0-9]{64}/.test(JSON.stringify(forgot.json)));
    check('no-SMTP: clear warning in server console only',
      out.includes('SMTP is NOT configured') && out.includes('was NOT sent'));
    check('no-SMTP: token/link NOT logged to console',
      !/token=[a-f0-9]{64}/.test(out));
  } finally {
    srv.child.kill();
    await new Promise((r) => setTimeout(r, 500));
  }

  // Cleanup throwaway user.
  if (mongoose.connection.readyState !== 1) await mongoose.connect(MONGO_URI);
  await mongoose.connection.db.collection('users').deleteOne({ email });
  await mongoose.disconnect();
  fs.rmSync(captureFile, { force: true });

  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('Test crashed:', err);
  process.exit(1);
});
