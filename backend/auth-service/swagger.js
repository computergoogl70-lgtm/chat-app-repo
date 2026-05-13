const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SmartChat Auth Service',
      version: '1.0.0',
      description: 'Authentication and User Management Service',
    },
    servers: [
      {
        url: 'http://localhost:5001',
        description: 'Direct Auth Service Access',
      },
      {
        url: 'http://localhost:5000/api/auth',
        description: 'Gateway Access',
      },
    ],
  },
  apis: ['./index.js'], // Auth routes in index.js
};

const specs = swaggerJsdoc(options);

module.exports = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
};
