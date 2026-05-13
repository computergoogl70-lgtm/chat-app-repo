const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SmartChat Realtime Service',
      version: '1.0.0',
      description: 'Real-time Messaging and WebRTC Signaling Service (Socket.io)',
    },
    servers: [
      {
        url: 'http://localhost:5004',
        description: 'Direct Realtime Service Access',
      },
      {
        url: 'http://localhost:5000/api/realtime',
        description: 'Gateway Access',
      },
    ],
  },
  apis: ['./index.js'],
};

const specs = swaggerJsdoc(options);

module.exports = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
};
