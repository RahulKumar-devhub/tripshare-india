/**
 * Transactional email via Nodemailer + SMTP.
 *
 * Configuration (server/.env — see server/.env.example):
 *   SMTP_HOST    e.g. smtp.gmail.com
 *   SMTP_PORT    e.g. 587 (STARTTLS) or 465 (SSL)
 *   SMTP_SECURE  "true" for port 465, "false" for port 587
 *   SMTP_USER    SMTP login, e.g. your Gmail address
 *   SMTP_PASS    SMTP password / Gmail App Password (NOT your Gmail password)
 *   SMTP_FROM    From header, e.g. "TripShare India <you@gmail.com>"
 *   APP_URL      Public frontend URL used to build the reset link,
 *                e.g. http://localhost:5173 or https://your-domain.example
 *
 * If SMTP is not configured, sendPasswordResetEmail() logs a clear warning
 * to the SERVER CONSOLE ONLY and returns { sent: false }. The reset token /
 * link is never logged and never returned in an API response.
 *
 * Local test capture (never in production): set MAIL_TRANSPORT=json and
 * MAIL_CAPTURE_FILE=/path/to/captured-mail.jsonl to have Nodemailer's
 * jsonTransport write each message as one JSON line instead of sending it.
 * This is how scripts/test-password-reset.js proves the flow end to end.
 */
const fs = require('fs');
const nodemailer = require('nodemailer');

function isCaptureMode() {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.MAIL_TRANSPORT === 'json' &&
    Boolean(process.env.MAIL_CAPTURE_FILE)
  );
}

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (isCaptureMode()) {
    transporter = nodemailer.createTransport({ jsonTransport: true });
    return transporter;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // Port 465 = implicit TLS; 587 = STARTTLS (secure:false + upgrade).
    secure:
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
  return transporter;
}

function appUrl() {
  const firstCorsOrigin = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .find((o) => o && !/localhost|127\.0\.0\.1/.test(o));
  const raw =
    process.env.APP_URL ||
    (process.env.CLIENT_ORIGIN && process.env.CLIENT_ORIGIN !== '*'
      ? process.env.CLIENT_ORIGIN
      : firstCorsOrigin || 'http://localhost:5173');
  return raw.replace(/\/+$/, '');
}

/**
 * Send the password-reset email. `rawToken` is the unhashed token; only its
 * SHA256 hash is stored in the database (see authController).
 * Returns { sent: true, messageId } or { sent: false, reason }.
 * Never throws for missing SMTP config; throws on SMTP send failure so the
 * caller can log it (the API response stays generic either way).
 */
async function sendPasswordResetEmail({ to, fullName, rawToken }) {
  const resetLink =
    `${appUrl()}/reset-password` +
    `?email=${encodeURIComponent(to)}&token=${encodeURIComponent(rawToken)}`;

  const subject = 'TripShare India — reset your password';
  const text = [
    `Hi ${fullName || 'traveller'},`,
    '',
    'We received a request to reset your TripShare India password.',
    'Open this link within 15 minutes to choose a new password:',
    '',
    resetLink,
    '',
    'If the link does not open, use "Forgot Password" on the login screen',
    'and paste this reset token instead:',
    '',
    rawToken,
    '',
    'The link/token works only once and expires in 15 minutes.',
    'If you did not request this, ignore this email — your password is unchanged.'
  ].join('\n');
  const html = [
    `<p>Hi ${fullName || 'traveller'},</p>`,
    '<p>We received a request to reset your TripShare India password.</p>',
    `<p><a href="${resetLink}">Reset your password</a> (link works once, expires in 15 minutes).</p>`,
    `<p>If the link does not open, use "Forgot Password" on the login screen and paste this token:</p>`,
    `<p><code>${rawToken}</code></p>`,
    '<p>If you did not request this, ignore this email — your password is unchanged.</p>'
  ].join('\n');

  if (!isCaptureMode() && !isSmtpConfigured()) {
    console.warn(
      '[mailer] SMTP is NOT configured (SMTP_HOST/SMTP_USER/SMTP_PASS missing in server/.env). ' +
        `Password-reset email for ${to} was NOT sent. ` +
        'Configure SMTP (see server/.env.example) to enable reset emails. ' +
        'The reset token is intentionally not logged or returned by the API.'
    );
    return { sent: false, reason: 'smtp-not-configured' };
  }

  const from =
    process.env.SMTP_FROM ||
    `TripShare India <${process.env.SMTP_USER || 'no-reply@localhost'}>`;
  const info = await getTransporter().sendMail({ from, to, subject, text, html });

  if (isCaptureMode()) {
    // jsonTransport returns the full message as JSON in info.message.
    fs.appendFileSync(process.env.MAIL_CAPTURE_FILE, `${info.message}\n`);
    console.log(`[mailer] (test capture) password-reset email for ${to} written to ${process.env.MAIL_CAPTURE_FILE}`);
  } else {
    console.log(`[mailer] password-reset email sent to ${to} (messageId: ${info.messageId})`);
  }
  return { sent: true, messageId: info.messageId };
}

module.exports = { sendPasswordResetEmail, isSmtpConfigured };
