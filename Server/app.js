const express = require("express");
const cors = require("cors");

const jobRoutes = require("./routes/jobRoutes");
const authRoutes = require("./routes/authRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const { getAllowedOrigins } = require("./config/env");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests without an Origin header (e.g., curl, mobile, server-to-server, tests)
            if (!origin) {
                return callback(null, true);
            }

            const allowedOrigins = getAllowedOrigins();
            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(null, false);
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"]
    })
);

app.use(express.json());

app.use("/api/auth", authRoutes);

app.use("/api/jobs", jobRoutes);

app.use("/api/applications", applicationRoutes);

app.get("/", (req, res) => {
    res.send("Welcome to SkillBridge API 🚀");
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
