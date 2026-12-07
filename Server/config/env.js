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
    getAllowedOrigins
};
