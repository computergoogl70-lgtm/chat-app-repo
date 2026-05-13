const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SmartChat Translation Service',
      version: '1.0.0',
      description: 'AI-powered Translation Service',
    },
    servers: [
      {
        url: 'http://localhost:5003',
        description: 'Direct Translation Service Access',
      },
      {
        url: 'http://localhost:5000/api/translation',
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
