const express = require("express");
const axios = require("axios");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const http = require("http");
const httpAgent = new http.Agent({
    keepAlive: true,
    maxSockets: 100,
});

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const app = express();
app.set("strict routing", true);
app.use(cors());
app.use(express.json());

app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
        swaggerOptions: {
            persistAuthorization: true,
        },
        explorer: true,
    })
);


app.use((req, res, next) => {
    console.log(JSON.stringify({
        service: "api-gateway",
        level: "INFO",
        method: req.method,
        path: req.originalUrl
    }));
    next();
});

const SECRET_KEY = "secret";

const ORDER_SERVICE = "http://order-service:3001";
const INVENTORY_SERVICE = "http://inventory-service:3002";

/*  RATE LIMITING  */
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 500,
    message: { message: "Too many requests. Try again later." }
});

app.use(limiter);

/* AUTH */
function authenticate(req, res, next) {
    const authHeader = req.headers["authorization"];
    if (!authHeader)
        return res.status(401).json({ message: "Authorization header missing" });

    const token = authHeader.replace("Bearer ", "");
    try {
        req.user = jwt.verify(token, SECRET_KEY);
        next();
    } catch {
        return res.status(403).json({ message: "Invalid or expired token" });
    }
}

function authorize(role) {
    return (req, res, next) => {
        if (req.user.role !== role)
            return res.status(403).json({ message: "Access denied" });
        next();
    };
}

/*  ROUTES  */

/* USER: Place Order */
/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Place a new order (customer only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     product: { type: string }
 *                     quantity: { type: integer, minimum: 1 }
 *                     price: { type: number }
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Invalid request body
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – user not authorized
 */
app.post("/orders", authenticate, authorize("USER"), async (req, res) => {
    try {
        const enhancedBody = {
            ...req.body,
            userId: req.user.id
        };

        const response = await axios.post(`${ORDER_SERVICE}/orders`, enhancedBody, { httpAgent });
        res.json(response.data);
    } catch (err) {
        console.error("Order placement failed:", err.message);
        res.status(500).json({ message: "Order service error" });
    }
});



/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get all available products
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id: { type: integer }
 *                   product: { type: string }
 *                   description: { type: string }
 *                   price: { type: number }
 *                   stock: { type: integer }
 *       401:
 *         description: Unauthorized – missing or invalid token
 *       503:
 *         description: Inventory service unreachable
 */
app.get("/products", authenticate, async (req, res) => {
    try {
        const response = await axios.get(`${INVENTORY_SERVICE}/products`, { httpAgent });
        res.json(response.data);
    } catch (err) {
        console.error("Fetch products failed:", err?.message || err);
        if (err.response) {
            res.status(err.response.status).json(err.response.data);
        } else {
            res.status(503).json({ message: "Inventory service unreachable" });
        }
    }
});

/* ADMIN: Update inventory stock */
/**
 * @swagger
 * /inventory/update:
 *   post:
 *     summary: Update inventory stock (admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               id: { type: integer }
 *               quantity: { type: integer }
 *               type: { type: string, enum: [add, deduct] }
 *     responses:
 *       200:
 *         description: Stock updated
 */
app.post("/inventory/update", authenticate, authorize("ADMIN"), async (req, res) => {
    try {
        const response = await axios.post(
            `${INVENTORY_SERVICE}/inventory/update`,
            req.body, { httpAgent }
        );
        res.json(response.data);
    } catch (err) {
        console.error("Inventory update failed:", err.message);
        res.status(500).json({ message: "Inventory service error" });
    }
});

/* ADMIN: ADD PRODUCT */
app.post("/inventory/products", authenticate, authorize("ADMIN"), async (req, res) => {
    try {
        const response = await axios.post(
            `${INVENTORY_SERVICE}/products`,
            req.body, { httpAgent }
        );
        res.json(response.data);
    } catch (err) {
        console.error("Add product failed:", err.message);
        res.status(500).json({ message: "Failed to add product" });
    }
});

/* ADMIN: GET PRODUCTS */
app.get("/inventory/products", authenticate, authorize("ADMIN"), async (req, res) => {
    try {
        const response = await axios.get(`${INVENTORY_SERVICE}/products`, { httpAgent });
        res.json(response.data);
    } catch (err) {
        console.error("Fetch products failed:", err.message);
        res.status(500).json({ message: "Failed to fetch products" });
    }
});

/* ADMIN: UPDATE PRODUCT */
app.put("/inventory/products/:id", authenticate, authorize("ADMIN"), async (req, res) => {
    try {
        const response = await axios.put(
            `${INVENTORY_SERVICE}/products/${req.params.id}`,
            req.body, { httpAgent }
        );
        res.json(response.data);
    } catch (err) {
        console.error("Update product failed:", err.message);
        res.status(500).json({ message: "Failed to update product" });
    }
});

/* ADMIN: DELETE PRODUCT */
app.delete("/inventory/products/:id", authenticate, authorize("ADMIN"), async (req, res) => {
    try {
        const response = await axios.delete(
            `${INVENTORY_SERVICE}/products/${req.params.id}`, { httpAgent }
        );
        res.json(response.data);
    } catch (err) {
        console.error("Delete product failed:", err.message);
        res.status(500).json({ message: "Failed to delete product" });
    }
});

/*  ADMIN - Get All Orders */
/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Get all orders (admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all orders
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin access required
 */
app.get("/orders", authenticate, authorize("ADMIN"), async (req, res) => {
    try {
        const response = await axios.get(`${ORDER_SERVICE}/orders`, { httpAgent });
        res.json(response.data);
    } catch (err) {
        console.error("Fetch orders failed:", err?.message || err);
        if (err.response) {
            res.status(err.response.status).json(err.response.data);
        } else {
            res.status(503).json({ message: "Order service unreachable" });
        }
    }
});


/* USER - Get their own orders */
/**
 * @swagger
 * /my-orders:
 *   get:
 *     summary: Get current customer's order history
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of customer's orders
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – user not authorized
 */
app.get("/my-orders", authenticate, authorize("USER"), async (req, res) => {
    try {
        const userId = req.user.id;

        if (!userId) {
            return res.status(401).json({ message: "User ID not found in token" });
        }

        const response = await axios.get(`${ORDER_SERVICE}/my-orders?userId=${userId}`, { httpAgent });
        res.json(response.data);
    } catch (err) {
        console.error("Fetch my-orders failed:", err?.message || err);
        if (err.response) {
            res.status(err.response.status).json(err.response.data);
        } else {
            res.status(503).json({ message: "Order service unreachable" });
        }
    }
});

/* ADMIN - Update Order Status */
/**
 * @swagger
 * /orders/{id}:
 *   put:
 *     summary: Update order status (admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, Shipped, Delivered, Cancelled]
 *     responses:
 *       200:
 *         description: Order status updated
 *       400:
 *         description: Invalid status value
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
app.put("/orders/:id", authenticate, authorize("ADMIN"), async (req, res) => {
    const { status } = req.body;


    if (!status || !["Pending", "Shipped", "Delivered", "Cancelled"].includes(status)) {
        return res.status(400).json({ message: "Invalid status value" });
    }

    try {
        const response = await axios.put(
            `${ORDER_SERVICE}/orders/${req.params.id}`,
            { status }, { httpAgent }
        );
        res.json(response.data);
    } catch (err) {
        console.error("Update order status failed:", err?.message || err);
        if (err.response) {
            res.status(err.response.status).json(err.response.data);
        } else {
            res.status(503).json({ message: "Order service unreachable" });
        }
    }
});


/* ADMIN - Delete Order */
app.delete("/orders/:id", authenticate, authorize("ADMIN"), async (req, res) => {
    try {
        const response = await axios.delete(
            `${ORDER_SERVICE}/orders/${req.params.id}`,
            { httpAgent }
        );
        res.json(response.data);
    } catch (err) {
        console.error("Delete order failed:", err?.message || err);
        if (err.response) {
            res.status(err.response.status).json(err.response.data);
        } else {
            res.status(503).json({ message: "Order service unreachable" });
        }
    }
});

/*  HEALTH  */
app.get("/health", (req, res) => {
    res.json({
        status: "UP",
        service: "api-gateway",
        timestamp: new Date().toISOString()
    });
});

app.listen(3000, () => {
    console.log("API Gateway running on port 3000");
});
