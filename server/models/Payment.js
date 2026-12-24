const mongoose = require('mongoose');

// One payment attempt. A booking can have several Payment records
// (e.g. a failed attempt, then a successful retry).
//
// status meanings — never fake a real payment:
//   'created' - order created, payment not completed yet
//   'paid'    - REAL Razorpay payment, signature verified server-side
//   'failed'  - Razorpay order/payment failed or signature invalid
//   'demo'    - DEMO ONLY (no Razorpay keys configured): no real money
//               moved. Must never be counted as revenue.
//   'refunded' / 'partially_refunded' - Razorpay refund issued by an admin
//               (or a clearly-labelled demo refund when payment.demo).
const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    // For non-booking payments: what it is for + the related record id.
    purpose: { type: String, default: 'booking', trim: true },
    referenceId: { type: String, default: '' },

    // Amount is always stored in paise (INR minor unit), as Razorpay uses.
    amountPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },

    razorpayOrderId: { type: String, default: '', index: true },
    razorpayPaymentId: { type: String, default: '' },
    razorpaySignature: { type: String, default: '' },

    status: {
      type: String,
      enum: ['created', 'paid', 'failed', 'demo', 'refunded', 'partially_refunded'],
      default: 'created',
      index: true
    },
    // Refund bookkeeping (admin-issued via Razorpay refunds API, or a
    // labelled demo refund). refundedAmountPaise accumulates partial refunds.
    razorpayRefundId: { type: String, default: '' },
    refundedAmountPaise: { type: Number, default: 0, min: 0 },
    refundedAt: { type: Date, default: null },
    failureReason: { type: String, default: '' },
    // Last Razorpay webhook event applied (audit / idempotency debugging).
    lastWebhookEvent: { type: String, default: '' },
    lastWebhookAt: { type: Date, default: null },
    // True when created without Razorpay keys (demo mode, no real money).
    demo: { type: Boolean, default: false },
    method: { type: String, default: '' }, // e.g. 'razorpay', 'upi', 'card', 'demo'

    paidAt: { type: Date, default: null }, // only for real 'paid' payments
    demoConfirmedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ booking: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
