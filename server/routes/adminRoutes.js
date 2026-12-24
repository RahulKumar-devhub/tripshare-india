const express = require('express');
const router = express.Router();
const {
  getMetrics,
  getAnalytics,
  getUsers,
  updateUser,
  updateBookingStatus,
  getStats,
  getCustomers,
  getCustomerById,
  getAdminBookings,
  getAdminPayments,
  getAdminTrips,
  getAdminMessages,
  getAdminContactRequests
} = require('../controllers/adminController');
const { refundPayment } = require('../controllers/paymentController');
const protect = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/adminMiddleware');

// Protect ALL admin routes: must be logged in AND role === 'admin'.
// Non-admin users get 403 from isAdmin; anonymous users get 401.
router.use(protect, isAdmin);

// Existing endpoints (kept working)
router.get('/metrics', getMetrics);
router.get('/analytics', getAnalytics);
router.get('/users', getUsers);
router.patch('/users/:id', updateUser);
router.patch('/bookings/:id/status', updateBookingStatus);

// Admin panel data
router.get('/stats', getStats);
router.get('/customers', getCustomers);
router.get('/customers/:id', getCustomerById);
router.get('/bookings', getAdminBookings);
router.get('/payments', getAdminPayments);
// Admin-only Razorpay refund (demo-labelled when keys/demo payment).
// Body: { amountPaise? | amount? (INR), reason?, speed?, cancelBooking? }
router.post('/payments/:id/refund', refundPayment);
router.get('/trips', getAdminTrips);
router.get('/messages', getAdminMessages);
router.get('/contact-requests', getAdminContactRequests);

module.exports = router;
