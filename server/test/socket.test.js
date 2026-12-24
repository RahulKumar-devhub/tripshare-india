/**
 * Real-time chat (Socket.io): JWT auth, message:new push on REST send,
 * typing relay between accepted buddies, messages:read receipt.
 * REST remains the send path; sockets only push.
 */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { io: ioClient } = require('socket.io-client');
const { startDb, stopDb, signupUser, request } = require('./helpers');
const { initSocket, closeSocket } = require('../realtime/socket');

let app;
let server;
let baseUrl;
let alice;
let bob;
const clients = [];

function connect(token) {
  const socket = ioClient(baseUrl, {
    auth: token ? { token } : {},
    transports: ['websocket'],
    reconnection: false
  });
  clients.push(socket);
  return socket;
}

function waitFor(socket, event, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for ${event}`)), timeoutMs);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

before(async () => {
  app = await startDb();
  server = http.createServer(app);
  initSocket(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  alice = await signupUser(app, { fullName: 'Socket Alice' });
  bob = await signupUser(app, { fullName: 'Socket Bob' });
  const sent = await request(app)
    .post('/api/buddies/connect')
    .set('Authorization', `Bearer ${alice.token}`)
    .send({ toUserId: bob.user._id, destination: 'Goa', message: 'Hi Bob!' });
  await request(app)
    .put(`/api/buddies/requests/${sent.body.request._id}`)
    .set('Authorization', `Bearer ${bob.token}`)
    .send({ status: 'accepted' });
});

after(async () => {
  for (const client of clients) client.disconnect();
  await closeSocket();
  await new Promise((resolve) => server.close(resolve));
  await stopDb();
});

describe('socket.io chat', () => {
  test('unauthenticated socket is rejected', async () => {
    const anon = connect(null);
    const err = await waitFor(anon, 'connect_error');
    assert.match(err.message, /authorised|log in/i);
  });

  test('REST send pushes message:new to recipient and sender; typing + read receipt flow', async () => {
    const aliceSocket = connect(alice.token);
    const bobSocket = connect(bob.token);
    await Promise.all([waitFor(aliceSocket, 'connect'), waitFor(bobSocket, 'connect')]);

    const bobReceives = waitFor(bobSocket, 'message:new');
    const aliceReceives = waitFor(aliceSocket, 'message:new');
    const res = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ recipientId: bob.user._id, text: 'Hello over socket!' });
    assert.equal(res.status, 201);

    const [bobPayload, alicePayload] = await Promise.all([bobReceives, aliceReceives]);
    assert.equal(bobPayload.message.text, 'Hello over socket!');
    assert.equal(String(bobPayload.message.sender._id), String(alice.user._id));
    assert.equal(alicePayload.message._id, bobPayload.message._id);

    // Typing relay (accepted buddies only).
    const bobTyping = waitFor(bobSocket, 'typing');
    aliceSocket.emit('typing', { recipientId: bob.user._id, isTyping: true });
    const typing = await bobTyping;
    assert.equal(typing.fromUserId, String(alice.user._id));
    assert.equal(typing.isTyping, true);

    // Read receipt: Bob marks thread read, Alice is notified live.
    const aliceRead = waitFor(aliceSocket, 'messages:read');
    const readRes = await request(app)
      .put(`/api/messages/read/${alice.user._id}`)
      .set('Authorization', `Bearer ${bob.token}`);
    assert.equal(readRes.status, 200);
    const receipt = await aliceRead;
    assert.equal(receipt.readerId, String(bob.user._id));
    assert.equal(receipt.senderId, String(alice.user._id));
  });
});
