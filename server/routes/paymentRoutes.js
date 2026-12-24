const express = require('express');
const router = express.Router();
const {
  getPaymentConfig,
  createOrder,
  verifyPayment,
  demoConfirm,
  getMyPayments,
  razorpayWebhook
} = require('../controllers/paymentController');
const protect = require('../middleware/authMiddleware');
const {
  validateCreateOrder,
  validatePaymentVerify,
  validateDemoConfirm
} = require('../middleware/validate');

// Public: is real Razorpay configured, or demo mode? (keyId is public)
router.get('/config', getPaymentConfig);

// Razorpay webhook: NO user auth (HMAC signature over the raw body is the
// authentication). express.raw here keeps the exact bytes for signature
// verification; server.js also mounts raw parsing for this path BEFORE the
// global express.json(), otherwise the JSON parser consumes the body first.
router.post(
  '/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  razorpayWebhook
);

// Protected payment flow
router.post('/create-order', protect, validateCreateOrder, createOrder);
router.post('/verify', protect, validatePaymentVerify, verifyPayment);
router.post('/demo-confirm', protect, validateDemoConfirm, demoConfirm);
router.get('/my', protect, getMyPayments);

module.exports = router;
