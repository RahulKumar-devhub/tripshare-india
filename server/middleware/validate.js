/**
 * Lightweight manual request validation for the key write routes
 * (auth register/login, booking create, payment create/verify).
 *
 * Why: controllers assumed well-typed JSON. Non-string values such as
 * {"email": {"$gt": ""}} (NoSQL-injection shape) or guests=null used to
 * crash with a 500 or reach Mongoose queries unchecked. These validators
 * reject wrong types/shapes with a clean 400 before the controller runs.
 * They intentionally mirror the rules the controllers/client already use,
 * so valid client payloads are unaffected.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9]{10}$/;
const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;
const SIGNATURE_RE = /^[a-fA-F0-9]{64}$/; // Razorpay HMAC-SHA256 hex
// Min 6 chars, 1 upper, 1 lower, 1 number, 1 special (same as authController).
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()\-_=+{}[\]:;"'<>,.?/~`|\\]).{6,}$/;
const PASSWORD_HINT =
  'Password must be at least 6 characters and include an uppercase letter, a lowercase letter, a number, and a special character.';

// Mirrors the enums in models/User.js.
const TRAVEL_STYLES = ['Backpacker', 'Roadtripper', 'Luxury', 'Adventure', 'Cultural', 'Solo Explorer', 'Weekend Escaper'];
const BUDGET_LEVELS = ['Budget', 'Moderate', 'Comfort', 'Luxury'];
const TRANSPORT_PREFS = ['Public / Trains', 'Self-Drive / Bikes', 'Flights', 'Shared Cabs'];
const INTERESTS = [
  'Mountains', 'Beaches', 'Trekking', 'Photography', 'Food', 'Nightlife',
  'Culture', 'Spiritual', 'Wildlife', 'Road Trips', 'Backpacking', 'Luxury',
  'Camping', 'Heritage'
];

const isPlainObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const isString = (v, { min = 0, max = 500 } = {}) =>
  typeof v === 'string' && v.trim().length >= min && v.length <= max;
const isIntInRange = (v, min, max) => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
};
const isValidDateValue = (v) =>
  (typeof v === 'string' || typeof v === 'number') && !Number.isNaN(new Date(v).getTime());

function makeValidator(check) {
  return (req, res, next) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ success: false, message: 'Request body must be a JSON object.' });
    }
    const errors = [];
    check(req.body, errors);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }
    return next();
  };
}

const checkEmail = (body, errors, field = 'email') => {
  if (!isString(body[field], { min: 3, max: 254 }) || !EMAIL_RE.test(body[field].trim())) {
    errors.push('Please enter a valid email address.');
  }
};

// POST /api/auth/signup
const validateSignup = makeValidator((body, errors) => {
  if (!isString(body.fullName, { min: 2, max: 100 })) errors.push('Full name is required (2-100 characters).');
  checkEmail(body, errors);
  if (typeof body.phone !== 'string' || !PHONE_RE.test(body.phone.trim())) {
    errors.push('Phone number must be exactly 10 digits.');
  }
  if (!isString(body.city, { min: 1, max: 100 })) errors.push('City is required.');
  if (typeof body.password !== 'string' || body.password.length > 128 || !PASSWORD_RE.test(body.password)) {
    errors.push(PASSWORD_HINT);
  }
  if (typeof body.confirmPassword !== 'string' || body.confirmPassword !== body.password) {
    errors.push('Passwords do not match.');
  }
  if (body.travelStyle !== undefined && !TRAVEL_STYLES.includes(body.travelStyle)) {
    errors.push('Invalid travel style.');
  }
  if (body.budgetLevel !== undefined && !BUDGET_LEVELS.includes(body.budgetLevel)) {
    errors.push('Invalid budget level.');
  }
  if (body.transportPref !== undefined && !TRANSPORT_PREFS.includes(body.transportPref)) {
    errors.push('Invalid transport preference.');
  }
  if (
    body.interests !== undefined &&
    (!Array.isArray(body.interests) ||
      body.interests.length > 20 ||
      body.interests.some((i) => !INTERESTS.includes(i)))
  ) {
    errors.push('Invalid interests.');
  }
});

// POST /api/auth/login
const validateLogin = makeValidator((body, errors) => {
  checkEmail(body, errors);
  if (typeof body.password !== 'string' || body.password.length === 0 || body.password.length > 128) {
    errors.push('Email and password are required.');
  }
});

// POST /api/auth/forgot-password (malformed email -> 400; the controller
// response stays generic for well-formed emails, so no enumeration leak)
const validateForgotPassword = makeValidator((body, errors) => checkEmail(body, errors));

// POST /api/auth/reset-password
const validateResetPassword = makeValidator((body, errors) => {
  checkEmail(body, errors);
  if (!isString(body.resetToken, { min: 1, max: 200 })) {
    errors.push('Reset token is invalid or has expired.');
  }
  if (typeof body.newPassword !== 'string' || body.newPassword.length > 128 || !PASSWORD_RE.test(body.newPassword)) {
    errors.push(PASSWORD_HINT);
  }
});

// POST /api/bookings
const validateBookingCreate = makeValidator((body, errors) => {
  const bookingType = body.bookingType === undefined ? 'experience' : body.bookingType;
  if (!['experience', 'stay'].includes(bookingType)) {
    errors.push('Booking type must be "experience" or "stay".');
    return;
  }
  const eventId = body.eventId || body.event;
  const stayId = body.stayId || body.stay;
  if (bookingType === 'stay') {
    if (typeof stayId !== 'string' || !OBJECT_ID_RE.test(stayId)) {
      errors.push('A valid stay ID is required for stay bookings.');
    }
  } else if (typeof eventId !== 'string' || !OBJECT_ID_RE.test(eventId)) {
    errors.push('A valid experience ID is required.');
  }
  if (body.quantity !== undefined && !isIntInRange(body.quantity, 1, 50)) {
    errors.push('Quantity must be a whole number between 1 and 50.');
  }
  if (body.guests !== undefined) {
    if (!isPlainObject(body.guests)) {
      errors.push('Guests must be an object with adults/children counts.');
    } else {
      if (body.guests.adults !== undefined && !isIntInRange(body.guests.adults, 1, 50)) {
        errors.push('Guests.adults must be a whole number between 1 and 50.');
      }
      if (body.guests.children !== undefined && !isIntInRange(body.guests.children, 0, 50)) {
        errors.push('Guests.children must be a whole number between 0 and 50.');
      }
    }
  }
  if (body.checkInDate !== undefined && body.checkInDate !== null && !isValidDateValue(body.checkInDate)) {
    errors.push('Check-in date is invalid.');
  }
  if (body.checkOutDate !== undefined && body.checkOutDate !== null && !isValidDateValue(body.checkOutDate)) {
    errors.push('Check-out date is invalid.');
  }
  if (
    isValidDateValue(body.checkInDate) &&
    isValidDateValue(body.checkOutDate) &&
    new Date(body.checkOutDate) <= new Date(body.checkInDate)
  ) {
    errors.push('Check-out date must be after check-in date.');
  }
  if (body.stayRoomType !== undefined && !isString(body.stayRoomType, { max: 120 })) {
    errors.push('Invalid room type.');
  }
  if (body.addOns !== undefined) {
    if (!Array.isArray(body.addOns) || body.addOns.length > 10) {
      errors.push('Add-ons must be a list of at most 10 items.');
    } else if (
      body.addOns.some(
        (a) =>
          !isPlainObject(a) ||
          !isString(a.title, { min: 1, max: 120 }) ||
          typeof a.price !== 'number' ||
          !Number.isFinite(a.price) ||
          a.price < 0 ||
          a.price > 10000
      )
    ) {
      errors.push('Each add-on needs a title and a price between 0 and 10000.');
    }
  }
  if (body.customerInfo !== undefined) {
    if (!isPlainObject(body.customerInfo)) {
      errors.push('Customer info must be an object.');
    } else {
      const c = body.customerInfo;
      if (c.fullName !== undefined && !isString(c.fullName, { max: 100 })) errors.push('Invalid customer name.');
      if (c.email !== undefined && c.email !== '' && (!isString(c.email, { max: 254 }) || !EMAIL_RE.test(c.email.trim()))) {
        errors.push('Please enter a valid customer email address.');
      }
      if (c.phone !== undefined && !isString(c.phone, { max: 20 })) errors.push('Invalid customer phone.');
      if (c.specialRequests !== undefined && !isString(c.specialRequests, { max: 500 })) {
        errors.push('Special requests are too long.');
      }
    }
  }
});

// POST /api/payments/create-order
const validateCreateOrder = makeValidator((body, errors) => {
  if (body.bookingId !== undefined && body.bookingId !== null && body.bookingId !== '') {
    if (typeof body.bookingId !== 'string' || !OBJECT_ID_RE.test(body.bookingId)) {
      errors.push('A valid booking ID is required.');
    }
    return;
  }
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    errors.push('Provide either bookingId, or a positive amount (max 1000000) with a purpose.');
  }
  if (!isString(body.purpose, { min: 1, max: 100 })) {
    errors.push('A purpose is required for non-booking payments.');
  }
  if (body.referenceId !== undefined && !isString(String(body.referenceId), { max: 100 })) {
    errors.push('Invalid reference ID.');
  }
});

// POST /api/payments/verify
const validatePaymentVerify = makeValidator((body, errors) => {
  const orderId = body.razorpay_order_id || body.orderId;
  const paymentId = body.razorpay_payment_id || body.razorpayPaymentId;
  const signature = body.razorpay_signature || body.signature;
  if (!isString(orderId, { min: 1, max: 200 })) errors.push('razorpay_order_id is required.');
  if (!isString(paymentId, { min: 1, max: 200 })) errors.push('razorpay_payment_id is required.');
  if (typeof signature !== 'string' || !SIGNATURE_RE.test(signature)) {
    errors.push('razorpay_signature is required and must be a valid signature.');
  }
});

// POST /api/payments/demo-confirm
const validateDemoConfirm = makeValidator((body, errors) => {
  const hasPaymentId = body.paymentId !== undefined && body.paymentId !== null && body.paymentId !== '';
  const hasOrderId = body.orderId !== undefined && body.orderId !== null && body.orderId !== '';
  if (!hasPaymentId && !hasOrderId) errors.push('paymentId or orderId is required.');
  if (hasPaymentId && (typeof body.paymentId !== 'string' || !OBJECT_ID_RE.test(body.paymentId))) {
    errors.push('A valid payment ID is required.');
  }
  if (hasOrderId && !isString(body.orderId, { min: 1, max: 200 })) errors.push('A valid order ID is required.');
});

module.exports = {
  validateSignup,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
  validateBookingCreate,
  validateCreateOrder,
  validatePaymentVerify,
  validateDemoConfirm
};
