/**
 * Razorpay signature verification with TEST keys (fake values, no network:
 * order creation against Razorpay's API is not exercised here — Payment
 * records are inserted directly to simulate a created order, then the
 * verify/webhook endpoints are tested over HTTP with real HMACs).
 */
process.env.RAZORPAY_KEY_ID = 'rzp_test_fake_key_id';
process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_for_hmac_only';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_for_hmac_only';

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { startDb, stopDb, signupUser, request } = require('./helpers');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { verifyRazorpaySignature, verifyWebhookSignature } = require('../controllers/paymentController');

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');

let app;
before(async () => {
  app = await startDb();
});
after(stopDb);

async function makeBookingAndPayment(userId, orderId) {
  const booking = await Booking.create({
    user: userId,
    bookingType: 'experience',
    quantity: 1,
    totalAmount: 1000,
    paymentStatus: 'pending',
    status: 'pending'
  });
  const payment = await Payment.create({
    user: userId,
    booking: booking._id,
    amountPaise: 100000,
    status: 'created',
    demo: false,
    method: 'razorpay',
    razorpayOrderId: orderId
  });
  return { booking, payment };
}

describe('signature helpers', () => {
  test('valid HMAC passes, invalid/wrong-secret fails', () => {
    const sig = hmac(process.env.RAZORPAY_KEY_SECRET, 'order_1|pay_1');
    assert.equal(verifyRazorpaySignature('order_1', 'pay_1', sig, process.env.RAZORPAY_KEY_SECRET), true);
    assert.equal(verifyRazorpaySignature('order_1', 'pay_1', 'a'.repeat(64), process.env.RAZORPAY_KEY_SECRET), false);
    assert.equal(verifyRazorpaySignature('order_1', 'pay_2', sig, process.env.RAZORPAY_KEY_SECRET), false);
    assert.equal(verifyRazorpaySignature('order_1', 'pay_1', sig, 'other_secret'), false);
    assert.equal(verifyRazorpaySignature('order_1', 'pay_1', '', process.env.RAZORPAY_KEY_SECRET), false);
  });

  test('webhook HMAC is over the raw body', () => {
    const raw = Buffer.from('{"event":"payment.captured"}');
    const sig = hmac(process.env.RAZORPAY_WEBHOOK_SECRET, raw);
    assert.equal(verifyWebhookSignature(raw, sig, process.env.RAZORPAY_WEBHOOK_SECRET), true);
    assert.equal(verifyWebhookSignature(Buffer.from('{"event":"x"}'), sig, process.env.RAZORPAY_WEBHOOK_SECRET), false);
  });
});

describe('POST /api/payments/verify', () => {
  test('invalid signature does not mark paid; valid signature confirms booking', async () => {
    const { token, user } = await signupUser(app);
    const { booking } = await makeBookingAndPayment(user._id, 'order_test_verify');

    const invalid = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: 'order_test_verify',
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: 'b'.repeat(64)
      });
    assert.equal(invalid.status, 400);
    let stored = await Booking.findById(booking._id);
    assert.equal(stored.paymentStatus, 'pending');
    assert.equal(stored.status, 'pending');

    const signature = hmac(process.env.RAZORPAY_KEY_SECRET, 'order_test_verify|pay_test_1');
    const valid = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: 'order_test_verify',
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: signature
      });
    assert.equal(valid.status, 200);
    assert.equal(valid.body.payment.status, 'paid');
    stored = await Booking.findById(booking._id);
    assert.equal(stored.paymentStatus, 'paid');
    assert.equal(stored.status, 'confirmed');

    // Replay with a BAD signature must not succeed just because it is paid.
    const replayBad = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: 'order_test_verify',
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: 'c'.repeat(64)
      });
    assert.equal(replayBad.status, 400);

    // Replay with the correct signature is idempotent.
    const replay = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: 'order_test_verify',
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: signature
      });
    assert.equal(replay.status, 200);
    assert.match(replay.body.message, /already verified/);
  });

  test('malformed verify payload is 400 from validation', async () => {
    const { token } = await signupUser(app);
    const res = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({ razorpay_order_id: 'order_x' });
    assert.equal(res.status, 400);
  });
});

describe('POST /api/payments/webhook', () => {
  test('bad signature rejected; signed payment.captured confirms booking', async () => {
    const { user } = await signupUser(app);
    const { booking } = await makeBookingAndPayment(user._id, 'order_test_webhook');

    const event = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: 'pay_webhook_1', order_id: 'order_test_webhook', amount: 100000, method: 'upi' }
        }
      }
    };
    const raw = JSON.stringify(event);

    const bad = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'd'.repeat(64))
      .send(raw);
    assert.equal(bad.status, 400);
    assert.equal((await Booking.findById(booking._id)).paymentStatus, 'pending');

    const good = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', hmac(process.env.RAZORPAY_WEBHOOK_SECRET, raw))
      .send(raw);
    assert.equal(good.status, 200);
    assert.equal(good.body.processed, true);
    const stored = await Booking.findById(booking._id);
    assert.equal(stored.paymentStatus, 'paid');
    assert.equal(stored.status, 'confirmed');
  });

  test('amount mismatch is not confirmed', async () => {
    const { user } = await signupUser(app);
    const { booking } = await makeBookingAndPayment(user._id, 'order_test_mismatch');
    const raw = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: { entity: { id: 'pay_mm', order_id: 'order_test_mismatch', amount: 100, method: 'card' } }
      }
    });
    const res = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', hmac(process.env.RAZORPAY_WEBHOOK_SECRET, raw))
      .send(raw);
    assert.equal(res.status, 200);
    assert.equal(res.body.ignored, true);
    assert.equal((await Booking.findById(booking._id)).paymentStatus, 'pending');
  });
});
