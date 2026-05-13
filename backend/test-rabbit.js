const amqp = require('amqplib');
const url = 'amqp://localhost';
amqp.connect(url)
  .then(() => {
    console.log('RabbitMQ is reachable!');
    process.exit(0);
  })
  .catch(err => {
    console.error('RabbitMQ connection error:', err.message);
    process.exit(1);
  });
