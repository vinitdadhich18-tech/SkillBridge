const rateLimit = require("express-rate-limit");

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_REQUESTS = 20;
const TEST_MAX_REQUESTS = 1000;

/**
 * Creates a rate limiter middleware for authentication endpoints.
 * Uses a high ceiling during automated tests unless overridden so existing
 * multi-request test suites are not throttled, while still enabling 429 tests.
 */
const createAuthRateLimiter = ({
    windowMs = DEFAULT_WINDOW_MS,
    max,
    message = "Too many authentication attempts. Please try again later."
} = {}) => {
    return rateLimit({
        windowMs,
        limit: () => {
            if (typeof max === "number") {
                return max;
            }
            if (process.env.NODE_ENV === "test") {
                const override = Number(process.env.TEST_AUTH_RATE_LIMIT_MAX);
                return Number.isFinite(override) && override > 0
                    ? override
                    : TEST_MAX_REQUESTS;
            }
            return DEFAULT_MAX_REQUESTS;
        },
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => {
            return res.status(429).json({
                success: false,
                message
            });
        }
    });
};

const authRateLimiter = createAuthRateLimiter();

module.exports = {
    createAuthRateLimiter,
    authRateLimiter
};
