require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Translate } = require('@google-cloud/translate').v2;
const amqp = require('amqplib');

const app = express();
const PORT = process.env.PORT || 5003;

// Swagger Documentation
require('./swagger')(app);

app.use(cors());
app.use(express.json());

// Initialize Google Translate
// If GOOGLE_TRANSLATE_API_KEY is not provided, we fall back to mock logic
const translate = process.env.GOOGLE_TRANSLATE_API_KEY 
  ? new Translate({ key: process.env.GOOGLE_TRANSLATE_API_KEY }) 
  : null;

// --- AI Logic ---
async function processAIRequest(type, data) {
  try {
    if (type === 'translate') {
      const { text, targetLanguage } = data;
      
      if (!text || !targetLanguage) {
        return { error: 'Text and targetLanguage are required' };
      }

      if (!translate) {
        console.warn('[Translation Service] No Google Translate API Key. Using Mock.');
        return { translation: `[Mock Translate to ${targetLanguage}]: ${text}` };
      }

      const [translation] = await translate.translate(text, targetLanguage);
      return { translation };
    }

    return { error: `Unsupported request type: ${type}` };
  } catch (err) {
    console.error('Translation Processing Error:', err);
    return { error: 'Processing failed', message: err.message };
  }
}

// --- RabbitMQ Consumer ---
async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    const channel = await connection.createChannel();
    await channel.assertQueue('translation_requests', { durable: false });
    console.log('Translation Service: Waiting for requests in translation_requests queue...');

    channel.consume('translation_requests', async (msg) => {
      const { type, data } = JSON.parse(msg.content.toString());
      console.log(`[Translation Service] Processing ${type} request...`);
      
      const result = await processAIRequest(type, data);
      
      channel.sendToQueue(msg.properties.replyTo, Buffer.from(JSON.stringify(result)), {
        correlationId: msg.properties.correlationId
      });
      
      channel.ack(msg);
    });
  } catch (err) {
    console.error('Translation Service: RabbitMQ connection error:', err);
    setTimeout(connectRabbitMQ, 5000);
  }
}

connectRabbitMQ();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check for Translation Service
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is running
 */
app.get('/health', (req, res) => res.json({ status: 'Translation Service is running' }));

app.listen(PORT, () => {
  console.log(`Translation Service running on port ${PORT}`);
});
