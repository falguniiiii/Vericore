process.env.GOOGLE_GEMINI_KEY ||= "test-key-not-used";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { MAX_CODE_LENGTH } = require("../src/config");

const FRONTEND_ORIGIN = "https://vericore.vercel.app";
const silentLogger = { warn: () => {}, error: () => {} };

let server;
let baseUrl;

test.before(async () => {
    const app = createApp(
        {
            NODE_ENV: "production",
            CORS_ORIGIN: FRONTEND_ORIGIN,
            TRUST_PROXY: "1"
        },
        silentLogger
    );

    await new Promise((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
    if (!server) return;

    await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
    });
});

// Each test uses its own X-Forwarded-For address (the test app trusts one
// proxy), so the shared in-memory rate limiter never mixes their counts.
function postReview(body, clientIp, headers = {}) {
    return fetch(`${baseUrl}/ai/get-review`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Forwarded-For": clientIp,
            ...headers
        },
        body: typeof body === "string" ? body : JSON.stringify(body)
    });
}

test("does not send an X-Powered-By header", async () => {
    const response = await fetch(`${baseUrl}/`);

    assert.equal(response.headers.get("x-powered-by"), null);
});

test("rejects code longer than the maximum with HTTP 413", async () => {
    const response = await postReview(
        { code: "a".repeat(MAX_CODE_LENGTH + 1) },
        "10.0.0.1"
    );

    assert.equal(response.status, 413);
    assert.match(await response.text(), /too long/i);
});

test("rejects a request body above the JSON size limit with HTTP 413", async () => {
    const response = await postReview(
        { code: "a".repeat(300 * 1024) },
        "10.0.0.2"
    );

    assert.equal(response.status, 413);
    assert.match(await response.text(), /too large/i);
});

test("returns a plain-text 400 for malformed JSON", async () => {
    const response = await postReview("{bad json", "10.0.0.3");

    assert.equal(response.status, 400);
    assert.match(response.headers.get("content-type") || "", /text\/plain/);
    assert.equal(await response.text(), "The request body must be valid JSON.");
});

test("CORS header is sent only for the configured frontend origin", async () => {
    const allowed = await fetch(`${baseUrl}/`, {
        headers: { Origin: FRONTEND_ORIGIN }
    });
    const blocked = await fetch(`${baseUrl}/`, {
        headers: { Origin: "https://evil.example" }
    });

    assert.equal(
        allowed.headers.get("access-control-allow-origin"),
        FRONTEND_ORIGIN
    );
    assert.equal(blocked.headers.get("access-control-allow-origin"), null);
});

test("CORS preflight succeeds for the configured frontend origin", async () => {
    const response = await fetch(`${baseUrl}/ai/get-review`, {
        method: "OPTIONS",
        headers: {
            Origin: FRONTEND_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type"
        }
    });

    assert.equal(response.status, 204);
    assert.equal(
        response.headers.get("access-control-allow-origin"),
        FRONTEND_ORIGIN
    );
});

test("rate limits each client IP separately behind one trusted proxy", async () => {
    const clientA = "10.0.1.1";
    const clientB = "10.0.1.2";

    // The limit is 10 requests per window. Empty bodies are rejected with
    // 400 before any Gemini call, but they still count towards the limit.
    for (let i = 0; i < 10; i += 1) {
        const response = await postReview({}, clientA);
        assert.equal(response.status, 400, `request ${i + 1} should reach validation`);
    }

    const limited = await postReview({}, clientA);
    assert.equal(limited.status, 429);

    const otherClient = await postReview({}, clientB);
    assert.equal(otherClient.status, 400, "another client is not affected");
});
