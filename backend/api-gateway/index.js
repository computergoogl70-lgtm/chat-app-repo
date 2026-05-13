require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;

// Swagger Documentation
require('./swagger')(app);

// Middleware
app.use(cors());
app.use(morgan('dev'));

// Auth Middleware for protected routes
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Authentication required' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token' });
    req.user = user;
    // Attach user ID to headers for downstream microservices
    req.headers['x-user-id'] = user.id || user.userId;
    next();
  });
};

// --- Service Routes ---

// Auth Service (Public + Protected)
app.use('/api/auth', createProxyMiddleware({
  target: process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
  changeOrigin: true,
  pathRewrite: {
    '^/api/auth': '', // rewrite /api/auth to /
  },
}));

// Chat Service (Protected)
app.use('/api/chat', authenticateToken, createProxyMiddleware({
  target: process.env.CHAT_SERVICE_URL || 'http://localhost:5002',
  changeOrigin: true,
  pathRewrite: {
    '^/api/chat': '', // rewrite /api/chat/conversations to /conversations
  },
}));

// Translation Service Orchestration (Handled via Chat Service)
app.use('/api/translation', authenticateToken, createProxyMiddleware({
  target: process.env.CHAT_SERVICE_URL || 'http://localhost:5002',
  changeOrigin: true,
  pathRewrite: {
    '^/api/translation': '/translation', // rewrite /api/translation to /translation on the Chat Service
  },
}));

// Realtime Service (Socket.io - handled by the service itself, but we can proxy if needed)
// Usually Socket.io client connects directly to the Realtime service port or through a specific gateway path
app.use('/api/realtime', createProxyMiddleware({
  target: process.env.REALTIME_SERVICE_URL || 'http://localhost:5004',
  changeOrigin: true,
  ws: true, // Enable WebSockets
  pathRewrite: {
    '^/api/realtime': '',
  },
}));

/**
 * @openapi
 * /health:
 *   get:
 *     description: Gateway health check
 *     responses:
 *       200:
 *         description: Returns gateway status
 */
app.get('/health', (req, res) => {
  res.json({ status: 'API Gateway is running' });
});

/**
 * @openapi
 * /api/translation:
 *   post:
 *     summary: Forwarded to Translation Service (via Chat Service)
 *     description: Translates text to a target language.
 *     tags: [Translation]
 *     security:
 *       - bearerAuth: []
 */

/**
 * @openapi
 * /api/auth:
 *   post:
 *     summary: Forwarded to Auth Service
 *     description: Handles login, registration and user profile.
 *     tags: [Auth]
 */

/**
 * @openapi
 * /api/chat:
 *   get:
 *     summary: Forwarded to Chat Service
 *     description: Handles conversations and messages.
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 */

/**
 * @openapi
 * /api/realtime:
 *   get:
 *     summary: Forwarded to Realtime Service
 *     description: Real-time messaging and WebSockets entry point.
 *     tags: [Realtime]
 */

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
