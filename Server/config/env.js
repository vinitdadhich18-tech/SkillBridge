const net = require("net");

const REQUIRED_ENV_VARS = ["MONGO_URI", "JWT_SECRET"];

const CLOUDINARY_ENV_VARS = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET"
];

/**
 * Validates required startup environment variables without logging secret values.
 * Exits the process if mandatory configuration is missing.
 */
const validateStartupEnv = () => {
    const missingRequired = REQUIRED_ENV_VARS.filter(
        (key) => !process.env[key] || !String(process.env[key]).trim()
    );

    if (missingRequired.length > 0) {
        console.error(
            `Missing required environment variable(s): ${missingRequired.join(", ")}`
        );
        process.exit(1);
    }

    const missingCloudinary = CLOUDINARY_ENV_VARS.filter(
        (key) => !process.env[key] || !String(process.env[key]).trim()
    );

    if (missingCloudinary.length > 0) {
        console.warn(
            `Warning: Cloudinary upload configuration incomplete (${missingCloudinary.join(", ")}). File uploads will fail until configured.`
        );
    }

    if (!process.env.RECRUITER_SIGNUP_CODE || !String(process.env.RECRUITER_SIGNUP_CODE).trim()) {
        console.warn(
            "Warning: RECRUITER_SIGNUP_CODE is not set. Recruiter registration is disabled until configured."
        );
    }

    if (
        process.env.NODE_ENV === "production" &&
        !String(process.env.CORS_ORIGIN || process.env.CLIENT_URL || "").trim()
    ) {
        console.warn(
            "Warning: CORS_ORIGIN is not set in production. Cross-origin browser requests will be rejected."
        );
    }

    try {
        getTrustProxySetting();
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
};

const TRUST_PROXY_PRESETS = new Set(["loopback", "linklocal", "uniquelocal"]);

const isValidTrustProxyEntry = (entry) => {
    const lower = entry.toLowerCase();
    if (TRUST_PROXY_PRESETS.has(lower)) {
        return true;
    }

    if (entry.includes("/")) {
        const parts = entry.split("/");
        if (parts.length !== 2) {
            return false;
        }
        const [ip, prefix] = parts;
        if (!/^\d+$/.test(prefix)) {
            return false;
        }
        const prefixNum = parseInt(prefix, 10);
        const ipVersion = net.isIP(ip);
        if (ipVersion === 4) {
            return prefixNum <= 32;
        }
        if (ipVersion === 6) {
            return prefixNum <= 128;
        }
        return false;
    }

    return net.isIP(entry) !== 0;
};

/**
 * Resolves Express "trust proxy" setting from TRUST_PROXY environment variable.
 * Defaults to false so X-Forwarded-For headers are not trusted unless explicitly configured.
 */
const getTrustProxySetting = () => {
    const raw = String(process.env.TRUST_PROXY || "").trim();
    if (!raw || raw.toLowerCase() === "false") {
        return false;
    }
    if (raw.toLowerCase() === "true") {
        return true;
    }
    if (/^\d+$/.test(raw)) {
        return parseInt(raw, 10);
    }

    const entries = raw
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);

    if (entries.length > 0 && entries.every(isValidTrustProxyEntry)) {
        return entries
            .map((entry) =>
                TRUST_PROXY_PRESETS.has(entry.toLowerCase())
                    ? entry.toLowerCase()
                    : entry
            )
            .join(", ");
    }

    throw new Error(
        "Invalid TRUST_PROXY configuration. Expected true, false, a non-negative integer, loopback, linklocal, uniquelocal, or valid IP/CIDR values."
    );
};

/**
 * Returns the list of allowed CORS origins from environment configuration.
 * Supports comma-separated CORS_ORIGIN or CLIENT_URL, with local dev defaults
 * outside production.
 */
const getAllowedOrigins = () => {
    const rawOrigins = process.env.CORS_ORIGIN || process.env.CLIENT_URL || "";
    const configured = rawOrigins
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

    if (configured.length > 0) {
        return configured;
    }

    if (process.env.NODE_ENV === "production") {
        return [];
    }

    return [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ];
};

module.exports = {
    validateStartupEnv,
    getAllowedOrigins,
    getTrustProxySetting
};
