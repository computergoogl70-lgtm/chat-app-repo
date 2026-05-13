require('dotenv').config();
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');
const amqp = require('amqplib');

const app = express();
const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());

const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

// --- Mock Logic ---
const getMockSuggestions = () => ["That sounds great!", "Can you tell me more about it?", "Let's meet tomorrow to discuss."];
const getMockTranslation = (text, targetLang) => `[Mock Translation to ${targetLang}]: ${text}`;
const getMockSummary = () => "This conversation is about planning a meeting and discussing the latest project updates.";

// --- AI Logic ---
async function processAIRequest(type, data) {
  try {
    if (type === 'suggest') {
      if (!openai) return { suggestions: getMockSuggestions() };
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "You are a helpful assistant. Suggest 3 short, contextual reply suggestions." },
          ...data.messages.map(m => ({ role: m.role || 'user', content: m.content }))
        ],
        max_tokens: 100
      });
      const suggestions = response.choices[0].message.content.split('\n').filter(s => s.trim() !== '');
      return { suggestions: suggestions.slice(0, 3) };
    }

    if (type === 'translate') {
      if (!openai) return { translation: getMockTranslation(data.text, data.targetLanguage) };
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: `Translate to ${data.targetLanguage}. Return ONLY the translation.` },
          { role: "user", content: data.text }
        ]
      });
      return { translation: response.choices[0].message.content.trim() };
    }

    if (type === 'summarize') {
      if (!openai) return { summary: getMockSummary() };
      const response = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "Summarize concisely in one or two sentences." },
          ...data.messages.map(m => ({ role: m.role || 'user', content: m.content }))
        ]
      });
      return { summary: response.choices[0].message.content.trim() };
    }
  } catch (err) {
    console.error('AI Processing Error:', err);
    return { error: 'Processing failed' };
  }
}

// --- RabbitMQ Consumer ---
async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    const channel = await connection.createChannel();
    await channel.assertQueue('ai_requests', { durable: false });
    console.log('AI Service: Waiting for requests in ai_requests queue...');

    channel.consume('ai_requests', async (msg) => {
      const { type, data } = JSON.parse(msg.content.toString());
      console.log(`[AI Service] Processing ${type} request...`);
      
      const result = await processAIRequest(type, data);
      
      channel.sendToQueue(msg.properties.replyTo, Buffer.from(JSON.stringify(result)), {
        correlationId: msg.properties.correlationId
      });
      
      channel.ack(msg);
    });
  } catch (err) {
    console.error('AI Service: RabbitMQ connection error:', err);
    setTimeout(connectRabbitMQ, 5000);
  }
}

connectRabbitMQ();

// Health check
app.get('/health', (req, res) => res.json({ status: 'AI Service is running' }));

app.listen(PORT, () => {
  console.log(`AI Service running on port ${PORT}`);
});
