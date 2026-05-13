require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const User = require('./models/User');
const { connectRabbitMQ, publishEvent, requestTranslation } = require('./utils/rabbitmq');

const app = express();
const PORT = process.env.PORT || 5002;

// Swagger Documentation
require('./swagger')(app);

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Chat Service: Connected to MongoDB'))
  .catch(err => console.error('Chat Service: MongoDB connection error:', err));

// RabbitMQ Connection
connectRabbitMQ();

// --- Translation Orchestration Routes ---

/**
 * @openapi
 * /translation:
 *   post:
 *     summary: Translate text (Orchestrated via RabbitMQ)
 *     tags: [Translation]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text: { type: string }
 *               targetLanguage: { type: string }
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Translation result
 */
app.post('/translation', async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    const result = await requestTranslation('translate', { text, targetLanguage });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- Chat Routes ---

/**
 * @openapi
 * /conversations:
 *   get:
 *     summary: List user's conversations
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of conversations
 */
app.get('/conversations', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    if (!userId) return res.status(400).json({ message: 'User ID missing' });

    const conversations = await Conversation.find({
      participants: userId
    }).populate('lastMessage').populate('participants', 'username avatarUrl isOnline lastSeen').sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/**
 * @openapi
 * /conversations:
 *   post:
 *     summary: Create or retrieve a conversation
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Conversation created or retrieved
 */
app.post('/conversations', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    const { participantId } = req.body;

    if (!participantId) return res.status(400).json({ message: 'Participant ID required' });

    let conversation = await Conversation.findOne({
      participants: { $all: [userId, participantId] }
    });

    if (!conversation) {
      conversation = new Conversation({ participants: [userId, participantId] });
      await conversation.save();
    }

    res.status(201).json(conversation);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/**
 * @openapi
 * /conversations/{id}:
 *   get:
 *     summary: Get a single conversation
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 */
app.get('/conversations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const conversation = await Conversation.findById(id).populate('participants', 'username avatarUrl isOnline lastSeen');
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' });
    res.json(conversation);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @openapi
 * /messages/{conversationId}:
 *   get:
 *     summary: Get messages for a conversation
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 */
app.get('/messages/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/**
 * @openapi
 * /messages:
 *   post:
 *     summary: Send a message
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 */
app.post('/messages', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'];
    const { conversationId, content } = req.body;

    if (!conversationId || !content) {
      return res.status(400).json({ message: 'Conversation ID and content required' });
    }

    const message = new Message({ conversationId, senderId: userId, content });
    await message.save();

    const updatedConv = await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      $set: { updatedAt: new Date() }
    }, { new: true });
    
    publishEvent('message.created', {
      messageId: message._id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      participants: updatedConv.participants,
      content: message.content,
      status: message.status,
      createdAt: message.createdAt
    });

    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/**
 * @openapi
 * /messages/{id}/status:
 *   patch:
 *     summary: Update message status
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 */
app.patch('/messages/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const message = await Message.findByIdAndUpdate(id, { status }, { new: true });
    
    publishEvent('message.updated', {
      messageId: message._id,
      conversationId: message.conversationId,
      status: message.status
    });

    res.json(message);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check for Chat Service
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is running
 */
app.get('/health', (req, res) => res.json({ status: 'Chat Service is running' }));

app.listen(PORT, () => console.log(`Chat Service running on port ${PORT}`));
