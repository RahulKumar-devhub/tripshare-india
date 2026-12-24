/**
 * Real-time chat over Socket.io (server side).
 *
 * REST stays the source of truth: clients still send/read messages via
 * /api/messages (same auth + accepted-buddy rules). Socket.io only pushes
 * live events so an open chat updates instantly instead of polling.
 *
 * Client usage (socket.io-client):
 *   const socket = io(API_ORIGIN, { auth: { token: <JWT from login> } });
 *   socket.on('message:new', ({ message }) => { ... });
 *   socket.on('messages:read', ({ readerId, senderId, readAt }) => { ... });
 *   socket.on('typing', ({ fromUserId, isTyping }) => { ... });
 *   socket.emit('typing', { recipientId, isTyping: true });
 *
 * Auth: the same JWT as REST (handshake `auth.token`, or an
 * `Authorization: Bearer <token>` header). Unauthenticated sockets are
 * rejected. Each user joins room `user:<id>`; events are emitted to the
 * recipient's room (and the sender's, for multi-device sync).
 * CORS uses the same origin allowlist as the REST API.
 */
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const BuddyRequest = require('../models/BuddyRequest');
const { isOriginAllowed, parseAllowedOrigins } = require('../middleware/security');

let io = null;

const userRoom = (userId) => `user:${String(userId)}`;

/** Emit to all of a user's connected sockets. No-op if socket.io is not
 *  initialised (e.g. unit tests importing the Express app alone). */
function emitToUser(userId, event, payload) {
  if (!io || !userId) return false;
  io.to(userRoom(userId)).emit(event, payload);
  return true;
}

function getIO() {
  return io;
}

function initSocket(httpServer) {
  if (io) return io;
  const corsConfig = parseAllowedOrigins();
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => callback(null, isOriginAllowed(origin, corsConfig)),
      methods: ['GET', 'POST']
    }
  });

  io.use(async (socket, next) => {
    try {
      const header = socket.handshake.headers.authorization || '';
      const token =
        (socket.handshake.auth && socket.handshake.auth.token) ||
        (header.startsWith('Bearer ') ? header.slice('Bearer '.length) : null);
      if (!token) return next(new Error('Not authorised. Please log in.'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id fullName');
      if (!user) return next(new Error('User no longer exists.'));
      socket.data.userId = String(user._id);
      socket.data.fullName = user.fullName;
      return next();
    } catch (err) {
      return next(new Error('Session expired or invalid token. Please log in again.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(userRoom(socket.data.userId));

    // Typing indicator: relay only between accepted travel buddies (the
    // same rule that gates sending a message), never to arbitrary users.
    socket.on('typing', async (payload = {}) => {
      try {
        const { recipientId, isTyping } = payload || {};
        if (!mongoose.isValidObjectId(recipientId)) return;
        if (String(recipientId) === socket.data.userId) return;
        const connection = await BuddyRequest.findOne({
          status: 'accepted',
          $or: [
            { fromUser: socket.data.userId, toUser: recipientId },
            { fromUser: recipientId, toUser: socket.data.userId }
          ]
        }).select('_id');
        if (!connection) return;
        emitToUser(recipientId, 'typing', {
          fromUserId: socket.data.userId,
          isTyping: Boolean(isTyping)
        });
      } catch (err) {
        // Typing is best-effort; never crash the socket on it.
      }
    });
  });

  return io;
}

/** Test/shutdown helper: close socket.io and forget the instance. */
async function closeSocket() {
  if (!io) return;
  const current = io;
  io = null;
  await new Promise((resolve) => current.close(() => resolve()));
}

module.exports = { initSocket, emitToUser, getIO, closeSocket, userRoom };
