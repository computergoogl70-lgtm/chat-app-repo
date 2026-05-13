const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SmartChat Chat Service',
      version: '1.0.0',
      description: 'Messaging and Conversation Service',
    },
    servers: [
      {
        url: 'http://localhost:5002',
        description: 'Direct Chat Service Access',
      },
      {
        url: 'http://localhost:5000/api/chat',
        description: 'Gateway Access',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./index.js'],
};

const specs = swaggerJsdoc(options);

module.exports = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
};
