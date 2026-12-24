const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startDb, stopDb, signupUser, userPayload, request } = require('./helpers');
const User = require('../models/User');
const Event = require('../models/Event');

let app;
before(async () => {
  app = await startDb();
});
after(stopDb);

describe('auth', () => {
  test('register creates account and returns token without password', async () => {
    const { res, token, user } = await signupUser(app);
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(token);
    assert.equal(user.password, undefined);
  });

  test('login with correct password works, wrong password is 401', async () => {
    const { payload } = await signupUser(app);
    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);

    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: 'Wrong@1234' });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.body.success, false);
  });

  test('validation rejects injection-shaped and malformed payloads with 400', async () => {
    const injection = await request(app)
      .post('/api/auth/login')
      .send({ email: { $gt: '' }, password: { $gt: '' } });
    assert.equal(injection.status, 400);

    const badSignup = await request(app)
      .post('/api/auth/signup')
      .send(userPayload({ email: 'not-an-email', phone: '123' }));
    assert.equal(badSignup.status, 400);
    assert.ok(Array.isArray(badSignup.body.errors));
  });

  test('duplicate email registration is 409', async () => {
    const { payload } = await signupUser(app);
    const dup = await request(app).post('/api/auth/signup').send(payload);
    assert.equal(dup.status, 409);
  });
});

describe('buddy request flow', () => {
  test('send -> pending list -> accept -> connected', async () => {
    const alice = await signupUser(app, { fullName: 'Alice Traveller' });
    const bob = await signupUser(app, { fullName: 'Bob Traveller' });

    const sent = await request(app)
      .post('/api/buddies/connect')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ toUserId: bob.user._id, destination: 'Goa', message: 'Hi Bob!' });
    assert.equal(sent.status, 201);
    assert.equal(sent.body.request.status, 'pending');
    const requestId = sent.body.request._id;

    // Duplicate pending request is refused.
    const dup = await request(app)
      .post('/api/buddies/connect')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ toUserId: bob.user._id });
    assert.equal(dup.status, 400);

    const bobInbox = await request(app)
      .get('/api/buddies/requests')
      .set('Authorization', `Bearer ${bob.token}`);
    assert.equal(bobInbox.status, 200);
    assert.equal(bobInbox.body.pendingCount, 1);

    // Sender cannot accept their own request.
    const selfAccept = await request(app)
      .put(`/api/buddies/requests/${requestId}`)
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ status: 'accepted' });
    assert.equal(selfAccept.status, 403);

    const accepted = await request(app)
      .put(`/api/buddies/requests/${requestId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ status: 'accepted' });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.request.status, 'accepted');

    const connected = await request(app)
      .get('/api/buddies/connected')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(connected.status, 200);
    assert.equal(connected.body.count, 1);
    assert.equal(String(connected.body.buddies[0]._id), String(bob.user._id));
  });

  test('buddy connect requires auth', async () => {
    const res = await request(app).post('/api/buddies/connect').send({ toUserId: 'a'.repeat(24) });
    assert.equal(res.status, 401);
  });
});

describe('booking create (server-side amount)', () => {
  test('total is computed from DB price, client-sent total ignored', async () => {
    const { token } = await signupUser(app);
    const event = await Event.create({
      title: 'Test Trek',
      description: 'A test experience',
      city: 'Manali',
      venue: 'Trailhead',
      date: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      time: '06:00',
      category: 'Trekking',
      price: 1000,
      totalSeats: 10,
      availableSeats: 10,
      image: 'https://example.com/trek.jpg',
      organiser: 'TripShare'
    });

    const res = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bookingType: 'experience',
        eventId: String(event._id),
        quantity: 2,
        totalAmount: 1, // must be ignored
        priceBreakdown: { totalAmount: 1 }
      });
    assert.equal(res.status, 201);
    // base 2000 + 12% GST 240 + 5% fee 100 - welcome discount 400 = 1940
    assert.equal(res.body.booking.totalAmount, 1940);
    assert.equal(res.body.booking.priceBreakdown.basePrice, 2000);
    assert.equal(res.body.booking.paymentStatus, 'pending');
    assert.equal(res.body.booking.status, 'pending');

    const afterEvent = await Event.findById(event._id);
    assert.equal(afterEvent.availableSeats, 8);
  });

  test('booking validation rejects bad ids and fractional quantity', async () => {
    const { token } = await signupUser(app);
    const badId = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingType: 'experience', eventId: 'not-an-id', quantity: 1 });
    assert.equal(badId.status, 400);

    const badQty = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingType: 'experience', eventId: 'a'.repeat(24), quantity: 1.5 });
    assert.equal(badQty.status, 400);
  });
});

describe('demo payment flow (no Razorpay keys)', () => {
  test('config is demo, order + demo-confirm never mark paid', async () => {
    const config = await request(app).get('/api/payments/config');
    assert.equal(config.status, 200);
    assert.equal(config.body.demo, true);
    assert.equal(config.body.enabled, false);
    assert.match(config.body.message, /DEMO MODE/);

    const { token } = await signupUser(app);
    const event = await Event.create({
      title: 'Demo Payment Trek',
      description: 'Demo',
      city: 'Goa',
      venue: 'Beach',
      date: new Date(Date.now() + 86400000),
      time: '07:00',
      category: 'Adventure',
      price: 500,
      totalSeats: 5,
      availableSeats: 5,
      image: 'https://example.com/x.jpg',
      organiser: 'TripShare'
    });
    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingType: 'experience', eventId: String(event._id), quantity: 1 });
    const bookingId = bookingRes.body.booking._id;

    const order = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingId });
    assert.equal(order.status, 201);
    assert.equal(order.body.demo, true);
    assert.match(order.body.orderId, /^demo_/);
    assert.equal(order.body.amountPaise, bookingRes.body.booking.totalAmount * 100);

    const confirmed = await request(app)
      .post('/api/payments/demo-confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentId: order.body.paymentId });
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.body.payment.status, 'demo');
    assert.equal(confirmed.body.booking.paymentStatus, 'demo');
    assert.notEqual(confirmed.body.booking.status, 'confirmed');
  });
});

describe('admin authorization', () => {
  test('no token -> 401, non-admin -> 403, admin -> 200', async () => {
    const anon = await request(app).get('/api/admin/stats');
    assert.equal(anon.status, 401);

    const { token } = await signupUser(app);
    const nonAdmin = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(nonAdmin.status, 403);

    await User.create({
      fullName: 'Admin User',
      email: 'admin-test@example.com',
      phone: '9999999999',
      city: 'Delhi',
      password: await bcrypt.hash('Admin@123456', 10),
      role: 'admin'
    });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin-test@example.com', password: 'Admin@123456' });
    assert.equal(login.status, 200);
    const adminRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${login.body.token}`);
    assert.equal(adminRes.status, 200);
  });
});
