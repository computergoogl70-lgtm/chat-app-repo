require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const amqp = require('amqplib');

const app = express();
// Swagger Documentation
require('./swagger')(app);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5004;
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_here';

// --- RabbitMQ Setup ---
let channel = null;
const userSockets = new Map(); // userId -> Set of socketIds (multiple tabs support)

async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    channel = await connection.createChannel();
    await channel.assertExchange('chat_events', 'topic', { durable: true });
    
    // Queue for Realtime Service to consume events
    const q = await channel.assertQueue('', { exclusive: true });
    await channel.bindQueue(q.queue, 'chat_events', 'message.#');
    await channel.bindQueue(q.queue, 'chat_events', 'user.#');

    channel.consume(q.queue, (msg) => {
      if (msg.content) {
        const event = JSON.parse(msg.content.toString());
        const routingKey = msg.fields.routingKey;
        handleRabbitMQEvent(routingKey, event);
      }
    }, { noAck: true });

    console.log('Realtime Service: Connected to RabbitMQ');
  } catch (err) {
    console.error('Realtime Service: RabbitMQ error:', err);
    setTimeout(connectRabbitMQ, 5000);
  }
}

function handleRabbitMQEvent(routingKey, data) {
  console.log(`[Realtime Service] Handling event: ${routingKey}`, data);
  
  if (routingKey === 'message.created') {
    const convIdStr = String(data.conversationId);
    const convRoom = `conv:${convIdStr}`;
    console.log(`[Realtime Service] Broadcasting message:new to room: ${convRoom} | Data ID: ${data._id || data.messageId}`);
    io.to(convRoom).emit('message:new', data);
    
    // Also notify individual users for sidebar updates
    if (data.participants && Array.isArray(data.participants)) {
      data.participants.forEach(userId => {
        const userIdStr = String(userId);
        const userRoom = `user:${userIdStr}`;
        console.log(`[Realtime Service] Notifying user room: ${userRoom} (Member of conv: ${convIdStr})`);
        io.to(userRoom).emit('message:new', data);
      });
    }
  }
  
  if (routingKey === 'message.updated') {
    const convIdStr = String(data.conversationId);
    const room = `conv:${convIdStr}`;
    io.to(room).emit('message:status', data);
  }

  if (routingKey === 'user.online') {
    io.emit('user:online', data);
  }

  if (routingKey === 'user.offline') {
    io.emit('user:offline', data);
  }
}

function publishEvent(routingKey, data) {
  if (!channel) {
    handleRabbitMQEvent(routingKey, data);
    return;
  }

  try {
    channel.publish('chat_events', routingKey, Buffer.from(JSON.stringify(data)));
  } catch (err) {
    console.error(`Realtime Service: failed to publish ${routingKey}:`, err);
    handleRabbitMQEvent(routingKey, data);
  }
}

// --- Socket.io Middleware (Auth) ---
io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers['authorization']?.split(' ')[1];
  
  if (!token) {
    return next(new Error('Authentication error: No token provided'));
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return next(new Error('Authentication error: Invalid token'));
    // Support both payload formats
    socket.userId = decoded.id || decoded.userId;
    next();
  });
});

// --- Socket.io Events ---
io.on('connection', (socket) => {
  const userId = socket.userId;
  console.log(`User connected: ${userId} (${socket.id})`);

  // Track user sockets
  if (!userSockets.has(userId)) {
    userSockets.set(userId, new Set());
    publishEvent('user.online', { userId, timestamp: new Date() });
  }
  userSockets.get(userId).add(socket.id);

  // Join personal room for private notifications
  socket.join(`user:${userId}`);

  // Join conversation rooms
  socket.on('join:conversation', (conversationId) => {
    const idStr = String(conversationId);
    const room = `conv:${idStr}`;
    socket.join(room);
    console.log(`[Socket] User ${userId} JOINED room: ${room} (Original Type: ${typeof conversationId})`);
  });

  socket.on('leave:conversation', (conversationId) => {
    const room = `conv:${conversationId}`;
    socket.leave(room);
    console.log(`User ${userId} left room: ${room}`);
  });

  socket.on('message:seen', (data) => {
    const room = `conv:${data.conversationId}`;
    socket.to(room).emit('message:seen', {
      conversationId: data.conversationId,
      seenBy: userId
    });
  });

  // --- Disconnect ---
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${userId} (${socket.id})`);
    const sockets = userSockets.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        userSockets.delete(userId);
        publishEvent('user.offline', { userId, lastSeen: new Date() });
      }
    }
  });
});

// --- HTTP Routes (Health) ---
/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check for Realtime Service
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is running
 */
app.get('/health', (req, res) => {
  res.json({ status: 'Realtime Service is running', connections: userSockets.size });
});

server.listen(PORT, () => {
  console.log(`Realtime Service running on port ${PORT}`);
  connectRabbitMQ();
});
