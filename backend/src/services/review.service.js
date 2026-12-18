const aiService = require("./ai.service");
const { analyzeCode } = require("./static-analysis.service");

function createReviewService({
    generateAIReview = aiService,
    runStaticAnalysis = analyzeCode,
    logger = console
} = {}) {
    return async function generateReview(code) {
        const staticResult = runStaticAnalysis(code);

        const staticAnalysis = {
            status: staticResult.parseError ? "parse_error" : "completed",
            findings: staticResult.findings || [],
            parseError: staticResult.parseError || null
        };

        let aiReview;

        try {
            const content = await generateAIReview(code);

            if (typeof content !== "string" || !content.trim()) {
                throw new Error("AI service returned an empty review.");
            }

            aiReview = {
                status: "completed",
                content
            };
        } catch (error) {
            logger.error("Gemini review generation failed:", error);

            aiReview = {
                status: "unavailable",
                message:
                    "Gemini could not complete this review. " +
                    "The deterministic static-analysis results are still available. " +
                    "Please try again later."
            };
        }

        return {
            aiReview,
            staticAnalysis
        };
    };
}

const generateReview = createReviewService();

module.exports = generateReview;
module.exports.createReviewService = createReviewService;
