process.env.NODE_ENV = 'development';

/* -----------------------------------------
   GLOBAL TEST CONTROLS
------------------------------------------ */
jest.useFakeTimers();

// Silence retry warnings (optional but clean)
jest.spyOn(console, 'error').mockImplementation(() => { });
jest.spyOn(console, 'log').mockImplementation(() => { });

/* -----------------------------------------
   MOCKS
------------------------------------------ */
jest.mock('pg', () => {
    const mPool = {
        query: jest.fn(),
    };
    return { Pool: jest.fn(() => mPool) };
});

jest.mock('amqplib', () => ({
    connect: jest.fn().mockResolvedValue({
        createChannel: jest.fn().mockResolvedValue({
            assertExchange: jest.fn(),
            // 🔑 THIS FIXES THE RETRY LOOP
            assertQueue: jest.fn().mockResolvedValue({ queue: 'mock-queue' }),
            bindQueue: jest.fn(),
            publish: jest.fn().mockResolvedValue(true),
            consume: jest.fn(),
            ack: jest.fn(),
            nack: jest.fn(),
        }),
    }),
}));

jest.mock('aws-sdk', () => ({
    SNS: jest.fn(() => ({
        publish: jest.fn(() => ({
            promise: jest.fn().mockResolvedValue({
                MessageId: 'mock-message-id'
            })
        }))
    }))
}));

/* -----------------------------------------
   APP SETUP
------------------------------------------ */
const request = require('supertest');
const app = require('../index');
const { Pool } = require('pg');
const mockedPool = Pool();

/* -----------------------------------------
   TESTS
------------------------------------------ */
describe('Order Service Endpoints', () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterAll(() => {
        // Flush any pending timers cleanly
        jest.runOnlyPendingTimers();
        jest.useRealTimers();
    });

    test('POST /orders - creates order with valid data', async () => {
        mockedPool.query.mockResolvedValueOnce({
            rows: [{
                id: 999,
                product: null,
                quantity: null,
                status: 'CREATED',
                created_at: new Date().toISOString(),
                items: [{ product: 'TestProduct', quantity: 1, price: 100 }],
                user_id: 1
            }]
        });

        const response = await request(app)
            .post('/orders')
            .send({
                items: [{ product: 'TestProduct', quantity: 1, price: 100 }],
                userId: 1
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.orderId).toBe(999);
        expect(response.body.status).toBe('CREATED');
    });

    test('GET /orders - returns array', async () => {
        mockedPool.query.mockResolvedValueOnce({
            rows: [
                { id: 1, status: 'Pending' },
                { id: 2, status: 'Shipped' }
            ]
        });

        const response = await request(app).get('/orders');

        expect(response.statusCode).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBe(2);
    });

    test('PUT /orders/:id - updates status', async () => {
        mockedPool.query
            .mockResolvedValueOnce({
                rows: [{
                    id: 100,
                    status: 'CREATED',
                    items: [{ product: 'Test', quantity: 1, price: 100 }]
                }]
            })
            .mockResolvedValueOnce({
                rows: [{ id: 100, status: 'Shipped' }],
                rowCount: 1
            });

        const createRes = await request(app)
            .post('/orders')
            .send({
                items: [{ product: 'Test', quantity: 1, price: 100 }],
                userId: 1
            });

        const orderId = createRes.body.orderId;

        const updateRes = await request(app)
            .put(`/orders/${orderId}`)
            .send({ status: 'Shipped' });

        expect(updateRes.statusCode).toBe(200);
        expect(updateRes.body.status).toBe('Shipped');
    });
});
