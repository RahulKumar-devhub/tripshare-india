const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Stay = require('../models/Stay');
const Notification = require('../models/Notification');

// Pricing rules (server-side, mirrors what the client displays).
// The client-sent totalAmount / priceBreakdown / discount are IGNORED —
// the amount a user pays is always computed here from DB prices.
const TAX_RATE = 0.12; // 12% GST (stays may override via taxPercentage)
const SERVICE_FEE_RATE = 0.05; // 5% platform fee
const WELCOME_DISCOUNT = 400; // fixed server-granted welcome voucher (INR)
const MAX_ADDONS = 10;
const MAX_ADDON_PRICE = 10000; // add-ons have no server catalogue yet, so cap them

// ---------------------------------------------------------------------------
// Seat release + payment-timeout expiry.
//
// Experience bookings reserve Event.availableSeats at creation while payment
// is pending. Those seats MUST come back exactly once if the booking is
// cancelled or payment is not completed within the timeout — otherwise the
// event silently sells out to unpaid bookings. Release is claimed
// atomically via Booking.seatsReleased so cancel + expiry + admin actions
// racing each other can never double-release.
//
// Timeout: BOOKING_PAYMENT_TIMEOUT_MINUTES (default 30). A background sweep
// runs every BOOKING_EXPIRY_SWEEP_MINUTES (default 5, disable with
// BOOKING_EXPIRY_JOB_DISABLED=true); reads (my bookings / detail /
// create-order) also lazily expire stale bookings so correctness does not
// depend on the sweep alone.
// ---------------------------------------------------------------------------

const paymentTimeoutMs = () => {
  const minutes = Number(process.env.BOOKING_PAYMENT_TIMEOUT_MINUTES);
  const valid = Number.isFinite(minutes) && minutes >= 1 && minutes <= 1440;
  return (valid ? minutes : 30) * 60 * 1000;
};

// Pure check (exported for tests): is this an unpaid pending booking whose
// payment window has closed? Demo-confirmed bookings are not expired here —
// only genuinely unpaid ('pending'/'failed') ones.
const isBookingExpired = (booking, now = new Date(), timeoutMs = paymentTimeoutMs()) => {
  if (!booking || booking.status !== 'pending') return false;
  if (!['pending', 'failed'].includes(booking.paymentStatus)) return false;
  const deadline = booking.paymentExpiresAt
    ? new Date(booking.paymentExpiresAt).getTime()
    : new Date(booking.createdAt || booking.bookingDate || 0).getTime() + timeoutMs;
  return Number.isFinite(deadline) && deadline <= now.getTime();
};

// Return reserved seats to the event, exactly once. `deps` is injectable
// for unit tests. Returns true only for the caller that actually released.
const releaseSeatsForBooking = async (booking, deps = {}) => {
  const BookingModel = deps.Booking || Booking;
  const EventModel = deps.Event || Event;
  if (!booking || !booking.event) return false;
  const qty = Math.max(0, Number(booking.quantity) || 0);
  if (!qty) return false;

  // Atomic claim: only one caller flips seatsReleased false/missing -> true.
  const claimed = await BookingModel.findOneAndUpdate(
    { _id: booking._id, seatsReleased: { $ne: true } },
    { $set: { seatsReleased: true } },
    { new: true }
  );
  if (!claimed) return false; // already released by cancel/expiry/admin

  // Cap at totalSeats so a data inconsistency can never inflate inventory.
  // booking.event may be a populated document or a bare ObjectId.
  const eventId = booking.event._id || booking.event;
  await EventModel.findByIdAndUpdate(eventId, [
    {
      $set: {
        availableSeats: {
          $min: ['$totalSeats', { $add: ['$availableSeats', qty] }]
        }
      }
    }
  ]);
  return true;
};

// Expire one booking if stale: atomic pending -> cancelled transition (so a
// payment confirming at the same moment wins/loses cleanly), then release
// seats and notify. Returns { expired, seatsReleased }.
const expireBookingIfStale = async (booking, deps = {}) => {
  const BookingModel = deps.Booking || Booking;
  const now = deps.now || new Date();
  if (!isBookingExpired(booking, now, deps.timeoutMs)) {
    return { expired: false, seatsReleased: false };
  }
  const updated = await BookingModel.findOneAndUpdate(
    {
      _id: booking._id,
      status: 'pending',
      paymentStatus: { $in: ['pending', 'failed'] }
    },
    {
      $set: {
        status: 'cancelled',
        cancelledAt: now,
        cancellationReason: 'payment_timeout'
      }
    },
    { new: true }
  );
  if (!updated) return { expired: false, seatsReleased: false }; // paid/cancelled meanwhile

  const seatsReleased = await releaseSeatsForBooking(updated, deps);
  try {
    const NotificationModel = deps.Notification || Notification;
    await NotificationModel.create({
      user: updated.user,
      type: 'general',
      title: 'Booking Expired — Payment Not Completed',
      message: `Booking #${updated.bookingReference} was cancelled because payment was not completed in time. No payment was taken; please book again if you still want to go.`,
      link: '/bookings'
    });
  } catch (err) {
    console.error('Expiry notification failed:', err.message);
  }
  return { expired: true, seatsReleased, booking: updated };
};

// Sweep stale unpaid bookings (optionally only one user's, for lazy checks).
const expireStaleBookings = async (deps = {}) => {
  const BookingModel = deps.Booking || Booking;
  const now = deps.now || new Date();
  const cutoff = new Date(now.getTime() - (deps.timeoutMs || paymentTimeoutMs()));
  const query = {
    status: 'pending',
    paymentStatus: { $in: ['pending', 'failed'] },
    $or: [
      { paymentExpiresAt: { $lte: now } },
      { paymentExpiresAt: null, createdAt: { $lte: cutoff } }
    ]
  };
  if (deps.userId) query.user = deps.userId;
  const stale = await BookingModel.find(query).limit(deps.limit || 100);
  let expired = 0;
  for (const booking of stale) {
    const result = await expireBookingIfStale(booking, deps);
    if (result.expired) expired += 1;
  }
  return expired;
};

// Background sweep. Started on require (server.js needs no change), unref'd
// so it never keeps the process alive, and a no-op until Mongo is connected.
let expiryTimer = null;
const startBookingExpiryJob = () => {
  if (expiryTimer || process.env.BOOKING_EXPIRY_JOB_DISABLED === 'true') return expiryTimer;
  const minutes = Number(process.env.BOOKING_EXPIRY_SWEEP_MINUTES);
  const intervalMs = (Number.isFinite(minutes) && minutes >= 1 ? minutes : 5) * 60 * 1000;
  expiryTimer = setInterval(async () => {
    try {
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState !== 1) return;
      const expired = await expireStaleBookings();
      if (expired) console.log(`Booking expiry sweep: cancelled ${expired} unpaid booking(s), seats released.`);
    } catch (err) {
      console.error('Booking expiry sweep failed:', err.message);
    }
  }, intervalMs);
  if (expiryTimer.unref) expiryTimer.unref();
  return expiryTimer;
};
startBookingExpiryJob();

// POST /api/bookings - create a booking (experience or stay).
// Creates the booking as paymentStatus 'pending' / status 'pending'.
// It becomes paid+confirmed only via POST /api/payments/verify (real
// Razorpay), or paymentStatus 'demo' via /api/payments/demo-confirm.
const createBooking = async (req, res) => {
  let reservedEvent = null; // { eventId, qty } once seats are held
  let bookingCreated = false;
  try {
    const {
      bookingType = 'experience',
      eventId,
      stayId,
      event,
      stay,
      stayRoomType = '',
      quantity = 1,
      checkInDate,
      checkOutDate,
      guests = { adults: 1, children: 0 },
      addOns = [],
      customerInfo = {}
      // totalAmount, priceBreakdown, paymentMethod from the client are
      // deliberately not read: price and payment state are server-decided.
    } = req.body;

    const resolvedEventId = eventId || event;
    const resolvedStayId = stayId || stay;

    const qty = Math.min(50, Math.max(1, Number(quantity) || (guests.adults || 1)));
    let eventDoc = null;
    let stayDoc = null;
    let basePrice = 0;
    let taxRate = TAX_RATE;

    if (bookingType === 'stay') {
      if (!resolvedStayId) {
        return res.status(400).json({ success: false, message: 'Stay ID is required for stay bookings.' });
      }
      stayDoc = await Stay.findById(resolvedStayId);
      if (!stayDoc) {
        return res.status(404).json({ success: false, message: 'Stay property not found.' });
      }
      // Room-type price from the DB if the chosen room type exists there.
      const room = (stayDoc.roomTypes || []).find(
        (r) => r.title && stayRoomType && r.title.toLowerCase() === String(stayRoomType).toLowerCase()
      );
      const pricePerNight = room ? room.pricePerNight : stayDoc.pricePerNight;
      const nights = checkInDate && checkOutDate
        ? Math.max(1, Math.round((new Date(checkOutDate) - new Date(checkInDate)) / (1000 * 60 * 60 * 24)))
        : 1;
      basePrice = pricePerNight * nights * qty;
      if (typeof stayDoc.taxPercentage === 'number') taxRate = stayDoc.taxPercentage / 100;
    } else {
      // Experience / Event booking
      if (!resolvedEventId) {
        return res.status(400).json({ success: false, message: 'Experience ID is required.' });
      }
      eventDoc = await Event.findById(resolvedEventId);
      if (!eventDoc) {
        return res.status(404).json({ success: false, message: 'Experience not found.' });
      }
      // Reserve seats atomically while payment is pending (no oversell race
      // between the availability check and the decrement). Released on
      // cancel or payment-timeout expiry — see releaseSeatsForBooking.
      const reserved = await Event.findOneAndUpdate(
        { _id: eventDoc._id, availableSeats: { $gte: qty } },
        { $inc: { availableSeats: -qty } },
        { new: true }
      );
      if (!reserved) {
        return res.status(400).json({
          success: false,
          message: `Only ${eventDoc.availableSeats} seat(s) remaining for this experience.`
        });
      }
      reservedEvent = { eventId: eventDoc._id, qty };
      eventDoc = reserved;

      basePrice = eventDoc.price * qty;
    }

    // Sanitised add-ons (no server catalogue yet — titles kept, prices capped).
    const safeAddOns = (Array.isArray(addOns) ? addOns : [])
      .slice(0, MAX_ADDONS)
      .map((a) => ({
        title: String(a?.title || '').slice(0, 120),
        price: Math.min(MAX_ADDON_PRICE, Math.max(0, Number(a?.price) || 0))
      }))
      .filter((a) => a.title);
    const addOnsTotal = safeAddOns.reduce((sum, a) => sum + a.price, 0);

    const taxes = Math.round((basePrice + addOnsTotal) * taxRate);
    const serviceFee = Math.round((basePrice + addOnsTotal) * SERVICE_FEE_RATE);
    const discount = Math.min(WELCOME_DISCOUNT, basePrice + addOnsTotal + taxes + serviceFee);
    const calculatedTotal = Math.max(0, basePrice + addOnsTotal + taxes + serviceFee - discount);

    const bookingRef = 'TSI-' + Math.floor(100000 + Math.random() * 900000);

    const booking = await Booking.create({
      bookingReference: bookingRef,
      user: req.user._id,
      bookingType,
      event: eventDoc ? eventDoc._id : null,
      stay: stayDoc ? stayDoc._id : null,
      stayRoomType,
      quantity: qty,
      checkInDate: checkInDate ? new Date(checkInDate) : new Date(),
      checkOutDate: checkOutDate ? new Date(checkOutDate) : null,
      guests,
      addOns: safeAddOns,
      customerInfo: {
        fullName: customerInfo.fullName || req.user.fullName,
        email: customerInfo.email || req.user.email,
        phone: customerInfo.phone || req.user.phone,
        specialRequests: customerInfo.specialRequests || ''
      },
      priceBreakdown: {
        basePrice,
        taxes,
        serviceFee,
        discount,
        addOnsTotal,
        totalAmount: calculatedTotal
      },
      totalAmount: calculatedTotal,
      paymentMethod: 'pending',
      paymentStatus: 'pending',
      status: 'pending',
      seatsReleased: false,
      paymentExpiresAt: new Date(Date.now() + paymentTimeoutMs())
    });
    bookingCreated = true;

    // In-app notification: booking created, payment still pending.
    await Notification.create({
      user: req.user._id,
      type: 'general',
      title: 'Booking Created — Payment Pending',
      message: `Your booking #${bookingRef} for ${eventDoc?.title || stayDoc?.name} is created. Complete payment to confirm it.`,
      link: '/bookings'
    });

    const populated = await Booking.findById(booking._id)
      .populate('event')
      .populate('stay');

    res.status(201).json({
      success: true,
      message: 'Booking created. Payment pending — pay via /api/payments/create-order to confirm.',
      booking: populated
    });
  } catch (err) {
    // Roll back the seat reservation if the booking never got created.
    if (reservedEvent && !bookingCreated) {
      try {
        await Event.findByIdAndUpdate(reservedEvent.eventId, [
          {
            $set: {
              availableSeats: {
                $min: ['$totalSeats', { $add: ['$availableSeats', reservedEvent.qty] }]
              }
            }
          }
        ]);
      } catch (rollbackErr) {
        console.error('Seat rollback after failed booking failed:', rollbackErr.message);
      }
    }
    res.status(500).json({ success: false, message: 'Booking failed.', error: err.message });
  }
};

// GET /api/bookings/my - current user's bookings
const getMyBookings = async (req, res) => {
  try {
    // Lazy expiry: release seats of this user's stale unpaid bookings even
    // if the background sweep has not run yet.
    await expireStaleBookings({ userId: req.user._id });
    const bookings = await Booking.find({ user: req.user._id })
      .populate('event')
      .populate('stay')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch bookings.', error: err.message });
  }
};

// GET /api/bookings/:id - fetch single booking detail
const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    let booking = null;

    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      booking = await Booking.findById(id).populate('event').populate('stay').populate('user', 'fullName email phone');
    }
    if (!booking) {
      booking = await Booking.findOne({ bookingReference: id })
        .populate('event')
        .populate('stay')
        .populate('user', 'fullName email phone');
    }

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (String(booking.user._id) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized access to booking.' });
    }

    // Lazy expiry for this booking, then re-read if it changed.
    const { expired } = await expireBookingIfStale(booking);
    if (expired) {
      booking = await Booking.findById(booking._id)
        .populate('event')
        .populate('stay')
        .populate('user', 'fullName email phone');
    }

    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch booking.', error: err.message });
  }
};

// PUT|POST /api/bookings/:id/cancel - cancel booking, release seats.
// A real paid booking is NOT marked 'refunded' here: money only goes back
// when an admin issues the Razorpay refund (POST /api/admin/payments/:id/
// refund), so it is flagged refundPending instead. Demo bookings (no real
// money) are marked refunded directly, clearly demo in the message.
const cancelBooking = async (req, res) => {
  try {
    const existing = await Booking.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }
    if (String(existing.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You can only cancel your own bookings.' });
    }
    if (existing.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Booking is already cancelled.' });
    }
    if (existing.status === 'completed') {
      return res.status(400).json({ success: false, message: 'A completed booking cannot be cancelled.' });
    }

    const wasRealPaid = ['paid', 'completed'].includes(existing.paymentStatus);
    const wasDemo = existing.paymentStatus === 'demo';

    // Atomic transition so concurrent cancels cannot double-release seats.
    const booking = await Booking.findOneAndUpdate(
      { _id: existing._id, status: { $nin: ['cancelled', 'completed'] } },
      {
        $set: {
          status: 'cancelled',
          cancelledAt: new Date(),
          cancellationReason: req.user.role === 'admin' && String(existing.user) !== String(req.user._id)
            ? 'admin_cancelled'
            : 'user_cancelled',
          ...(wasDemo ? { paymentStatus: 'refunded' } : {}),
          ...(wasRealPaid ? { refundPending: true } : {})
        }
      },
      { new: true }
    );
    if (!booking) {
      return res.status(400).json({ success: false, message: 'Booking is already cancelled.' });
    }

    const seatsReleased = await releaseSeatsForBooking(booking);

    const message = wasRealPaid
      ? 'Booking cancelled. Your refund is pending processing by our team to the original payment method.'
      : wasDemo
        ? 'Booking cancelled. This was a demo payment, so no real money was charged or refunded.'
        : 'Booking cancelled. No payment had been taken.';

    await Notification.create({
      user: booking.user,
      type: 'general',
      title: 'Booking Cancelled',
      message: `Booking #${booking.bookingReference} has been cancelled. ${message}`,
      link: '/bookings'
    });

    res.json({ success: true, message, seatsReleased, refundPending: booking.refundPending, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not cancel booking.', error: err.message });
  }
};

// GET /api/bookings - admin only: view all bookings
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('event')
      .populate('stay')
      .populate('user', 'fullName email phone city')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch bookings.', error: err.message });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getAllBookings,
  // Exported for paymentController reuse + unit tests.
  paymentTimeoutMs,
  isBookingExpired,
  releaseSeatsForBooking,
  expireBookingIfStale,
  expireStaleBookings,
  startBookingExpiryJob
};
