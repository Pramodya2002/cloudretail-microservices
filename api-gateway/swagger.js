const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'CloudRetail E-Commerce API',
            version: '1.0.0',
            description: 'API for CloudRetail microservices-based e-commerce platform (COMP60010 Assignment)',
            contact: {
                name: 'Pramodya',
            },
        },
        servers: [
            { url: 'https://mu5kqizb16.execute-api.ap-south-1.amazonaws.com/dev', description: 'AWS API Gateway' },
            { url: 'http://localhost:3000', description: 'Local (dev)' }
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
        security: [
            {
                bearerAuth: [],
            },
        ],
    },
    apis: ['./index.js'],
};

const specs = swaggerJsdoc(options);

module.exports = specs;