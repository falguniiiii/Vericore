const reviewService = require("../services/review.service");
const { MAX_CODE_LENGTH } = require("../config");

module.exports.getReview = async (req, res) => {
    try {
        const { code } = req.body || {};

        if (typeof code !== "string" || code.trim().length === 0) {
            return res.status(400).type("text/plain").send(
                "Please provide valid, non-empty code for review."
            );
        }

        if (code.length > MAX_CODE_LENGTH) {
            return res.status(413).type("text/plain").send(
                "Code is too long. Please submit at most " +
                `${MAX_CODE_LENGTH.toLocaleString("en-US")} characters.`
            );
        }

        const response = await reviewService(code);

        return res.status(200).json(response);

    } catch (error) {
        console.error("Code review generation failed:", error);

        return res.status(502).type("text/plain").send(
            "Unable to generate a code review right now. Please try again."
        );
    }
};
