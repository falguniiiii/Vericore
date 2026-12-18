const express = require("express");
const { rateLimit } = require("express-rate-limit");
const aiController = require("../controllers/ai.controller");

const router = express.Router();

const reviewLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: "Too many review requests. Please try again in 15 minutes."
});

router.post("/get-review", reviewLimiter, aiController.getReview);

module.exports = router;
