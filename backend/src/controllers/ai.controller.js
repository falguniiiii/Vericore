const reviewService = require("../services/review.service");

module.exports.getReview = async (req, res) => {
    try {
        const { code } = req.body || {};

        if (typeof code !== "string" || code.trim().length === 0) {
            return res.status(400).send(
                "Please provide valid, non-empty code for review."
            );
        }

        const response = await reviewService(code);

        return res.status(200).json(response);

    } catch (error) {
        console.error("Code review generation failed:", error);

        return res.status(502).send(
            "Unable to generate a code review right now. Please try again."
        );
    }
};
