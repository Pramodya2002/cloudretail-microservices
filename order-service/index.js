const express = require("express");
const { Pool } = require("pg");
const amqp = require("amqplib");
const AWS = require('aws-sdk');

const isTest = process.env.NODE_ENV === 'test';

const app = express();
app.use(express.json());

const pool = new Pool({
    host: "cloudretail2026.c3684u2a6dbu.ap-south-1.rds.amazonaws.com",
    user: "cloudretailadmin",
    password: "cloudretail-2026",
    database: "orders",
    port: 5432,
    ssl: { rejectUnauthorized: false }
});

/* RabbitMQ connection */
let channel;

async function connectRabbitMQ() {
    let connected = false;

    while (!connected) {
        try {
            const connection = await amqp.connect("amqp://rabbitmq");
            channel = await connection.createChannel();
            await channel.assertExchange("order_events", "fanout", { durable: true });

            const compQueue = await channel.assertQueue("order_compensation_queue", { durable: true });
            await channel.bindQueue(compQueue.queue, "order_events", "stock.failed");

            const statusQueue = await channel.assertQueue("order_status_listeners", { durable: true });
            await channel.bindQueue(statusQueue.queue, "order_events", "order.status_updated");

            console.log(JSON.stringify({
                service: "order-service",
                level: "INFO",
                message: "Connected to RabbitMQ, exchange and queues ready"
            }));


            channel.consume("order_status_listeners", async msg => {
                if (msg !== null) {
                    try {
                        const payload = JSON.parse(msg.content.toString());
                        console.log("Received order.status_updated:", payload);

                        console.log(`Order ${payload.orderId} status changed to ${payload.newStatus}`);

                        channel.ack(msg);
                    } catch (err) {
                        console.error("Status update listener failed:", err);
                        channel.nack(msg, false, true);
                    }
                }
            }, { noAck: false });

            connected = true;
        } catch (error) {
            console.error(JSON.stringify({
                service: "order-service",
                level: "WARN",
                message: "RabbitMQ not ready, retrying...",
                error: error.message
            }));

            await new Promise(res => setTimeout(res, 5000));
        }
    }
}

if (!isTest) {
    connectRabbitMQ();
}



const sns = new AWS.SNS({
    region: 'ap-south-1',
    // Credentials loaded from ~/.aws/credentials or IAM role (production)
    // accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    // secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
});

/* Create Order API */
app.post("/orders", async (req, res) => {
    const { items, userId } = req.body;


    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Missing or invalid 'items' array" });
    }

    if (!userId || isNaN(Number(userId))) {
        return res.status(400).json({ message: "Missing or invalid userId" });
    }

    for (const item of items) {
        if (!item.product?.trim() || !Number.isInteger(item.quantity) || item.quantity < 1 || item.price == null) {
            return res.status(400).json({ message: "Each item must have product, quantity ≥1, and price" });
        }
    }

    try {

        let legacyProduct = null;
        let legacyQuantity = null;
        if (items.length === 1) {
            legacyProduct = items[0].product.trim();
            legacyQuantity = items[0].quantity;
        }


        const result = await pool.query(
            `INSERT INTO orders (product, quantity, status, items, user_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, product, quantity, status, created_at, items, user_id`,
            [legacyProduct, legacyQuantity, "CREATED", JSON.stringify(items), Number(userId)]
        );

        const order = result.rows[0];

        console.log(JSON.stringify({
            service: "order-service",
            level: "INFO",
            message: "Order created in database",
            orderId: order.id,
            userId,
            itemsCount: items.length
        }));


        const eventPayload = {
            orderId: order.id,
            userId,
            items: items.map(item => ({
                product: item.product.trim(),
                quantity: item.quantity
            }))
        };

        await channel.publish("order_events", "order.created", Buffer.from(JSON.stringify(eventPayload)));

        console.log(JSON.stringify({
            service: "order-service",
            level: "INFO",
            message: "OrderCreated event published",
            event: eventPayload
        }));


        console.log("Attempting SNS publish for order #" + order.id);

        const snsParams = {
            TopicArn: 'arn:aws:sns:ap-south-1:008971664345:cloudretail-order-created',
            Message: JSON.stringify(eventPayload)
        };

        try {
            const publishResult = await sns.publish(snsParams).promise();
            console.log("SNS PUBLISH SUCCESS – Lambda should be triggered for order #" + order.id);
            console.log("SNS MessageId:", publishResult.MessageId);
        } catch (snsErr) {
            console.error("SNS PUBLISH FAILED for order #" + order.id);
            console.error("Error message:", snsErr.message);
            console.error("Full error:", JSON.stringify(snsErr, null, 2));
            if (snsErr.code) console.error("Error code:", snsErr.code);
        }

        res.status(201).json({
            message: "Order created",
            orderId: order.id,
            status: "CREATED",
            items: order.items
        });

    } catch (error) {
        console.error(JSON.stringify({
            service: "order-service",
            level: "ERROR",
            message: "Order creation failed",
            error: error.message,
            stack: error.stack
        }));

        res.status(500).json({ message: "Order failed", error: error.message });
    }
});

app.get("/my-orders", async (req, res) => {
    const userId = req.query.userId;

    if (!userId || isNaN(Number(userId))) {
        return res.status(400).json({ message: "Missing or invalid userId" });
    }

    try {
        const result = await pool.query(
            `SELECT id, product, quantity, status, created_at, items
             FROM orders
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [Number(userId)]
        );
        res.json(result.rows);
    } catch (err) {
        console.error("Fetch my-orders failed:", err.message);
        res.status(500).json({ message: "Failed to fetch orders" });
    }
});


/*  ADMIN: Get All Orders */
app.get("/orders", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, product, quantity, status, created_at, items
             FROM orders 
             ORDER BY created_at DESC`
        );
        res.json(result.rows);
    } catch (err) {
        console.error("Fetch orders failed:", err.message);
        res.status(500).json({ error: "Failed to fetch orders" });
    }
});

/* ADMIN: Update Order Status  */
app.put("/orders/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const { status } = req.body;

    if (isNaN(id) || !status) {
        return res.status(400).json({ message: "Invalid order ID or status" });
    }


    const allowedStatuses = ["Pending", "Shipped", "Delivered", "Cancelled"];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: `Invalid status. Allowed: ${allowedStatuses.join(", ")}`
        });
    }

    try {
        const result = await pool.query(
            `UPDATE orders 
             SET status = $1 
             WHERE id = $2 
             RETURNING id, product, quantity, status, created_at`,
            [status, id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error("Update order status failed:", err.message);
        res.status(500).json({ error: "Failed to update order" });
    }
});


// ADMIN: Delete Order
app.delete("/orders/:id", async (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid order ID" });
    }

    try {
        const result = await pool.query(
            "DELETE FROM orders WHERE id = $1 RETURNING id, status",
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Order not found" });
        }

        res.json({ message: "Order deleted", deletedId: result.rows[0].id });
    } catch (err) {
        console.error("Delete order failed:", err.message);
        res.status(500).json({ message: "Failed to delete order" });
    }
});

/* HEALTH CHECK  */
app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.json({
            status: "UP",
            service: "order-service",
            database: "UP",
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: "DOWN",
            service: "order-service",
            database: "DOWN",
            error: error.message
        });
    }
});

if (process.env.NODE_ENV !== 'test') {
    app.listen(3001, () => {
        console.log("Order Service running on port 3001");
    });
}

module.exports = app;