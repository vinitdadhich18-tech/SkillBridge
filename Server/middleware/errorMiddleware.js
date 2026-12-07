const fs = require("fs");
const multer = require("multer");

/**
 * 404 Not Found handler for unmatched routes.
 */
const notFoundHandler = (req, res) => {
    return res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`
    });
};

/**
 * Centralized Express error-handling middleware.
 * Normalizes Multer, malformed JSON, Mongoose CastError, duplicate-key,
 * and unexpected errors into safe JSON responses.
 */
const errorHandler = (err, req, res, next) => {
    // Clean up any temporary uploaded file if an error occurred mid-request
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
        try {
            fs.unlinkSync(req.file.path);
        } catch {
            // Ignore cleanup failure
        }
    }

    // 1. Multer upload errors (file size, unexpected field, etc.)
    if (err instanceof multer.MulterError || err.name === "MulterError") {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "Uploaded file exceeds the maximum allowed size"
            });
        }

        if (err.code === "LIMIT_UNEXPECTED_FILE") {
            return res.status(400).json({
                success: false,
                message: "Unexpected upload field name"
            });
        }

        return res.status(400).json({
            success: false,
            message: err.message || "File upload error"
        });
    }

    // 2. Malformed JSON payload from express.json()
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload"
        });
    }

    // 3. Mongoose CastError (invalid ObjectId or type cast)
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: `Invalid ${err.path || "resource"} ID`
        });
    }

    // 4. MongoDB duplicate-key error (E11000)
    if (err.code === 11000) {
        const keyPattern = err.keyPattern || {};
        const fields = Object.keys(keyPattern);

        if (fields.includes("email")) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        if (fields.includes("job") && fields.includes("applicant")) {
            return res.status(409).json({
                success: false,
                message: "You have already applied for this job"
            });
        }

        return res.status(409).json({
            success: false,
            message: "Duplicate resource conflict"
        });
    }

    // 5. Explicit client errors (e.g., Multer fileFilter errors with statusCode 400)
    const statusCode = err.statusCode || err.status || 500;
    if (statusCode >= 400 && statusCode < 500) {
        return res.status(statusCode).json({
            success: false,
            message: err.message || "Bad Request"
        });
    }

    // 6. Unexpected internal errors — never leak stack traces or internals
    if (process.env.NODE_ENV !== "test") {
        console.error(err);
    }

    return res.status(500).json({
        success: false,
        message: "Internal Server Error"
    });
};

module.exports = {
    notFoundHandler,
    errorHandler
};
