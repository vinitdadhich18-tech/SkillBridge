const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const UPLOAD_DIR = process.env.UPLOAD_TEMP_DIR
    ? path.resolve(process.env.UPLOAD_TEMP_DIR)
    : path.resolve(__dirname, "..", "uploads");

const MIME_EXTENSIONS = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png"
};

// Storage Configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        try {
            fs.mkdirSync(UPLOAD_DIR, { recursive: true });
            cb(null, UPLOAD_DIR);
        } catch (error) {
            cb(error);
        }
    },

    filename: function (req, file, cb) {
        const extFromMime = MIME_EXTENSIONS[file.mimetype];
        const rawExt = path.extname(path.basename(file.originalname || "")).toLowerCase();
        const safeExt = extFromMime || (rawExt.match(/^\.[a-z0-9]+$/) ? rawExt : "");
        cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`);
    }
});

// Resume Upload (PDF only)
const resumeUpload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            const error = new Error("Only PDF files are allowed!");
            error.statusCode = 400;
            cb(error, false);
        }
    },

    limits: {
        fileSize: 2 * 1024 * 1024 // 2 MB
    }
});

// Profile Picture Upload (Images only)
const profileUpload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/jpg",
            "image/png"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            const error = new Error("Only JPG, JPEG and PNG images are allowed!");
            error.statusCode = 400;
            cb(error, false);
        }
    },

    limits: {
        fileSize: 5 * 1024 * 1024 // 5 MB
    }
});

module.exports = {
    resumeUpload,
    profileUpload
};
