/**
 * Shared test setup. Each test file runs in its own process (node:test),
 * sets any env it needs BEFORE requiring this helper, and gets its own
 * in-memory MongoDB. No real database, Razorpay account or SMTP is used.
 */
process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret-not-for-production';
process.env.BOOKING_EXPIRY_JOB_DISABLED = 'true';
// Demo payment mode unless a test file explicitly set test keys first.
if (process.env.RAZORPAY_KEY_ID === undefined) process.env.RAZORPAY_KEY_ID = '';
if (process.env.RAZORPAY_KEY_SECRET === undefined) process.env.RAZORPAY_KEY_SECRET = '';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

let mongoServer = null;
let app = null;

function loadApp() {
  if (!app) app = require('../app');
  return app;
}

async function startDb() {
  // Generous launch timeout: first run downloads the mongod binary and
  // small CI/dev machines can be slow to start it.
  mongoServer = await MongoMemoryServer.create({ instance: { launchTimeout: 120000 } });
  await mongoose.connect(mongoServer.getUri());
  return loadApp();
}

async function stopDb() {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}

async function clearDb() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

let userSeq = 0;
function userPayload(overrides = {}) {
  userSeq += 1;
  return {
    fullName: `Test Traveller ${userSeq}`,
    email: `traveller${userSeq}@example.com`,
    phone: '9876543210',
    city: 'Chandigarh',
    password: 'Test@1234',
    confirmPassword: 'Test@1234',
    ...overrides
  };
}

async function signupUser(appInstance, overrides = {}) {
  const payload = userPayload(overrides);
  const res = await request(appInstance).post('/api/auth/signup').send(payload);
  return { payload, res, token: res.body.token, user: res.body.user };
}

module.exports = { loadApp, startDb, stopDb, clearDb, userPayload, signupUser, request, mongoose };
