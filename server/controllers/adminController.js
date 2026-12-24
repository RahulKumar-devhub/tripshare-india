const User = require('../models/User');
const Booking = require('../models/Booking');
const Trip = require('../models/Trip');
const Event = require('../models/Event');
const Stay = require('../models/Stay');
const BuddyRequest = require('../models/BuddyRequest');
const Destination = require('../models/Destination');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Message = require('../models/Message');
const ContactRequest = require('../models/ContactRequest');
const { releaseSeatsForBooking } = require('./bookingController');
const { escapeRegExp, asSearchTerm } = require('../utils/escapeRegExp');

// Fields that must NEVER leave the server, even for admins.
const SAFE_USER_SELECT = '-password -resetToken -resetTokenExpires';

const pageParams = (req, defaultLimit = 50) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

// Real revenue = verified Razorpay payments only, net of refunds. Demo
// payments and unpaid/pending bookings never count; a fully refunded
// payment contributes 0, a partially refunded one contributes the remainder.
const paidRevenue = async (match = {}) => {
  const [agg] = await Payment.aggregate([
    { $match: { status: { $in: ['paid', 'partially_refunded'] }, demo: { $ne: true }, ...match } },
    {
      $group: {
        _id: null,
        totalPaise: { $sum: { $subtract: ['$amountPaise', { $ifNull: ['$refundedAmountPaise', 0] }] } },
        count: { $sum: 1 }
      }
    }
  ]);
  return { revenuePaise: agg?.totalPaise || 0, revenue: (agg?.totalPaise || 0) / 100, paidCount: agg?.count || 0 };
};

// GET /api/admin/metrics - platform KPIs
const getMetrics = async (req, res) => {
  try {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const [
      totalUsers,
      newUsersWeek,
      totalBookings,
      confirmedBookings,
      totalTrips,
      activeTrips,
      totalExperiences,
      totalStays,
      buddyRequests,
      destinations
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: oneWeekAgo } }),
      Booking.countDocuments(),
      Booking.find({ status: { $ne: 'cancelled' } }),
      Trip.countDocuments(),
      Trip.countDocuments({ status: 'active' }),
      Event.countDocuments(),
      Stay.countDocuments(),
      BuddyRequest.countDocuments(),
      Destination.countDocuments()
    ]);

    // Revenue counts ONLY verified real payments ('paid'), never demo or
    // unpaid bookings.
    const { revenue: totalRevenue, revenuePaise } = await paidRevenue();
    const connectedBuddies = await BuddyRequest.countDocuments({ status: 'accepted' });

    res.json({
      success: true,
      metrics: {
        totalUsers,
        newUsersWeek,
        totalBookings,
        confirmedBookingsCount: confirmedBookings.length,
        totalRevenue,
        totalRevenuePaise: revenuePaise,
        totalTrips,
        activeTrips,
        totalExperiences,
        totalStays,
        buddyRequests,
        connectedBuddies,
        destinations
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch admin metrics.', error: err.message });
  }
};

// GET /api/admin/analytics - chart time-series and distributions
const getAnalytics = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('event', 'title category price city')
      .populate('stay', 'name propertyType city pricePerNight')
      .sort({ createdAt: 1 });

    // Group bookings by month
    const monthlyMap = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Initialize past 6 months
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${months[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
      monthlyMap[key] = { month: key, bookings: 0, revenue: 0 };
    }

    for (const b of bookings) {
      const bDate = new Date(b.createdAt);
      const key = `${months[bDate.getMonth()]} ${bDate.getFullYear().toString().slice(-2)}`;
      if (monthlyMap[key]) {
        monthlyMap[key].bookings += 1;
        // Revenue only from actually-paid bookings (not demo/pending).
        if (['paid', 'completed'].includes(b.paymentStatus)) {
          monthlyMap[key].revenue += b.totalAmount || 0;
        }
      }
    }

    // Category distribution
    const categoryMap = {};
    for (const b of bookings) {
      const cat = b.event?.category || b.stay?.propertyType || 'Experiences';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    }
    const categoryDistribution = Object.entries(categoryMap).map(([name, count]) => ({ name, count }));

    // Popular destinations
    const trips = await Trip.find().select('destination toCity budget');
    const destMap = {};
    for (const t of trips) {
      const dest = t.toCity || t.destination.split(',')[0].trim();
      destMap[dest] = (destMap[dest] || 0) + 1;
    }
    const popularDestinations = Object.entries(destMap)
      .map(([destination, count]) => ({ destination, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    res.json({
      success: true,
      monthlyBookings: Object.values(monthlyMap),
      categoryDistribution,
      popularDestinations
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch admin analytics.', error: err.message });
  }
};

// GET /api/admin/users - list users with search and pagination
const getUsers = async (req, res) => {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const query = {};

    if (asSearchTerm(search)) {
      const regex = new RegExp(escapeRegExp(asSearchTerm(search)), 'i');
      query.$or = [{ fullName: regex }, { email: regex }, { city: regex }];
    }

    if (role && role !== 'all') {
      query.role = role;
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-password -resetToken -resetTokenExpires')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({ success: true, count: users.length, total, page: pageNum, pages: Math.ceil(total / limitNum) || 1, users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch users.', error: err.message });
  }
};

// PATCH /api/admin/users/:id - update user role or verification
const updateUser = async (req, res) => {
  try {
    const { role, verified } = req.body;
    const updateData = {};
    if (role) updateData.role = role;
    if (typeof verified === 'boolean') updateData.verified = verified;

    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true }).select(SAFE_USER_SELECT);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    res.json({ success: true, message: 'User updated successfully.', user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not update user.', error: err.message });
  }
};

// PATCH /api/admin/bookings/:id/status - update booking status
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const existing = await Booking.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Booking not found.' });
    // A cancelled booking's seats were already released; resurrecting it
    // would oversell the event. The user must book again.
    if (existing.status === 'cancelled' && status !== 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'A cancelled booking cannot be reactivated (its seats were released). Ask the user to book again.'
      });
    }

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      {
        status,
        ...(status === 'cancelled'
          ? {
              cancelledAt: new Date(),
              cancellationReason: 'admin_cancelled',
              // Real paid bookings need an actual Razorpay refund via
              // POST /api/admin/payments/:id/refund; flag, don't fake it.
              ...(['paid', 'completed'].includes(existing.paymentStatus)
                ? { refundPending: true }
                : {}),
              ...(existing.paymentStatus === 'demo' ? { paymentStatus: 'refunded' } : {})
            }
          : {})
      },
      { new: true }
    )
      .populate('event', 'title price')
      .populate('stay', 'name pricePerNight')
      .populate('user', 'fullName email phone');

    let seatsReleased = false;
    if (status === 'cancelled') {
      seatsReleased = await releaseSeatsForBooking(booking);
    }

    res.json({
      success: true,
      message: `Booking status updated to ${status}.`,
      seatsReleased,
      refundPending: booking.refundPending,
      booking
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not update booking status.', error: err.message });
  }
};

// GET /api/admin/stats - headline counts + paid-only revenue + recent bookings
const getStats = async (req, res) => {
  try {
    const [
      users,
      bookings,
      payments,
      demoPayments,
      trips,
      destinations,
      messages,
      contactRequests,
      revenueInfo,
      recentBookings
    ] = await Promise.all([
      User.countDocuments(),
      Booking.countDocuments(),
      Payment.countDocuments(),
      Payment.countDocuments({ status: 'demo' }),
      Trip.countDocuments(),
      Destination.countDocuments(),
      Message.countDocuments(),
      ContactRequest.countDocuments(),
      paidRevenue(),
      Booking.find()
        .populate('user', 'fullName email')
        .populate('event', 'title')
        .populate('stay', 'name')
        .sort({ createdAt: -1 })
        .limit(10)
    ]);

    res.json({
      success: true,
      stats: {
        users,
        bookings,
        payments,
        demoPayments,
        trips,
        destinations,
        messages,
        contactRequests,
        // Paid-only revenue (demo payments excluded).
        revenue: revenueInfo.revenue,
        revenuePaise: revenueInfo.revenuePaise,
        paidPayments: revenueInfo.paidCount
      },
      recentBookings
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch admin stats.', error: err.message });
  }
};

// GET /api/admin/customers - customer list with bookings count + total spent.
// Never includes password/hash/reset-token fields.
const getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    const { page, limit, skip } = pageParams(req);
    const query = {};
    if (asSearchTerm(search)) {
      const regex = new RegExp(escapeRegExp(asSearchTerm(search)), 'i');
      query.$or = [{ fullName: regex }, { email: regex }, { city: regex }, { phone: regex }];
    }

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      // Explicit allow-list only: password/hash/token fields can never appear.
      .select('fullName email phone city role verified profileImage createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const ids = users.map((u) => u._id);
    const [bookingAgg, spentAgg] = await Promise.all([
      Booking.aggregate([
        { $match: { user: { $in: ids } } },
        { $group: { _id: '$user', bookingsCount: { $sum: 1 } } }
      ]),
      Payment.aggregate([
        { $match: { user: { $in: ids }, status: 'paid' } },
        { $group: { _id: '$user', totalSpentPaise: { $sum: '$amountPaise' } } }
      ])
    ]);
    const bookingsByUser = new Map(bookingAgg.map((a) => [String(a._id), a.bookingsCount]));
    const spentByUser = new Map(spentAgg.map((a) => [String(a._id), a.totalSpentPaise]));

    const customers = users.map((u) => {
      const totalSpentPaise = spentByUser.get(String(u._id)) || 0;
      return {
        _id: u._id,
        id: u._id,
        name: u.fullName,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        city: u.city,
        role: u.role,
        verified: u.verified,
        profileImage: u.profileImage,
        createdAt: u.createdAt,
        bookingsCount: bookingsByUser.get(String(u._id)) || 0,
        totalSpent: totalSpentPaise / 100,
        totalSpentPaise
      };
    });

    res.json({ success: true, count: customers.length, total, page, pages: Math.ceil(total / limit) || 1, customers });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch customers.', error: err.message });
  }
};

// GET /api/admin/customers/:id - full customer detail for the admin panel.
const getCustomerById = async (req, res) => {
  try {
    const customer = await User.findById(req.params.id).select(SAFE_USER_SELECT).lean();
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

    const uid = customer._id;
    const [bookings, payments, tripsCreated, tripsJoined, expenses, messages, contactRequests, buddyRequests, revenueInfo] =
      await Promise.all([
        Booking.find({ user: uid })
          .populate('event', 'title city price')
          .populate('stay', 'name city pricePerNight')
          .sort({ createdAt: -1 })
          .limit(100),
        Payment.find({ user: uid })
          .populate('booking', 'bookingReference totalAmount paymentStatus status')
          .sort({ createdAt: -1 })
          .limit(100),
        Trip.find({ organizer: uid }).sort({ createdAt: -1 }).limit(100),
        Trip.find({ organizer: { $ne: uid }, 'members.user': uid })
          .populate('organizer', 'fullName email')
          .sort({ createdAt: -1 })
          .limit(100),
        Expense.find({ user: uid }).sort({ createdAt: -1 }).limit(100),
        Message.find({ $or: [{ sender: uid }, { recipient: uid }] })
          .populate('sender', 'fullName email')
          .populate('recipient', 'fullName email')
          .sort({ createdAt: -1 })
          .limit(100),
        ContactRequest.find({ $or: [{ fromUser: uid }, { toUser: uid }] })
          .populate('fromUser', 'fullName email')
          .populate('toUser', 'fullName email')
          .sort({ createdAt: -1 })
          .limit(100),
        BuddyRequest.find({ $or: [{ fromUser: uid }, { toUser: uid }] })
          .populate('fromUser', 'fullName email')
          .populate('toUser', 'fullName email')
          .sort({ createdAt: -1 })
          .limit(100),
        paidRevenue({ user: uid })
      ]);

    res.json({
      success: true,
      customer: { ...customer, name: customer.fullName },
      summary: {
        bookingsCount: bookings.length,
        paymentsCount: payments.length,
        totalSpent: revenueInfo.revenue,
        totalSpentPaise: revenueInfo.revenuePaise,
        tripsCreatedCount: tripsCreated.length,
        tripsJoinedCount: tripsJoined.length,
        expensesCount: expenses.length,
        messagesCount: messages.length
      },
      bookings,
      payments,
      tripsCreated,
      tripsJoined,
      expenses,
      messages,
      contactRequests,
      buddyRequests
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch customer detail.', error: err.message });
  }
};

// GET /api/admin/bookings - all bookings with customer name/email.
const getAdminBookings = async (req, res) => {
  try {
    const { page, limit, skip } = pageParams(req);
    const query = {};
    if (req.query.status) query.status = req.query.status;
    if (req.query.paymentStatus) query.paymentStatus = req.query.paymentStatus;

    const total = await Booking.countDocuments(query);
    const bookings = await Booking.find(query)
      .populate('user', 'fullName email phone city')
      .populate('event', 'title city price')
      .populate('stay', 'name city pricePerNight')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({ success: true, count: bookings.length, total, page, pages: Math.ceil(total / limit) || 1, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch bookings.', error: err.message });
  }
};

// GET /api/admin/payments - all payments (real + demo, clearly statused).
const getAdminPayments = async (req, res) => {
  try {
    const { page, limit, skip } = pageParams(req);
    const query = {};
    if (req.query.status) query.status = req.query.status;

    const total = await Payment.countDocuments(query);
    const payments = await Payment.find(query)
      .populate('user', 'fullName email')
      .populate('booking', 'bookingReference totalAmount paymentStatus status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    res.json({
      success: true,
      count: payments.length,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      payments: payments.map((p) => ({ ...p, amount: p.amountPaise / 100 }))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch payments.', error: err.message });
  }
};

// GET /api/admin/trips - all trips with organiser name/email.
const getAdminTrips = async (req, res) => {
  try {
    const { page, limit, skip } = pageParams(req);
    const query = {};
    if (req.query.status) query.status = req.query.status;

    const total = await Trip.countDocuments(query);
    const trips = await Trip.find(query)
      .populate('organizer', 'fullName email')
      .populate('members.user', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({ success: true, count: trips.length, total, page, pages: Math.ceil(total / limit) || 1, trips });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch trips.', error: err.message });
  }
};

// GET /api/admin/messages - all user-to-user messages with sender/recipient.
const getAdminMessages = async (req, res) => {
  try {
    const { page, limit, skip } = pageParams(req);
    const total = await Message.countDocuments();
    const messages = await Message.find()
      .populate('sender', 'fullName email')
      .populate('recipient', 'fullName email')
      .populate('trip', 'title destination')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({ success: true, count: messages.length, total, page, pages: Math.ceil(total / limit) || 1, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch messages.', error: err.message });
  }
};

// GET /api/admin/contact-requests - connect requests between users.
const getAdminContactRequests = async (req, res) => {
  try {
    const { page, limit, skip } = pageParams(req);
    const query = {};
    if (req.query.status) query.status = req.query.status;

    const total = await ContactRequest.countDocuments(query);
    const contactRequests = await ContactRequest.find(query)
      .populate('fromUser', 'fullName email')
      .populate('toUser', 'fullName email')
      .populate('event', 'title city')
      .populate('trip', 'title destination')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      success: true,
      count: contactRequests.length,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      contactRequests
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch contact requests.', error: err.message });
  }
};

module.exports = {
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
};
