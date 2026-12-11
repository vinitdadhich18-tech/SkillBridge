const { after, describe, it } = require("node:test");
const assert = require("node:assert");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const request = require("supertest");

// Ensure test environment variables are set before loading app
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-key-skillbridge";
process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
process.env.CLOUDINARY_API_KEY = "test-key";
process.env.CLOUDINARY_API_SECRET = "test-secret";

const fs = require("fs");
const os = require("os");
const TEST_UPLOAD_DIR = path.join(os.tmpdir(), `skillbridge-app-test-${process.pid}`);
process.env.UPLOAD_TEMP_DIR = TEST_UPLOAD_DIR;

const app = require("../app");
const serverDir = path.resolve(__dirname, "..");

describe("BE-01A: Baseline Express App & Test Infrastructure", () => {
    describe("Module Isolation", () => {
        it("1. Importing app.js does not call app.listen() or create a listening HTTP server", () => {
            const childScript = `
                const assert = require("node:assert");
                const http = require("node:http");
                const net = require("node:net");
                const express = require("express");

                let listenCalled = false;
                const origExpressListen = express.application.listen;
                express.application.listen = function(...args) {
                    listenCalled = true;
                    return origExpressListen.apply(this, args);
                };

                let httpListenCalled = false;
                const origHttpListen = http.Server.prototype.listen;
                http.Server.prototype.listen = function(...args) {
                    httpListenCalled = true;
                    return origHttpListen.apply(this, args);
                };

                const app = require("./app");

                assert.strictEqual(typeof app, "function", "Imported app should be an Express function");
                assert.strictEqual(listenCalled, false, "express.application.listen was unexpectedly called");
                assert.strictEqual(httpListenCalled, false, "http.Server.prototype.listen was unexpectedly called");

                const listeningHandles = process._getActiveHandles().filter(
                    h => h && (h.listening || h instanceof net.Server)
                );
                assert.strictEqual(listeningHandles.length, 0, "Active listening server handle detected");
            `;

            execFileSync(process.execPath, ["-e", childScript], {
                cwd: serverDir,
                encoding: "utf8",
                stdio: ["pipe", "pipe", "pipe"]
            });
        });

        it("2. Importing app.js does not initiate a database connection or invoke connectDB()", () => {
            const childScript = `
                const assert = require("node:assert");
                const mongoose = require("mongoose");

                let connectCalled = false;
                const origConnect = mongoose.connect;
                mongoose.connect = function(...args) {
                    connectCalled = true;
                    return origConnect.apply(this, args);
                };

                let createConnectionCalled = false;
                const origCreateConnection = mongoose.createConnection;
                mongoose.createConnection = function(...args) {
                    createConnectionCalled = true;
                    return origCreateConnection.apply(this, args);
                };

                require("./app");

                assert.strictEqual(connectCalled, false, "mongoose.connect was unexpectedly called on import");
                assert.strictEqual(createConnectionCalled, false, "mongoose.createConnection was unexpectedly called on import");
                assert.strictEqual(mongoose.connection.readyState, 0, "mongoose connection should be disconnected (state 0)");

                const dbModulePath = require.resolve("./config/db");
                assert.strictEqual(require.cache[dbModulePath], undefined, "./config/db should not be loaded on app.js import");
            `;

            execFileSync(process.execPath, ["-e", childScript], {
                cwd: serverDir,
                encoding: "utf8",
                stdio: ["pipe", "pipe", "pipe"]
            });
        });
    });

    it("3. GET / returns the existing welcome response", async () => {
        const res = await request(app).get("/");
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.text, "Welcome to SkillBridge API 🚀");
    });

    describe("4. Existing API routes are mounted and return expected unauthenticated responses", () => {
        describe("Auth routes (/api/auth)", () => {
            it("GET /api/auth/profile returns 401 when unauthenticated", async () => {
                const res = await request(app).get("/api/auth/profile");
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("PUT /api/auth/profile returns 401 when unauthenticated", async () => {
                const res = await request(app).put("/api/auth/profile").send({});
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("PUT /api/auth/upload-resume returns 401 when unauthenticated", async () => {
                const res = await request(app).put("/api/auth/upload-resume");
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("PUT /api/auth/upload-profile-picture returns 401 when unauthenticated", async () => {
                const res = await request(app).put("/api/auth/upload-profile-picture");
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("POST /api/auth/signup returns 400 validation error without body", async () => {
                const res = await request(app).post("/api/auth/signup").send({});
                assert.strictEqual(res.status, 400);
                assert.strictEqual(res.body.success, false);
                assert.ok(typeof res.body.message === "string");
            });

            it("POST /api/auth/login returns 400 validation error without body", async () => {
                const res = await request(app).post("/api/auth/login").send({});
                assert.strictEqual(res.status, 400);
                assert.strictEqual(res.body.success, false);
                assert.ok(typeof res.body.message === "string");
            });
        });

        describe("Job routes (/api/jobs)", () => {
            it("POST /api/jobs returns 401 when unauthenticated", async () => {
                const res = await request(app).post("/api/jobs").send({});
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("GET /api/jobs/recommended returns 401 when unauthenticated", async () => {
                const res = await request(app).get("/api/jobs/recommended");
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("PUT /api/jobs/:id returns 401 when unauthenticated", async () => {
                const res = await request(app).put("/api/jobs/507f1f77bcf86cd799439011").send({});
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("DELETE /api/jobs/:id returns 401 when unauthenticated", async () => {
                const res = await request(app).delete("/api/jobs/507f1f77bcf86cd799439011");
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });
        });

        describe("Application routes (/api/applications)", () => {
            it("POST /api/applications/job/:jobId returns 401 when unauthenticated", async () => {
                const res = await request(app).post("/api/applications/job/507f1f77bcf86cd799439011").send({});
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("GET /api/applications/my returns 401 when unauthenticated", async () => {
                const res = await request(app).get("/api/applications/my");
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("GET /api/applications/job/:jobId returns 401 when unauthenticated", async () => {
                const res = await request(app).get("/api/applications/job/507f1f77bcf86cd799439011");
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });

            it("PUT /api/applications/:id/status returns 401 when unauthenticated", async () => {
                const res = await request(app).put("/api/applications/507f1f77bcf86cd799439011/status").send({});
                assert.strictEqual(res.status, 401);
                assert.deepStrictEqual(res.body, {
                    success: false,
                    message: "Access Denied. No token provided."
                });
            });
        });
    });
});

describe("BE-02A: Global Middleware, CORS & Error Handling", () => {
    const jwt = require("jsonwebtoken");
    const mongoose = require("mongoose");

    after(() => {
        fs.rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
    });

    it("1. Unknown route returns structured JSON 404", async () => {
        const res = await request(app).get("/api/nonexistent-route");
        assert.strictEqual(res.status, 404);
        assert.strictEqual(res.headers["content-type"].includes("application/json"), true);
        assert.strictEqual(res.body.success, false);
        assert.ok(typeof res.body.message === "string" && res.body.message.length > 0);
    });

    it("2. Malformed JSON returns structured JSON 400", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .set("Content-Type", "application/json")
            .send('{"email": "broken@example.com",');

        assert.strictEqual(res.status, 400);
        assert.strictEqual(res.headers["content-type"].includes("application/json"), true);
        assert.deepStrictEqual(res.body, {
            success: false,
            message: "Invalid JSON payload"
        });
    });

    it("3. CORS headers are returned for an allowed origin and omitted for disallowed origin", async () => {
        const prevCorsOrigin = process.env.CORS_ORIGIN;
        process.env.CORS_ORIGIN = "https://skillbridge.example.com";

        try {
            const allowedRes = await request(app)
                .get("/")
                .set("Origin", "https://skillbridge.example.com");

            assert.strictEqual(allowedRes.status, 200);
            assert.strictEqual(
                allowedRes.headers["access-control-allow-origin"],
                "https://skillbridge.example.com"
            );
            assert.strictEqual(allowedRes.headers["access-control-allow-credentials"], "true");

            const disallowedRes = await request(app)
                .get("/")
                .set("Origin", "https://evil.example.com");

            assert.strictEqual(disallowedRes.status, 200);
            assert.strictEqual(disallowedRes.headers["access-control-allow-origin"], undefined);
        } finally {
            if (prevCorsOrigin === undefined) {
                delete process.env.CORS_ORIGIN;
            } else {
                process.env.CORS_ORIGIN = prevCorsOrigin;
            }
        }
    });

    it("4. CORS preflight OPTIONS request succeeds with expected headers", async () => {
        const prevCorsOrigin = process.env.CORS_ORIGIN;
        process.env.CORS_ORIGIN = "http://localhost:5173";

        try {
            const res = await request(app)
                .options("/api/jobs")
                .set("Origin", "http://localhost:5173")
                .set("Access-Control-Request-Method", "POST")
                .set("Access-Control-Request-Headers", "Authorization, Content-Type");

            assert.strictEqual(res.status, 204);
            assert.strictEqual(res.headers["access-control-allow-origin"], "http://localhost:5173");
            assert.ok(res.headers["access-control-allow-methods"].includes("POST"));
            assert.ok(res.headers["access-control-allow-headers"].includes("Authorization"));
        } finally {
            if (prevCorsOrigin === undefined) {
                delete process.env.CORS_ORIGIN;
            } else {
                process.env.CORS_ORIGIN = prevCorsOrigin;
            }
        }
    });

    it("5. Multer file-filter, unexpected-field, and file-size errors return structured JSON 400", async () => {
        const token = jwt.sign(
            { id: new mongoose.Types.ObjectId().toString() },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        // Wrong file type on profile picture upload (non-image)
        const wrongTypeRes = await request(app)
            .put("/api/auth/upload-profile-picture")
            .set("Authorization", `Bearer ${token}`)
            .attach("profilePicture", Buffer.from("not an image"), {
                filename: "avatar.txt",
                contentType: "text/plain"
            });

        assert.strictEqual(wrongTypeRes.status, 400);
        assert.strictEqual(wrongTypeRes.headers["content-type"].includes("application/json"), true);
        assert.deepStrictEqual(wrongTypeRes.body, {
            success: false,
            message: "Only JPG, JPEG and PNG images are allowed!"
        });

        // Unexpected field name
        const wrongFieldRes = await request(app)
            .put("/api/auth/upload-profile-picture")
            .set("Authorization", `Bearer ${token}`)
            .attach("wrongField", Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
                filename: "avatar.png",
                contentType: "image/png"
            });

        assert.strictEqual(wrongFieldRes.status, 400);
        assert.deepStrictEqual(wrongFieldRes.body, {
            success: false,
            message: "Unexpected upload field name"
        });

        // Exceeds 5 MB profile picture limit
        const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1, 0xff);
        const tooLargeRes = await request(app)
            .put("/api/auth/upload-profile-picture")
            .set("Authorization", `Bearer ${token}`)
            .attach("profilePicture", oversizedBuffer, {
                filename: "huge.jpg",
                contentType: "image/jpeg"
            });

        assert.strictEqual(tooLargeRes.status, 400);
        assert.deepStrictEqual(tooLargeRes.body, {
            success: false,
            message: "Uploaded file exceeds the maximum allowed size"
        });
    });

    it("6. Helmet security headers are applied to responses", async () => {
        const res = await request(app).get("/");
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.headers["x-content-type-options"], "nosniff");
        assert.strictEqual(res.headers["x-frame-options"], "SAMEORIGIN");
        assert.strictEqual(res.headers["cross-origin-resource-policy"], "cross-origin");
    });

    it("7. Auth rate limiter returns HTTP 429 JSON when limit is exceeded", async () => {
        const express = require("express");
        const { createAuthRateLimiter } = require("../middleware/rateLimitMiddleware");

        const rateLimitedApp = express();
        rateLimitedApp.post(
            "/test-login",
            createAuthRateLimiter({ windowMs: 60 * 1000, max: 2 }),
            (req, res) => res.status(200).json({ success: true })
        );

        const first = await request(rateLimitedApp).post("/test-login");
        const second = await request(rateLimitedApp).post("/test-login");
        const third = await request(rateLimitedApp).post("/test-login");

        assert.strictEqual(first.status, 200);
        assert.strictEqual(second.status, 200);
        assert.strictEqual(third.status, 429);
        assert.strictEqual(third.body.success, false);
        assert.strictEqual(
            third.body.message,
            "Too many authentication attempts. Please try again later."
        );
    });

    it("8. GET /api/health returns minimal JSON 200 ok status", async () => {
        const res = await request(app).get("/api/health");
        assert.strictEqual(res.status, 200);
        assert.deepStrictEqual(res.body, {
            success: true,
            status: "ok"
        });
    });

    it("9. getTrustProxySetting parses TRUST_PROXY safely with false default", () => {
        const { getTrustProxySetting } = require("../config/env");
        const prev = process.env.TRUST_PROXY;
        try {
            delete process.env.TRUST_PROXY;
            assert.strictEqual(getTrustProxySetting(), false);

            process.env.TRUST_PROXY = "1";
            assert.strictEqual(getTrustProxySetting(), 1);

            process.env.TRUST_PROXY = "true";
            assert.strictEqual(getTrustProxySetting(), true);

            process.env.TRUST_PROXY = "false";
            assert.strictEqual(getTrustProxySetting(), false);

            process.env.TRUST_PROXY = "loopback";
            assert.strictEqual(getTrustProxySetting(), "loopback");

            process.env.TRUST_PROXY = "linklocal";
            assert.strictEqual(getTrustProxySetting(), "linklocal");

            process.env.TRUST_PROXY = "uniquelocal";
            assert.strictEqual(getTrustProxySetting(), "uniquelocal");

            process.env.TRUST_PROXY = "127.0.0.1";
            assert.strictEqual(getTrustProxySetting(), "127.0.0.1");

            process.env.TRUST_PROXY = "10.0.0.0/8, ::1/128";
            assert.strictEqual(getTrustProxySetting(), "10.0.0.0/8, ::1/128");

            for (const invalid of ["-1", "invalid-proxy", "999.999.999.999", "10.0.0.0/33", "::1/129"]) {
                process.env.TRUST_PROXY = invalid;
                assert.throws(
                    () => getTrustProxySetting(),
                    /Invalid TRUST_PROXY configuration/
                );
            }
        } finally {
            if (prev === undefined) {
                delete process.env.TRUST_PROXY;
            } else {
                process.env.TRUST_PROXY = prev;
            }
        }
    });
});
