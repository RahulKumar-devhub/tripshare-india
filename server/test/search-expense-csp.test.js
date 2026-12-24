/**
 * Regression tests for the 2026-12-24 night re-test bugs:
 * 1. Search regex injection — ?search=[ returned 500 on
 *    destinations/trips/events/stays (and stories/admin). Search text
 *    must be matched literally, never compiled as a regex.
 * 2. Stays ignored search= (only destination= worked).
 * 3. Expense negative amount returned 500 and zero was accepted;
 *    amount must be > 0 with a clean 400.
 * 4. No Content-Security-Policy header.
 */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startDb, stopDb, signupUser, request } = require('./helpers');
const { escapeRegExp } = require('../utils/escapeRegExp');
const Destination = require('../models/Destination');
const Trip = require('../models/Trip');
const Event = require('../models/Event');
const Stay = require('../models/Stay');
const TravelStory = require('../models/TravelStory');
const User = require('../models/User');

let app;
let userToken;
let adminToken;

before(async () => {
  app = await startDb();

  const user = await signupUser(app, { fullName: 'Search Tester' });
  userToken = user.token;

  await Destination.create({
    name: 'Goa',
    slug: 'goa',
    state: 'Goa',
    tagLine: 'Beaches and susegad',
    description: 'Coastal state',
    heroImage: 'https://example.com/goa.jpg',
    category: 'Beaches'
  });
  await Trip.create({
    title: 'Goa Beach Trip',
    destination: 'Goa',
    fromCity: 'Pune',
    toCity: 'Goa',
    startDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    endDate: new Date(Date.now() + 10 * 24 * 3600 * 1000),
    budget: 15000,
    travelStyle: 'Backpacker',
    groupSize: 6,
    organizer: user.user._id,
    description: 'Beach hopping in Goa'
  });
  await Event.create({
    title: 'Goa Sunset Cruise',
    description: 'Cruise at sunset',
    city: 'Goa',
    venue: 'Mandovi River',
    date: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    time: '17:00',
    category: 'Adventure',
    price: 999,
    totalSeats: 20,
    availableSeats: 20,
    image: 'https://example.com/cruise.jpg',
    organiser: 'TripShare'
  });
  await Stay.create({
    name: 'Goa Beach Hostel',
    slug: 'goa-beach-hostel',
    destination: 'Goa',
    state: 'Goa',
    city: 'Baga',
    propertyType: 'Hostel',
    pricePerNight: 799,
    heroImage: 'https://example.com/hostel.jpg',
    description: 'Hostel near Baga beach',
    address: 'Baga Beach Road, Goa'
  });
  await TravelStory.create({
    author: user.user._id,
    title: 'My Goa Story',
    destination: 'Goa',
    coverImage: 'https://example.com/story.jpg',
    excerpt: 'A week in Goa',
    content: 'We travelled around Goa.'
  });

  await User.create({
    fullName: 'Admin Tester',
    email: 'admin-search@example.com',
    phone: '9876543210',
    city: 'Chandigarh',
    password: await bcrypt.hash('Admin@123456', 10),
    role: 'admin'
  });
  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin-search@example.com', password: 'Admin@123456' });
  adminToken = adminLogin.body.token;
  assert.ok(adminToken, 'admin login should return a token');
});
after(stopDb);

describe('escapeRegExp helper', () => {
  test('escapes every regex metacharacter', () => {
    assert.equal(escapeRegExp('['), '\\[');
    assert.equal(escapeRegExp('.*'), '\\.\\*');
    assert.equal(escapeRegExp('(a+)+$'), '\\(a\\+\\)\\+\\$');
    assert.equal(escapeRegExp('Goa'), 'Goa');
    assert.equal(escapeRegExp(null), '');
  });
});

describe('search regex injection (literal matching, never 500)', () => {
  const endpoints = [
    '/api/destinations',
    '/api/trips',
    '/api/events',
    '/api/stays',
    '/api/stories'
  ];

  for (const path of endpoints) {
    test(`GET ${path}?search=[ is 200 with no matches`, async () => {
      const res = await request(app).get(path).query({ search: '[' });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.count, 0);
    });

    test(`GET ${path}?search=.* does not match everything`, async () => {
      const res = await request(app).get(path).query({ search: '.*' });
      assert.equal(res.status, 200);
      assert.equal(res.body.count, 0);
    });

    test(`GET ${path}?search=(a+)+$ (ReDoS shape) is 200`, async () => {
      const res = await request(app).get(path).query({ search: '(a+)+$' });
      assert.equal(res.status, 200);
      assert.equal(res.body.count, 0);
    });

    test(`GET ${path}?search=Goa still finds the Goa record`, async () => {
      const res = await request(app).get(path).query({ search: 'Goa' });
      assert.equal(res.status, 200);
      assert.ok(res.body.count >= 1, `expected a Goa match on ${path}`);
    });
  }

  test('events city/difficulty filters are literal too', async () => {
    const byCity = await request(app).get('/api/events').query({ city: '[' });
    assert.equal(byCity.status, 200);
    assert.equal(byCity.body.count, 0);

    const byDifficulty = await request(app).get('/api/events').query({ difficulty: '[' });
    assert.equal(byDifficulty.status, 200);
    assert.equal(byDifficulty.body.count, 0);

    const exactCity = await request(app).get('/api/events').query({ city: 'goa' });
    assert.equal(exactCity.status, 200);
    assert.equal(exactCity.body.count, 1);
  });

  test('trips/stories destination= is literal', async () => {
    for (const path of ['/api/trips', '/api/stories']) {
      const res = await request(app).get(path).query({ destination: '[' });
      assert.equal(res.status, 200);
      assert.equal(res.body.count, 0);
    }
  });

  test('stays accepts search= as well as destination=', async () => {
    const viaSearch = await request(app).get('/api/stays').query({ search: 'Goa' });
    assert.equal(viaSearch.status, 200);
    assert.equal(viaSearch.body.count, 1);

    const viaDestination = await request(app).get('/api/stays').query({ destination: 'Goa' });
    assert.equal(viaDestination.status, 200);
    assert.equal(viaDestination.body.count, 1);

    const bracket = await request(app).get('/api/stays').query({ destination: '[' });
    assert.equal(bracket.status, 200);
    assert.equal(bracket.body.count, 0);
  });

  test('admin user/customer search is literal', async () => {
    for (const path of ['/api/admin/users', '/api/admin/customers']) {
      const res = await request(app)
        .get(path)
        .query({ search: '[' })
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.count, 0);
    }
  });

  test('object-shaped search param does not crash', async () => {
    const res = await request(app).get('/api/destinations?search%5B%24gt%5D=');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });
});

describe('expense amount validation', () => {
  const postExpense = (body) =>
    request(app).post('/api/expenses').set('Authorization', `Bearer ${userToken}`).send(body);

  test('negative amount is 400, not 500', async () => {
    const res = await postExpense({ amount: -100, category: 'Food' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /greater than 0/);
  });

  test('zero amount is 400', async () => {
    const res = await postExpense({ amount: 0, category: 'Food' });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /greater than 0/);
  });

  test('missing amount with no legacy parts is 400', async () => {
    const res = await postExpense({ category: 'Food' });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /greater than 0/);
  });

  test('non-numeric amount is 400', async () => {
    const res = await postExpense({ amount: 'lots', category: 'Food' });
    assert.equal(res.status, 400);
  });

  test('negative legacy component is 400', async () => {
    const res = await postExpense({ hotel: 1000, food: -50 });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /cannot be negative/);
  });

  test('negative participant share is 400', async () => {
    const res = await postExpense({
      amount: 1000,
      participants: [{ name: 'Aman', share: -10 }]
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /share cannot be negative/);
  });

  test('valid amount still creates the expense', async () => {
    const res = await postExpense({ amount: 500, category: 'Food', description: 'Lunch' });
    assert.equal(res.status, 201);
    assert.equal(res.body.expense.amount, 500);
  });

  test('valid legacy hotel+food total still creates the expense', async () => {
    const res = await postExpense({ hotel: 2000, food: 500 });
    assert.equal(res.status, 201);
    assert.equal(res.body.expense.amount, 2500);
  });
});

describe('similar amount validation nearby', () => {
  test('trip with negative budget is 400, not 500', async () => {
    const res = await request(app)
      .post('/api/trips')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Budget Test Trip',
        destination: 'Goa',
        fromCity: 'Pune',
        startDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
        endDate: new Date(Date.now() + 9 * 24 * 3600 * 1000).toISOString(),
        budget: -5000,
        travelStyle: 'Backpacker',
        description: 'Negative budget must be rejected'
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Budget must be greater than 0/);
  });

  test('story with negative budgetSpent is 400', async () => {
    const res = await request(app)
      .post('/api/stories')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Negative Budget Story',
        destination: 'Goa',
        content: 'Story content',
        budgetSpent: -100
      });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /cannot be negative/);
  });
});

describe('Content-Security-Policy header', () => {
  test('API JSON responses get a locked-down CSP', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    const csp = res.headers['content-security-policy'];
    assert.ok(csp, 'expected a Content-Security-Policy header on /api/health');
    assert.match(csp, /default-src 'none'/);
    assert.match(csp, /frame-ancestors 'none'/);
  });

  test('served client HTML gets a client-compatible CSP', async () => {
    const res = await request(app).get('/');
    assert.equal(res.status, 200);
    const csp = res.headers['content-security-policy'];
    assert.ok(csp, 'expected a Content-Security-Policy header on /');
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /script-src[^;]*https:\/\/checkout\.razorpay\.com/);
    assert.match(csp, /style-src[^;]*https:\/\/fonts\.googleapis\.com/);
    assert.match(csp, /img-src[^;]*https:/);
    assert.match(csp, /object-src 'none'/);
    assert.doesNotMatch(csp, /default-src 'none'/);
  });
});
