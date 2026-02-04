const express = require("express");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET_KEY = "secret";


const users = [
    { id: 1, username: "admin", password: "password", role: "ADMIN" },
    { id: 2, username: "customer", password: "password", role: "USER" },
    { id: 3, username: "user1", password: "password", role: "USER" }
];

/* Login endpoint */
app.post("/login", (req, res) => {
    const { username, password } = req.body;

    const user = users.find(
        u => u.username === username && u.password === password
    );

    if (!user) {

        console.warn(JSON.stringify({
            service: "auth-service",
            level: "WARN",
            message: "Failed login attempt",
            username
        }));



        return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
        {
            id: user.id,
            username: user.username,
            role: user.role
        },
        SECRET_KEY,
        { expiresIn: "1h" }
    );

    console.log(JSON.stringify({
        service: "auth-service",
        level: "INFO",
        message: "User authenticated",
        username: user.username,
        role: user.role
    }));


    res.json({
        message: "Login successful",
        token
    });
});


/*  HEALTH CHECK  */
app.get("/health", (req, res) => {
    res.json({
        status: "UP",
        service: "auth-service",
        timestamp: new Date().toISOString()
    });
});


app.listen(3003, () => {
    console.log("Auth Service running on port 3004");
});
