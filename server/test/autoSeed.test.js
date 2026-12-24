/**
 * Auto-seed on startup + GET /api index.
 * Uses the shared in-memory MongoDB; ADMIN_* are test-only values.
 */
process.env.ADMIN_EMAIL = 'admin-autoseed@example.com';
process.env.ADMIN_PASSWORD = 'AutoSeedAdmin@12345';
delete process.env.AUTO_SEED;

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startDb, stopDb, clearDb, request, mongoose } = require('./helpers');
const { autoSeedIfEmpty } = require('../seed/autoSeed');
const Destination = require('../models/Destination');
const Stay = require('../models/Stay');
const Trip = require('../models/Trip');
const Event = require('../models/Event');
const User = require('../models/User');
const Message = require('../models/Message');

let app;
before(async () => {
  app = await startDb();
});
after(stopDb);

async function collectionCounts() {
  const counts = {};
  for (const [name, collection] of Object.entries(mongoose.connection.collections)) {
    counts[name] = await collection.countDocuments();
  }
  return counts;
}

describe('GET /api index', () => {
  test('lists main routes and realtime events', async () => {
    const res = await request(app).get('/api');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    const paths = res.body.routes.map((r) => r.path);
    for (const expected of ['/api/auth', '/api/destinations', '/api/trips', '/api/messages', '/api/admin']) {
      assert.ok(paths.includes(expected), `missing ${expected}`);
    }
    assert.ok(res.body.realtime.events['message:new']);
  });

  test('health still works and unknown api route is 404', async () => {
    assert.equal((await request(app).get('/api/health')).status, 200);
    assert.equal((await request(app).get('/api/does-not-exist')).status, 404);
  });
});

describe('autoSeedIfEmpty', () => {
  test('empty DB: seeds catalogue + admin from ADMIN_* env', async () => {
    await clearDb();
    const result = await autoSeedIfEmpty();
    assert.equal(result.seeded, true);
    assert.equal(result.adminEnsured, true);
    assert.equal(result.error, null);

    assert.ok((await Destination.countDocuments()) >= 100);
    assert.ok((await Stay.countDocuments()) > 0);
    assert.ok((await Trip.countDocuments()) > 0);
    assert.ok((await Event.countDocuments()) > 0);
    assert.ok((await User.countDocuments()) >= 8);

    const admin = await User.findOne({ email: process.env.ADMIN_EMAIL });
    assert.ok(admin);
    assert.equal(admin.role, 'admin');
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
    assert.equal(login.status, 200);
    assert.ok(login.body.token);
  });

  test('second run is a no-op (idempotent, admin password untouched)', async () => {
    const beforeCounts = await collectionCounts();
    const adminBefore = await User.findOne({ email: process.env.ADMIN_EMAIL });
    const result = await autoSeedIfEmpty();
    assert.equal(result.seeded, false);
    assert.equal(result.adminEnsured, true);
    assert.deepEqual(await collectionCounts(), beforeCounts);
    const adminAfter = await User.findOne({ email: process.env.ADMIN_EMAIL });
    assert.equal(adminAfter.password, adminBefore.password);
  });

  test('never wipes existing data; reuses existing seed-email users', async () => {
    await clearDb();
    const knownHash = await bcrypt.hash('ExistingUser@12345', 10);
    await User.create({
      fullName: 'Real Existing User',
      email: 'real-user@example.com',
      phone: '9876543210',
      city: 'Kolkata',
      password: knownHash
    });
    // A pre-existing account that collides with a demo seed email.
    await User.create({
      fullName: 'Not The Demo Arjun',
      email: 'arjun@tripshare.in',
      phone: '9876543210',
      city: 'Delhi',
      password: knownHash
    });
    await Stay.create({
      name: 'Custom Stay',
      slug: 'custom-stay-keep-me',
      destination: 'Goa',
      state: 'Goa',
      city: 'Goa',
      propertyType: 'Hotel',
      pricePerNight: 1000,
      heroImage: 'https://example.com/stay.jpg',
      description: 'Pre-existing stay that must survive auto-seed.',
      address: 'Baga, Goa'
    });
    const realUser = await User.findOne({ email: 'real-user@example.com' });
    await Message.create({ sender: realUser._id, recipient: realUser._id, text: 'keep me' });

    const result = await autoSeedIfEmpty();
    assert.equal(result.seeded, true);

    assert.ok(await User.findOne({ email: 'real-user@example.com' }));
    const arjun = await User.findOne({ email: 'arjun@tripshare.in' });
    assert.equal(arjun.fullName, 'Not The Demo Arjun');
    assert.equal(arjun.password, knownHash);
    assert.equal(await User.countDocuments({ email: 'arjun@tripshare.in' }), 1);
    assert.ok(await Stay.findOne({ slug: 'custom-stay-keep-me' }));
    // Sample messages are only seeded into an empty collection.
    assert.equal(await Message.countDocuments(), 1);
    assert.ok((await Destination.countDocuments()) >= 100);
  });

  test('AUTO_SEED=false skips everything', async () => {
    await clearDb();
    process.env.AUTO_SEED = 'false';
    try {
      const result = await autoSeedIfEmpty();
      assert.equal(result.seeded, false);
      assert.equal(result.skipped, 'disabled');
      assert.equal(await Destination.countDocuments(), 0);
    } finally {
      delete process.env.AUTO_SEED;
    }
  });

  test('seed failure is swallowed, not thrown (server still starts)', async () => {
    await clearDb();
    const original = Destination.countDocuments;
    Destination.countDocuments = async () => {
      throw new Error('simulated DB failure');
    };
    try {
      const result = await autoSeedIfEmpty();
      assert.equal(result.seeded, false);
      assert.ok(result.error);
      // Admin ensure still ran despite the seed failure.
      assert.equal(result.adminEnsured, true);
      assert.ok(await User.findOne({ email: process.env.ADMIN_EMAIL }));
    } finally {
      Destination.countDocuments = original;
    }
  });
});
