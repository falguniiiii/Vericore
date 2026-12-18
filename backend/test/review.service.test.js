process.env.GOOGLE_GEMINI_KEY ||= "test-key-not-used";

const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    createReviewService
} = require("../src/services/review.service");

const {
    analyzeCode
} = require("../src/services/static-analysis.service");

const sampleCode = `
function canAccessDocument(user, document) {
    if (user.id = document.ownerId) {
        return true;
    }

    return user.role === "admin";
}
`;

test("returns AI review and deterministic findings separately", async () => {
    const reviewService = createReviewService({
        generateAIReview: async () =>
            "## AI Review Summary\nPotential access-control bug.",
        runStaticAnalysis: analyzeCode,
        logger: { error: () => {} }
    });

    const result = await reviewService(sampleCode);

    assert.equal(result.aiReview.status, "completed");
    assert.ok(result.aiReview.content.includes("AI Review Summary"));

    assert.equal(result.staticAnalysis.status, "completed");
    assert.equal(result.staticAnalysis.findings.length, 1);
    assert.equal(result.staticAnalysis.findings[0].ruleId, "VERI001");
    assert.equal(
        result.staticAnalysis.findings[0].evidence,
        "user.id = document.ownerId"
    );
});

test("preserves static findings when Gemini fails", async () => {
    const reviewService = createReviewService({
        generateAIReview: async () => {
            throw new Error("Simulated Gemini failure");
        },
        runStaticAnalysis: analyzeCode,
        logger: { error: () => {} }
    });

    const result = await reviewService(sampleCode);

    assert.equal(result.aiReview.status, "unavailable");
    assert.equal(result.staticAnalysis.status, "completed");
    assert.equal(result.staticAnalysis.findings.length, 1);
    assert.equal(result.staticAnalysis.findings[0].ruleId, "VERI001");

    assert.ok(
        !JSON.stringify(result).includes("Simulated Gemini failure")
    );
});

test("returns a clean static-analysis result when no rule matches", async () => {
    const reviewService = createReviewService({
        generateAIReview: async () => "## AI Review Summary\nCode looks good.",
        runStaticAnalysis: analyzeCode,
        logger: { error: () => {} }
    });

    const result = await reviewService(
        "function add(a, b) { return a + b; }"
    );

    assert.equal(result.aiReview.status, "completed");
    assert.equal(result.staticAnalysis.status, "completed");
    assert.equal(result.staticAnalysis.findings.length, 0);
    assert.ok(result.aiReview.content.includes("Code looks good."));
});

test("reports parser errors in the structured static-analysis result", async () => {
    const reviewService = createReviewService({
        generateAIReview: async () => "AI review completed.",
        runStaticAnalysis: analyzeCode,
        logger: { error: () => {} }
    });

    const result = await reviewService("function broken( {");

    assert.equal(result.staticAnalysis.status, "parse_error");
    assert.ok(result.staticAnalysis.parseError);
    assert.equal(result.staticAnalysis.findings.length, 0);
});
