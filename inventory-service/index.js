const express = require("express");
const { Pool } = require("pg");
const amqp = require("amqplib");

const app = express();
app.use(express.json());

const pool = new Pool({
    host: "cloudretail2026.c3684u2a6dbu.ap-south-1.rds.amazonaws.com",
    user: "cloudretailadmin",
    password: "cloudretail-2026",
    database: "inventory",
    port: 5432,
    ssl: { rejectUnauthorized: false }
});


async function initRabbitMQ() {
    let connected = false;
    while (!connected) {
        try {
            const connection = await amqp.connect("amqp://rabbitmq");
            channel = await connection.createChannel();
            await channel.assertExchange("order_events", "fanout", { durable: true });

            const queue = await channel.assertQueue("inventory_stock_queue", { durable: true });
            await channel.bindQueue(queue.queue, "order_events", "");

            console.log("RabbitMQ connected in inventory-service");

            channel.consume("inventory_stock_queue", async msg => {
                if (msg !== null) {
                    try {
                        const payload = JSON.parse(msg.content.toString());
                        console.log("[Saga] Received order.created:", payload);

                        let success = true;

                        for (const item of payload.items) {
                            const productName = item.product?.trim() || '';
                            const qty = Number(item.quantity);

                            if (!productName || isNaN(qty) || qty <= 0) {
                                console.warn("[Saga] Skipping invalid item:", item);
                                continue;
                            }

                            console.log(`[Saga] Deducting ${qty} from "${productName}"`);

                            const res = await pool.query(
                                `UPDATE inventory 
                                 SET stock = GREATEST(stock - $1, 0) 
                                 WHERE product = $2 AND stock >= $1 
                                 RETURNING id, product, stock`,
                                [qty, productName]
                            );

                            if (res.rowCount === 0) {
                                console.warn(`[Saga] Insufficient stock for "${productName}"`);
                                success = false;
                                break;
                            }
                        }

                        if (success) {
                            await channel.publish("order_events", "stock.deducted", Buffer.from(JSON.stringify({
                                orderId: payload.orderId
                            })));
                            console.log("[Saga] Stock deducted successfully, published stock.deducted");
                        } else {
                            await channel.publish("order_events", "stock.failed", Buffer.from(JSON.stringify({
                                orderId: payload.orderId,
                                reason: "Insufficient stock"
                            })));
                            console.log("[Saga] Stock deduction failed, published stock.failed");
                        }

                        channel.ack(msg);
                    } catch (err) {
                        console.error("[Saga] Error processing order.created:", err);
                        channel.nack(msg, false, true);
                    }
                }
            }, { noAck: false });

            connected = true;
        } catch (err) {
            console.error("RabbitMQ retrying...", err);
            await new Promise(r => setTimeout(r, 5000));
        }
    }
}

initRabbitMQ();

//  ADD PRODUCT
app.post("/products", async (req, res) => {
    const { product, description = "", price, stock } = req.body;

    if (!product?.trim() || price == null || stock == null ||
        Number(price) < 0 || Number(stock) < 0) {
        return res.status(400).json({
            message: "Missing/invalid fields: product, price ≥0, stock ≥0 required"
        });
    }

    try {
        const result = await pool.query(
            `INSERT INTO inventory (product, description, price, stock)
             VALUES ($1, $2, $3, $4)
             RETURNING id, product, description, price, stock`,
            [product.trim(), description.trim(), Number(price), Number(stock)]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({ message: "Product name already exists" });
        }
        console.error("Add product error:", err.message, err.stack);
        res.status(500).json({ message: "Failed to add product", error: err.message });
    }
});


//  GET ALL PRODUCTS
app.get("/products", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT id, product, description, price, stock FROM inventory ORDER BY id"
        );
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch products" });
    }
});


//  UPDATE PRODUCT 
app.put("/products/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const { product, description, price, quantity } = req.body;

    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    try {
        const updates = [];
        const values = [];
        let idx = 1;

        if (product !== undefined) { updates.push(`product = $${idx}`); values.push(product.trim()); idx++; }
        if (description !== undefined) { updates.push(`description = $${idx}`); values.push(description.trim()); idx++; }
        if (price !== undefined) { updates.push(`price = $${idx}`); values.push(Number(price)); idx++; }
        if (quantity !== undefined) { updates.push(`stock = $${idx}`); values.push(Number(quantity)); idx++; }

        if (updates.length === 0) return res.status(400).json({ message: "No fields provided" });

        values.push(id);
        const query = `UPDATE inventory SET ${updates.join(", ")}
                       WHERE id = $${idx}
                       RETURNING id, product, description, price, stock`;

        const result = await pool.query(query, values);

        if (result.rowCount === 0) return res.status(404).json({ message: "Product not found" });

        res.json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') return res.status(409).json({ message: "Product name already in use" });
        console.error(err);
        res.status(500).json({ message: "Update failed" });
    }
});

//  DELETE PRODUCT
app.delete("/products/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });

    try {
        const result = await pool.query(
            "DELETE FROM inventory WHERE id = $1 RETURNING id, product",
            [id]
        );
        if (result.rowCount === 0) return res.status(404).json({ message: "Not found" });
        res.json({ message: "Deleted", deleted: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Delete failed" });
    }
});

//  STOCK ADJUSTMENT
app.post("/inventory/update", async (req, res) => {
    const { id, quantity, type } = req.body;
    const parsedId = Number(id);
    const parsedQty = Number(quantity);

    if (isNaN(parsedId) || isNaN(parsedQty) || parsedQty <= 0 ||
        !["add", "deduct"].includes(type)) {
        return res.status(400).json({ message: "Invalid: need id, quantity > 0, type = 'add' or 'deduct'" });
    }

    try {
        let query, params;
        if (type === "add") {
            query = "UPDATE inventory SET stock = stock + $1 WHERE id = $2 RETURNING id, product, stock";
            params = [parsedQty, parsedId];
        } else {
            query = "UPDATE inventory SET stock = GREATEST(stock - $1, 0) WHERE id = $2 RETURNING id, product, stock";
            params = [parsedQty, parsedId];
        }

        const result = await pool.query(query, params);
        if (result.rowCount === 0) return res.status(404).json({ message: "Product not found" });

        res.json({
            message: `Stock ${type}ed by ${parsedQty}`,
            id: result.rows[0].id,
            product: result.rows[0].product,
            newStock: result.rows[0].stock
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Adjustment failed" });
    }
});

// RabbitMQ consumer 
async function consumeOrderEvents() {
    let connected = false;
    while (!connected) {
        try {
            const connection = await amqp.connect("amqp://rabbitmq");
            const channel = await connection.createChannel();
            await channel.assertQueue("order_created");

            channel.consume("order_created", async (msg) => {
                if (msg === null) {
                    console.log("Received null message – ignoring");
                    return;
                }

                try {
                    const rawContent = msg.content.toString();
                    console.log("[CONSUMER] Raw message received:", rawContent);

                    const event = JSON.parse(rawContent);
                    console.log("[CONSUMER] Parsed event:", JSON.stringify(event, null, 2));

                    if (!event.items || !Array.isArray(event.items) || event.items.length === 0) {
                        console.warn("[CONSUMER] Invalid event: missing or empty items array", event);
                        channel.ack(msg);
                        return;
                    }

                    console.log(`[CONSUMER] Processing ${event.items.length} item(s) for order #${event.orderId}`);

                    for (const item of event.items) {
                        const productName = item.product?.trim() || '';
                        const qty = Number(item.quantity);

                        if (!productName || isNaN(qty) || qty <= 0) {
                            console.warn("[CONSUMER] Skipping invalid item:", item);
                            continue;
                        }

                        console.log(`[CONSUMER] Deduct attempt: ${qty} × "${productName}"`);

                        const res = await pool.query(
                            `UPDATE inventory 
                 SET stock = GREATEST(stock - $1, 0) 
                 WHERE product = $2 
                 RETURNING id, product, stock`,
                            [qty, productName]
                        );

                        if (res.rowCount > 0) {
                            const newStock = res.rows[0].stock;
                            console.log(`[CONSUMER] SUCCESS: Deducted ${qty} from "${productName}" → new stock = ${newStock}`);
                        } else {
                            console.warn(`[CONSUMER] WARNING: No row updated for product "${productName}" (query affected 0 rows)`);
                        }
                    }

                    console.log("[CONSUMER] Message processed successfully – acknowledging");
                    channel.ack(msg);

                } catch (err) {
                    console.error("[CONSUMER] ERROR processing message:", err.message, err.stack);
                    channel.nack(msg, false, true);
                }
            }, { noAck: false });

            connected = true;
            console.log("RabbitMQ connected");
        } catch (err) {
            console.error("RabbitMQ retrying...", err);
            await new Promise(r => setTimeout(r, 5000));
        }
    }
}

consumeOrderEvents();

// Health
app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({ status: "UP", service: "inventory-service" });
    } catch {
        res.status(500).json({ status: "DOWN" });
    }
});

app.listen(3002, () => {
    console.log("Inventory Service on port 3002");
});