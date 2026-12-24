const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { sendPasswordResetEmail } = require('../utils/mailer');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9]{10}$/;
// Min 6 characters, at least 1 uppercase, 1 lowercase, 1 number, 1 special character.
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()\-_=+{}[\]:;"'<>,.?/~`|\\]).{6,}$/;
const PASSWORD_HINT = 'Password must be at least 6 characters and include an uppercase letter, a lowercase letter, a number, and a special character.';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });

// POST /api/auth/signup
const signup = async (req, res) => {
  try {
    const { fullName, email, phone, city, password, confirmPassword } = req.body;

    if (!fullName || !email || !phone || !city || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!PHONE_RE.test(phone)) {
      return res.status(400).json({ success: false, message: 'Phone number must be exactly 10 digits.' });
    }
    if (!PASSWORD_RE.test(password)) {
      return res.status(400).json({ success: false, message: PASSWORD_HINT });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      phone,
      city,
      password: hashed,
      travelStyle: req.body.travelStyle || 'Adventure',
      interests: req.body.interests || ['Mountains', 'Trekking'],
      budgetLevel: req.body.budgetLevel || 'Moderate',
      transportPref: req.body.transportPref || 'Shared Cabs'
    });

    const token = signToken(user);
    res.status(201).json({ success: true, message: 'Account created successfully.', token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Signup failed.', error: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({ success: true, message: 'Logged in successfully.', token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Login failed.', error: err.message });
  }
};

// GET /api/auth/me  (protected) - used on page refresh to restore session
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user.toSafeObject() });
};

// Hash a reset token before storing/comparing, so a database leak does
// not expose usable reset tokens.
const hashResetToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// POST /api/auth/forgot-password
// Security: the reset token is NEVER returned in the response (anyone who
// knows an email could otherwise take over the account), and the response
// is identical whether or not the account exists (no email enumeration).
// Only the SHA256 hash of the token is stored. The raw token is emailed to
// the user via Nodemailer/SMTP (utils/mailer.js, SMTP_* + APP_URL env vars)
// as a link <APP_URL>/reset-password?email=...&token=<rawToken> plus a
// paste-able token. If SMTP is not configured, the mailer logs a clear
// warning in the server console only — the token is never logged and never
// returned in the API response. Do NOT re-add it as a shortcut.
const forgotPassword = async (req, res) => {
  const genericMessage =
    'If an account with this email exists, password reset instructions have been sent to it.';
  try {
    const { email } = req.body;
    const user = email ? await User.findOne({ email: String(email).toLowerCase() }) : null;

    if (user) {
      const rawResetToken = crypto.randomBytes(32).toString('hex');
      user.resetToken = hashResetToken(rawResetToken);
      user.resetTokenExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
      await user.save();
      try {
        await sendPasswordResetEmail({
          to: user.email,
          fullName: user.fullName,
          rawToken: rawResetToken
        });
      } catch (mailErr) {
        // Keep the response generic (no enumeration / no token leak);
        // the failure detail stays in the server console.
        console.error(
          `[auth] Failed to send password-reset email to ${user.email}:`,
          mailErr.message
        );
      }
    }

    res.json({ success: true, message: genericMessage });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not process request.', error: err.message });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { email, resetToken, newPassword } = req.body;
    if (!newPassword || !PASSWORD_RE.test(newPassword)) {
      return res.status(400).json({ success: false, message: PASSWORD_HINT });
    }

    if (!resetToken) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or has expired.' });
    }

    const user = await User.findOne({
      email: (email || '').toLowerCase(),
      resetToken: hashResetToken(resetToken),
      resetTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or has expired.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetToken = null;
    user.resetTokenExpires = null;
    await user.save();

    res.json({ success: true, message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not reset password.', error: err.message });
  }
};

module.exports = { signup, login, getMe, forgotPassword, resetPassword };
