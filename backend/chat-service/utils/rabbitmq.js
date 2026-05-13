const amqp = require('amqplib');
const { v4: uuidv4 } = require('uuid');

let channel = null;
const pendingRequests = new Map();
let replyQueue = null;

async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    channel = await connection.createChannel();
    await channel.assertExchange('chat_events', 'topic', { durable: true });
    
    // Set up reply queue for RPC
    const q = await channel.assertQueue('', { exclusive: true });
    replyQueue = q.queue;
    
    channel.consume(replyQueue, (msg) => {
      const correlationId = msg.properties.correlationId;
      if (pendingRequests.has(correlationId)) {
        const { resolve, timer } = pendingRequests.get(correlationId);
        clearTimeout(timer);
        resolve(JSON.parse(msg.content.toString()));
        pendingRequests.delete(correlationId);
      }
    }, { noAck: true });

    console.log('Chat Service: Connected to RabbitMQ');
  } catch (err) {
    console.error('Chat Service: RabbitMQ connection error:', err);
    setTimeout(connectRabbitMQ, 5000);
  }
}

function publishEvent(routingKey, data) {
  if (!channel) return;
  channel.publish('chat_events', routingKey, Buffer.from(JSON.stringify(data)));
}

function requestTranslation(type, data) {
  return new Promise((resolve, reject) => {
    if (!channel) return reject(new Error('RabbitMQ not connected'));
    
    const correlationId = uuidv4();
    const timer = setTimeout(() => {
      pendingRequests.delete(correlationId);
      reject(new Error('Translation Request timeout'));
    }, 10000); // 10s timeout

    pendingRequests.set(correlationId, { resolve, timer });

    channel.sendToQueue('translation_requests', Buffer.from(JSON.stringify({ type, data })), {
      correlationId,
      replyTo: replyQueue
    });
  });
}

module.exports = { connectRabbitMQ, publishEvent, requestTranslation };
