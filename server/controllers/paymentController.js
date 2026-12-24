const crypto = require('crypto');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const {
  expireBookingIfStale,
  releaseSeatsForBooking
} = require('./bookingController');

// ---------------------------------------------------------------------------
// Razorpay integration.
//
// Real payments only happen when BOTH RAZORPAY_KEY_ID and
// RAZORPAY_KEY_SECRET are set in server/.env. Without them the API runs in
// clearly-labelled DEMO mode: orders are fake ('demo_...' ids), confirming
// one marks the payment 'demo' (never 'paid'), and no real money moves.
// A booking is only marked paid/confirmed after the Razorpay signature is
// verified server-side with the key secret (HMAC SHA256).
// ---------------------------------------------------------------------------

const razorpayKeyId = () => (process.env.RAZORPAY_KEY_ID || '').trim();
const razorpayKeySecret = () => (process.env.RAZORPAY_KEY_SECRET || '').trim();
const isRazorpayEnabled = () => Boolean(razorpayKeyId() && razorpayKeySecret());
// Separate secret set when creating the webhook in the Razorpay dashboard
// (Settings -> Webhooks). NOT the API key secret.
const razorpayWebhookSecret = () => (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

// Lazily required so the server still boots (in demo mode) even if the
// razorpay package is missing.
const getRazorpayClient = () => {
  const Razorpay = require('razorpay');
  return new Razorpay({ key_id: razorpayKeyId(), key_secret: razorpayKeySecret() });
};

// Razorpay checkout signature: HMAC SHA256 of "<orderId>|<paymentId>"
// using the key secret, hex encoded. Constant-time comparison.
const verifyRazorpaySignature = (orderId, paymentId, signature, secret) => {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const expectedBuf = Buffer.from(expected);
  const givenBuf = Buffer.from(String(signature));
  if (expectedBuf.length !== givenBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, givenBuf);
};


// Razorpay webhook signature: HMAC SHA256 of the RAW request body using
// RAZORPAY_WEBHOOK_SECRET, hex encoded (header x-razorpay-signature).
// The body must be the exact bytes Razorpay sent — re-serialised JSON will
// not verify. Routes mount express.raw() for /webhook (see paymentRoutes
// and the pre-JSON mount in server.js).
const verifyWebhookSignature = (rawBody, signature, secret) => {
  if (!rawBody || !signature || !secret) return false;
  const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody));
  if (!bodyBuf.length) return false;
  const expected = crypto.createHmac('sha256', secret).update(bodyBuf).digest('hex');
  const expectedBuf = Buffer.from(expected);
  const givenBuf = Buffer.from(String(signature));
  if (expectedBuf.length !== givenBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, givenBuf);
};

// Mark the linked booking paid/confirmed after a verified real payment.
// If the booking was already cancelled/expired (payment captured late),
// do NOT resurrect it: record that money was taken and flag refundPending
// so an admin refunds it. Returns the booking or null.
const markBookingPaid = async (bookingId, deps = {}) => {
  const BookingModel = deps.Booking || Booking;
  if (!bookingId) return null;
  const confirmed = await BookingModel.findOneAndUpdate(
    { _id: bookingId, status: { $ne: 'cancelled' } },
    { $set: { paymentStatus: 'paid', status: 'confirmed', paymentMethod: 'razorpay' } },
    { new: true }
  );
  if (confirmed) return confirmed;
  return BookingModel.findOneAndUpdate(
    { _id: bookingId },
    { $set: { paymentStatus: 'paid', paymentMethod: 'razorpay', refundPending: true } },
    { new: true }
  );
};

// Apply one verified Razorpay webhook event idempotently. `deps` injectable
// for tests. Never downgrades a paid/refunded payment, never double-applies
// a replay, and refuses to confirm when the captured amount does not match
// the order amount we created.
const processWebhookEvent = async (event, deps = {}) => {
  const PaymentModel = deps.Payment || Payment;
  const type = event?.event || '';
  const paymentEntity = event?.payload?.payment?.entity || null;
  const orderEntity = event?.payload?.order?.entity || null;
  const refundEntity = event?.payload?.refund?.entity || null;

  const orderId = paymentEntity?.order_id || orderEntity?.id || '';
  const razorpayPaymentId = paymentEntity?.id || refundEntity?.payment_id || '';

  let payment = null;
  if (orderId) payment = await PaymentModel.findOne({ razorpayOrderId: orderId });
  if (!payment && razorpayPaymentId) {
    payment = await PaymentModel.findOne({ razorpayPaymentId });
  }
  if (!payment) return { processed: false, ignored: true, reason: 'payment_not_found', event: type };

  payment.lastWebhookEvent = type;
  payment.lastWebhookAt = new Date();

  if (type === 'payment.captured' || type === 'order.paid') {
    if (payment.status === 'paid' || payment.status === 'refunded' || payment.status === 'partially_refunded') {
      await payment.save();
      return { processed: true, duplicate: true, event: type, payment };
    }
    const capturedPaise = Number(paymentEntity?.amount ?? orderEntity?.amount_paid ?? orderEntity?.amount);
    if (Number.isFinite(capturedPaise) && capturedPaise !== payment.amountPaise) {
      await payment.save();
      console.error(`Webhook ${type}: amount mismatch for payment ${payment._id} (got ${capturedPaise}, expected ${payment.amountPaise}); not confirming.`);
      return { processed: false, ignored: true, reason: 'amount_mismatch', event: type, payment };
    }
    payment.status = 'paid';
    payment.demo = false;
    if (razorpayPaymentId) payment.razorpayPaymentId = razorpayPaymentId;
    payment.method = paymentEntity?.method || payment.method || 'razorpay';
    payment.paidAt = payment.paidAt || new Date();
    await payment.save();
    const booking = await markBookingPaid(payment.booking, deps);
    return { processed: true, event: type, payment, booking };
  }

  if (type === 'payment.failed') {
    if (payment.status !== 'created') {
      await payment.save();
      return { processed: true, duplicate: true, event: type, payment };
    }
    payment.status = 'failed';
    if (razorpayPaymentId) payment.razorpayPaymentId = razorpayPaymentId;
    payment.failureReason = paymentEntity?.error_description || paymentEntity?.error_code || 'payment_failed';
    await payment.save();
    // Booking stays pending (user may retry) until payment-timeout expiry
    // cancels it and releases seats; only mirror the failure state.
    let booking = null;
    if (payment.booking) {
      const BookingModel = deps.Booking || Booking;
      booking = await BookingModel.findOneAndUpdate(
        { _id: payment.booking, status: 'pending', paymentStatus: 'pending' },
        { $set: { paymentStatus: 'failed' } },
        { new: true }
      );
    }
    return { processed: true, event: type, payment, booking };
  }

  if (type === 'refund.processed' || type === 'refund.created') {
    // refundEntity.amount is THIS refund's amount, not a cumulative total.
    // Accumulate it — unless it is the same refund an admin already
    // recorded via the refund API (same refund id), which must not
    // double-count when the webhook for it arrives.
    const refundPaise = Number(refundEntity?.amount);
    const alreadyRecorded = Boolean(refundEntity?.id) && payment.razorpayRefundId === refundEntity.id;
    if (Number.isFinite(refundPaise) && refundPaise > 0 && !alreadyRecorded) {
      payment.refundedAmountPaise = Math.min(
        payment.amountPaise,
        (payment.refundedAmountPaise || 0) + refundPaise
      );
    }
    if (refundEntity?.id) payment.razorpayRefundId = refundEntity.id;
    payment.refundedAt = payment.refundedAt || new Date();
    payment.status = payment.refundedAmountPaise >= payment.amountPaise ? 'refunded' : 'partially_refunded';
    await payment.save();
    let booking = null;
    if (payment.booking && payment.status === 'refunded') {
      const BookingModel = deps.Booking || Booking;
      booking = await BookingModel.findOneAndUpdate(
        { _id: payment.booking },
        { $set: { paymentStatus: 'refunded', refundPending: false } },
        { new: true }
      );
    }
    return { processed: true, event: type, payment, booking };
  }

  await payment.save();
  return { processed: false, ignored: true, reason: 'unhandled_event', event: type, payment };
};

// POST /api/payments/webhook - Razorpay server-to-server callback.
// No user auth: authenticity is the HMAC signature over the raw body.
// Point the Razorpay dashboard webhook at https://<host>/api/payments/webhook
// with events payment.captured, payment.failed, order.paid (+ refund.*).
const razorpayWebhook = async (req, res) => {
  try {
    const secret = razorpayWebhookSecret();
    if (!secret) {
      // Demo/unconfigured: refuse rather than process unverified events.
      return res.status(503).json({
        success: false,
        demo: !isRazorpayEnabled(),
        message: 'Razorpay webhook is not configured on the server (RAZORPAY_WEBHOOK_SECRET is not set). Event not processed.'
      });
    }
    const rawBody = Buffer.isBuffer(req.body) ? req.body : null;
    if (!rawBody) {
      // Global JSON parser consumed the body first — signature cannot be
      // checked against re-serialised JSON. server.js mounts express.raw
      // for this path before express.json; this guards misconfiguration.
      console.error('Razorpay webhook received without raw body; check express.raw mount order in server.js.');
      return res.status(400).json({ success: false, message: 'Webhook raw body unavailable.' });
    }
    const signature = req.headers['x-razorpay-signature'];
    if (!verifyWebhookSignature(rawBody, signature, secret)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }
    let event;
    try {
      event = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid webhook JSON.' });
    }
    const result = await processWebhookEvent(event);
    // Always 200 for a verified event (even ignored/duplicate) so Razorpay
    // does not retry events we have deliberately decided not to apply.
    return res.json({
      success: true,
      received: true,
      event: result.event,
      processed: result.processed,
      ...(result.duplicate ? { duplicate: true } : {}),
      ...(result.ignored ? { ignored: true, reason: result.reason } : {})
    });
  } catch (err) {
    console.error('Razorpay webhook failed:', err.message);
    // 500 -> Razorpay retries with backoff; processing is idempotent.
    return res.status(500).json({ success: false, message: 'Webhook processing failed.' });
  }
};

const DEMO_MESSAGE =
  'DEMO MODE: Razorpay keys are not configured on the server, so this is a ' +
  'simulated payment only. No real money will be charged or received.';

// GET /api/payments/config - public. Tells the client whether real Razorpay
// checkout is available or it should show the demo flow. The key ID is a
// public identifier (safe to expose); the secret never leaves the server.
const getPaymentConfig = async (req, res) => {
  const enabled = isRazorpayEnabled();
  res.json({
    success: true,
    enabled,
    demo: !enabled,
    keyId: enabled ? razorpayKeyId() : null,
    currency: 'INR',
    message: enabled ? 'Razorpay payments are enabled.' : DEMO_MESSAGE
  });
};

// POST /api/payments/create-order - protected.
// Body: { bookingId }  OR  { amount (INR), purpose, referenceId }.
// With bookingId the amount is computed HERE from the Booking record —
// any client-sent total is ignored.
const createOrder = async (req, res) => {
  try {
    const { bookingId, amount, purpose, referenceId } = req.body || {};

    let booking = null;
    let amountPaise;
    let paymentPurpose = 'booking';
    let paymentReferenceId = '';

    if (bookingId) {
      booking = await Booking.findById(bookingId);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }
      if (String(booking.user) !== String(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'You can only pay for your own bookings.' });
      }
      if (booking.status === 'cancelled') {
        return res.status(400).json({ success: false, message: 'This booking is cancelled.' });
      }
      if (['paid', 'completed'].includes(booking.paymentStatus)) {
        return res.status(400).json({ success: false, message: 'This booking is already paid.' });
      }
      // Lazy payment-timeout expiry: an unpaid booking past its window is
      // cancelled and its seats released instead of taking late payment.
      const { expired } = await expireBookingIfStale(booking);
      if (expired) {
        return res.status(410).json({
          success: false,
          message: 'This booking expired because payment was not completed in time and its seats were released. Please book again.'
        });
      }
      // Server-side amount from the booking record — never trust the client.
      amountPaise = Math.round(Number(booking.totalAmount || 0) * 100);
      paymentReferenceId = String(booking._id);
    } else {
      // Generic payment (no booking). NOTE: for any future paid feature,
      // derive the amount from a server-side record like the booking flow
      // above instead of trusting this client-sent amount.
      const amountInr = Number(amount);
      if (!purpose || !Number.isFinite(amountInr) || amountInr <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Provide either bookingId, or a positive amount with a purpose.'
        });
      }
      if (amountInr > 1000000) {
        return res.status(400).json({ success: false, message: 'Amount exceeds the maximum allowed.' });
      }
      amountPaise = Math.round(amountInr * 100);
      paymentPurpose = String(purpose).trim();
      paymentReferenceId = referenceId ? String(referenceId) : '';
    }

    if (!amountPaise || amountPaise < 100) {
      return res.status(400).json({ success: false, message: 'Amount must be at least ₹1.' });
    }

    const enabled = isRazorpayEnabled();

    const payment = await Payment.create({
      user: req.user._id,
      booking: booking ? booking._id : null,
      purpose: paymentPurpose,
      referenceId: paymentReferenceId,
      amountPaise,
      currency: 'INR',
      status: 'created',
      demo: !enabled,
      method: enabled ? 'razorpay' : 'demo'
    });

    if (!enabled) {
      // Demo order: clearly fake id, payment stays 'created' until
      // /demo-confirm marks it 'demo'. Never 'paid'.
      payment.razorpayOrderId = `demo_${crypto.randomBytes(12).toString('hex')}`;
      await payment.save();

      return res.status(201).json({
        success: true,
        demo: true,
        message: DEMO_MESSAGE,
        paymentId: payment._id,
        orderId: payment.razorpayOrderId,
        amountPaise,
        amount: amountPaise / 100,
        currency: 'INR',
        keyId: null,
        bookingId: booking ? booking._id : null
      });
    }

    // Real Razorpay order.
    let order;
    try {
      const razorpay = getRazorpayClient();
      order = await razorpay.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: (booking ? booking.bookingReference : String(payment._id)).slice(0, 40),
        notes: {
          paymentId: String(payment._id),
          bookingId: booking ? String(booking._id) : '',
          purpose: paymentPurpose
        }
      });
    } catch (err) {
      payment.status = 'failed';
      await payment.save();
      console.error('Razorpay order creation failed:', err.message);
      return res.status(502).json({
        success: false,
        message: 'Could not create payment order with Razorpay. Please try again.'
      });
    }

    payment.razorpayOrderId = order.id;
    await payment.save();

    return res.status(201).json({
      success: true,
      demo: false,
      message: 'Razorpay order created.',
      paymentId: payment._id,
      orderId: order.id,
      amountPaise,
      amount: amountPaise / 100,
      currency: 'INR',
      keyId: razorpayKeyId(),
      bookingId: booking ? booking._id : null
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not create payment order.', error: err.message });
  }
};

// POST /api/payments/verify - protected.
// Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
// (camelCase orderId/paymentId/signature also accepted.)
// Only a valid server-side signature marks anything as paid.
const verifyPayment = async (req, res) => {
  try {
    if (!isRazorpayEnabled()) {
      return res.status(400).json({
        success: false,
        demo: true,
        message: 'Razorpay is not configured on the server (demo mode). Use /api/payments/demo-confirm for demo payments.'
      });
    }

    const body = req.body || {};
    const orderId = body.razorpay_order_id || body.orderId;
    const razorpayPaymentId = body.razorpay_payment_id || body.razorpayPaymentId;
    const signature = body.razorpay_signature || body.signature;

    if (!orderId || !razorpayPaymentId || !signature) {
      return res.status(400).json({
        success: false,
        message: 'razorpay_order_id, razorpay_payment_id and razorpay_signature are required.'
      });
    }

    const payment = await Payment.findOne({ razorpayOrderId: orderId });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment order not found.' });
    }
    if (String(payment.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'This payment does not belong to you.' });
    }

    // Verify the signature FIRST, even for an already-paid payment: an
    // idempotent replay must still prove it came from Razorpay checkout,
    // not merely know the order/payment ids.
    const valid = verifyRazorpaySignature(orderId, razorpayPaymentId, signature, razorpayKeySecret());
    if (!valid) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature. Payment not verified.' });
    }

    // Idempotent: same payment already verified.
    if (payment.status === 'paid' && payment.razorpayPaymentId === razorpayPaymentId) {
      return res.json({ success: true, demo: false, message: 'Payment already verified.', payment });
    }
    if (['paid', 'refunded', 'partially_refunded', 'demo'].includes(payment.status)) {
      return res.status(400).json({
        success: false,
        message: `This payment order is already ${payment.status} and cannot be verified again.`
      });
    }

    payment.status = 'paid';
    payment.demo = false;
    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = signature;
    payment.method = body.method || 'razorpay';
    payment.paidAt = new Date();
    await payment.save();

    // Confirms the booking, or flags refundPending if it was already
    // cancelled/expired before this payment landed.
    const booking = await markBookingPaid(payment.booking);

    res.json({
      success: true,
      demo: false,
      message: 'Payment verified successfully.',
      payment,
      booking
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Payment verification failed.', error: err.message });
  }
};

// POST /api/payments/demo-confirm - protected.
// ONLY works when Razorpay keys are absent. Marks the payment 'demo'
// (never 'paid') and the booking paymentStatus 'demo'. No real money.
const demoConfirm = async (req, res) => {
  try {
    if (isRazorpayEnabled()) {
      return res.status(403).json({
        success: false,
        message: 'Demo payments are disabled because real Razorpay payments are configured.'
      });
    }

    const body = req.body || {};
    const { paymentId, orderId } = body;
    if (!paymentId && !orderId) {
      return res.status(400).json({ success: false, message: 'paymentId or orderId is required.' });
    }

    const payment = paymentId
      ? await Payment.findById(paymentId)
      : await Payment.findOne({ razorpayOrderId: orderId });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found.' });
    }
    if (String(payment.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'This payment does not belong to you.' });
    }
    if (!payment.demo) {
      return res.status(400).json({ success: false, message: 'This is not a demo payment.' });
    }
    if (payment.status === 'demo') {
      return res.json({ success: true, demo: true, message: DEMO_MESSAGE, payment });
    }
    if (payment.status !== 'created') {
      return res.status(400).json({ success: false, message: `Payment cannot be demo-confirmed from status '${payment.status}'.` });
    }

    payment.status = 'demo';
    payment.method = 'demo';
    payment.demoConfirmedAt = new Date();
    await payment.save();

    let booking = null;
    if (payment.booking) {
      // paymentStatus 'demo' only — the booking is NOT paid/confirmed.
      booking = await Booking.findByIdAndUpdate(
        payment.booking,
        { paymentStatus: 'demo', paymentMethod: 'demo' },
        { new: true }
      );
    }

    res.json({
      success: true,
      demo: true,
      message: `Demo payment recorded. ${DEMO_MESSAGE}`,
      payment,
      booking
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not confirm demo payment.', error: err.message });
  }
};


// Core refund logic (deps injectable for tests). Returns
// { statusCode, body } so the HTTP handler stays thin.
//
// - Demo payment / demo mode: clearly-labelled simulated refund, no API
//   call, no real money. A real paid payment with keys since removed is
//   refused (503) rather than faked.
// - Real payment: Razorpay refunds API for the requested amount (default:
//   full remaining). Partial refunds accumulate; booking paymentStatus
//   becomes 'refunded' only on a full refund.
// - Idempotent: an already fully-refunded payment returns 200 without
//   calling Razorpay again.
const refundPaymentById = async (paymentId, options = {}, deps = {}) => {
  const PaymentModel = deps.Payment || Payment;
  const BookingModel = deps.Booking || Booking;
  const enabled = deps.razorpayEnabled !== undefined ? deps.razorpayEnabled : isRazorpayEnabled();

  const payment = await PaymentModel.findById(paymentId);
  if (!payment) {
    return { statusCode: 404, body: { success: false, message: 'Payment not found.' } };
  }

  const alreadyRefunded = payment.refundedAmountPaise || 0;
  const remainingPaise = payment.amountPaise - alreadyRefunded;
  if (payment.status === 'refunded' || remainingPaise <= 0) {
    return {
      statusCode: 200,
      body: { success: true, demo: Boolean(payment.demo), duplicate: true, message: 'Payment is already fully refunded.', payment }
    };
  }
  if (!['paid', 'partially_refunded', 'demo'].includes(payment.status)) {
    return {
      statusCode: 400,
      body: { success: false, message: `Only a paid payment can be refunded (current status: '${payment.status}').` }
    };
  }

  let refundPaise = remainingPaise;
  if (options.amountPaise !== undefined || options.amount !== undefined) {
    refundPaise = options.amountPaise !== undefined
      ? Math.round(Number(options.amountPaise))
      : Math.round(Number(options.amount) * 100);
    if (!Number.isFinite(refundPaise) || refundPaise <= 0 || refundPaise > remainingPaise) {
      return {
        statusCode: 400,
        body: { success: false, message: `Refund amount must be between 1 and ${remainingPaise} paise (remaining refundable).` }
      };
    }
  }

  const applyRefund = async ({ refundId, demo }) => {
    payment.refundedAmountPaise = alreadyRefunded + refundPaise;
    payment.razorpayRefundId = refundId;
    payment.refundedAt = new Date();
    payment.status = payment.refundedAmountPaise >= payment.amountPaise ? 'refunded' : 'partially_refunded';
    await payment.save();

    let booking = null;
    let seatsReleased = false;
    if (payment.booking) {
      if (payment.status === 'refunded') {
        booking = await BookingModel.findOneAndUpdate(
          { _id: payment.booking },
          {
            $set: {
              paymentStatus: 'refunded',
              refundPending: false,
              ...(options.cancelBooking
                ? { status: 'cancelled', cancelledAt: new Date(), cancellationReason: 'admin_refund' }
                : {})
            }
          },
          { new: true }
        );
        // Seats come back only when the booking is cancelled (here via
        // cancelBooking, or earlier via the cancel endpoint).
        if (booking && booking.status === 'cancelled') {
          seatsReleased = await releaseSeatsForBooking(booking, deps);
        }
      } else {
        booking = await BookingModel.findById(payment.booking);
      }
    }
    return { booking, seatsReleased };
  };

  // Demo path: no keys, or this payment itself was a demo payment.
  if (payment.demo || !enabled) {
    if (!payment.demo && payment.status !== 'demo') {
      return {
        statusCode: 503,
        body: {
          success: false,
          demo: true,
          message: 'DEMO MODE: Razorpay keys are not configured, so a real refund cannot be issued for this payment. Configure RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET and retry. No refund was made.'
        }
      };
    }
    const { booking, seatsReleased } = await applyRefund({
      refundId: `demo_refund_${crypto.randomBytes(8).toString('hex')}`,
      demo: true
    });
    return {
      statusCode: 200,
      body: {
        success: true,
        demo: true,
        message: `DEMO MODE: simulated refund of ₹${(refundPaise / 100).toFixed(2)} recorded. No real money was charged or refunded.`,
        refundAmountPaise: refundPaise,
        seatsReleased,
        payment,
        booking
      }
    };
  }

  if (!payment.razorpayPaymentId) {
    return { statusCode: 400, body: { success: false, message: 'Payment has no Razorpay payment id to refund.' } };
  }

  let refund;
  try {
    const razorpay = deps.razorpayClient || getRazorpayClient();
    refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
      amount: refundPaise,
      speed: options.speed === 'optimum' ? 'optimum' : 'normal',
      notes: {
        paymentId: String(payment._id),
        bookingId: payment.booking ? String(payment.booking) : '',
        reason: String(options.reason || 'admin_refund').slice(0, 100)
      }
    });
  } catch (err) {
    console.error('Razorpay refund failed:', err.message);
    return {
      statusCode: 502,
      body: { success: false, message: 'Razorpay refund failed. No refund was recorded; please retry or refund from the Razorpay dashboard.' }
    };
  }

  const { booking, seatsReleased } = await applyRefund({ refundId: refund.id, demo: false });
  return {
    statusCode: 200,
    body: {
      success: true,
      demo: false,
      message: `Refund of ₹${(refundPaise / 100).toFixed(2)} issued via Razorpay. It typically reaches the original payment method in 5-7 business days.`,
      refundAmountPaise: refundPaise,
      refundId: refund.id,
      refundStatus: refund.status || 'processed',
      seatsReleased,
      payment,
      booking
    }
  };
};

// POST /api/admin/payments/:id/refund - admin only (guarded in adminRoutes).
// Body: { amountPaise? | amount? (INR), reason?, speed?, cancelBooking? }
const refundPayment = async (req, res) => {
  try {
    const { statusCode, body } = await refundPaymentById(req.params.id, req.body || {});
    res.status(statusCode).json(body);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not process refund.', error: err.message });
  }
};

// GET /api/payments/my - protected. Current user's payments, newest first.
const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate('booking', 'bookingReference bookingType totalAmount paymentStatus status')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, count: payments.length, payments });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch payments.', error: err.message });
  }
};

module.exports = {
  getPaymentConfig,
  createOrder,
  verifyPayment,
  demoConfirm,
  getMyPayments,
  razorpayWebhook,
  refundPayment,
  // Exported for unit tests / reuse.
  isRazorpayEnabled,
  verifyRazorpaySignature,
  verifyWebhookSignature,
  processWebhookEvent,
  refundPaymentById,
  markBookingPaid
};
