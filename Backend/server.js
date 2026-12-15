require('./src/config/env');

const mongoose = require('mongoose');
const http = require('node:http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const app = require('./src/app');
const LearningData = require('./src/models/LearningData');
const ConnectionRequest = require('./src/models/ConnectionRequest');
const Message = require('./src/models/Message');
const migrateLearningData = require('./src/migrations/migrateLearningData');

const port = Number(process.env.PORT || 5000);

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
  await LearningData.init();
  await migrateLearningData();
  const server = http.createServer(app);
  const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((value) => value.trim())
    : process.env.NODE_ENV === 'production'
      ? ['https://talentmanch.onrender.com']
      : ['http://localhost:8081', 'http://localhost:8082', 'http://127.0.0.1:8081', 'http://127.0.0.1:8082'];
  const io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin is not allowed by Socket.IO.'));
      },
      credentials: true,
    },
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required.'));
      const payload = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: 'gurusaathi-api',
        audience: 'gurusaathi-app',
      });
      socket.userId = payload.sub;
      socket.join(`user:${payload.sub}`);
      return next();
    } catch {
      return next(new Error('Authentication required.'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('chat:history', async (payload, ack) => {
      try {
        const to = String(payload?.to || '');
        if (!/^[a-f\d]{24}$/i.test(to)) throw new Error('Invalid conversation.');
        const accepted = await ConnectionRequest.exists({
          status: 'accepted',
          $or: [{ from: socket.userId, to }, { from: to, to: socket.userId }],
        });
        if (!accepted) throw new Error('Chat is available only after a connection is accepted.');
        const messages = await Message.find({
          $or: [
            { from: socket.userId, to },
            { from: to, to: socket.userId },
          ],
        }).sort({ createdAt: 1 }).limit(200).lean();
        ack?.({
          ok: true,
          messages: messages.map((message) => ({
            id: String(message._id),
            from: String(message.from),
            to: String(message.to),
            text: message.text,
            createdAt: message.createdAt,
          })),
        });
      } catch (error) {
        ack?.({ ok: false, message: error.message });
      }
    });

    socket.on('chat:send', async (payload, ack) => {
      try {
        const to = String(payload?.to || '');
        if (!/^[a-f\d]{24}$/i.test(to) || typeof payload?.text !== 'string') throw new Error('Invalid message.');
        const text = payload.text.trim();
        if (!text) throw new Error('Enter a message.');
        if (text.length > 2000) throw new Error('Message is too long.');
        const accepted = await ConnectionRequest.exists({
          status: 'accepted',
          $or: [{ from: socket.userId, to }, { from: to, to: socket.userId }],
        });
        if (!accepted) throw new Error('Chat is available only after a connection is accepted.');
        const message = await Message.create({ from: socket.userId, to, text });
        const result = {
          id: message.id,
          from: String(message.from),
          to: String(message.to),
          text: message.text,
          createdAt: message.createdAt,
        };
        io.to(`user:${socket.userId}`).to(`user:${to}`).emit('chat:message', result);
        ack?.({ ok: true, message: result });
      } catch (error) {
        ack?.({ ok: false, message: error.message });
      }
    });
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`GuruSaathi API listening on port ${port}`);
  });
}

start().catch((error) => {
  console.error('Unable to start GuruSaathi API:', error.message);
  process.exit(1);
});