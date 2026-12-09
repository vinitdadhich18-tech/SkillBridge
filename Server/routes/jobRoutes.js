const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
    createJob,
    getAllJobs,
    getMyJobs,
    getJobById,
    getRecommendedJobs,
    updateJob,
    deleteJob
} = require("../controllers/jobController");


// Recruiter only
router.post(
    "/",
    authMiddleware,
    roleMiddleware("recruiter"),
    createJob
);

// Public routes
router.get("/", getAllJobs);

router.get(
    "/mine",
    authMiddleware,
    roleMiddleware("recruiter"),
    getMyJobs
);

router.get(
    "/recommended",
    authMiddleware,
    roleMiddleware("student"),
    getRecommendedJobs
);

router.get("/:id", getJobById);

// Recruiter only
router.put(
    "/:id",
    authMiddleware,
    roleMiddleware("recruiter"),
    updateJob
);

router.delete(
    "/:id",
    authMiddleware,
    roleMiddleware("recruiter"),
    deleteJob
);

module.exports = router;