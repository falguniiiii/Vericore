const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    DEV_ORIGINS,
    parseOrigins,
    getCorsOptions,
    getTrustProxy
} = require("../src/config");

const silentLogger = { warn: () => {}, error: () => {} };

function isOriginAllowed(options, origin) {
    let allowed;
    options.origin(origin, (error, result) => {
        assert.equal(error, null);
        allowed = result;
    });
    return allowed;
}

test("parseOrigins normalises entries and skips invalid ones", () => {
    const origins = parseOrigins(
        " https://app.vercel.app/ , http://localhost:5173,*,not-a-url,ftp://x.test ",
        silentLogger
    );

    assert.deepEqual(origins, [
        "https://app.vercel.app",
        "http://localhost:5173"
    ]);
});

test("parseOrigins returns an empty list for missing values", () => {
    assert.deepEqual(parseOrigins(undefined, silentLogger), []);
    assert.deepEqual(parseOrigins("", silentLogger), []);
});

test("CORS allows only the configured origin", () => {
    const options = getCorsOptions(
        { CORS_ORIGIN: "https://vericore.vercel.app", NODE_ENV: "production" },
        silentLogger
    );

    assert.equal(isOriginAllowed(options, "https://vericore.vercel.app"), true);
    assert.equal(isOriginAllowed(options, "https://evil.example"), false);
    assert.equal(isOriginAllowed(options, "http://localhost:5173"), false);
});

test("CORS allows requests that have no Origin header", () => {
    const options = getCorsOptions(
        { CORS_ORIGIN: "https://vericore.vercel.app", NODE_ENV: "production" },
        silentLogger
    );

    assert.equal(isOriginAllowed(options, undefined), true);
});

test("CORS fails closed in production when CORS_ORIGIN is missing", () => {
    const warnings = [];
    const options = getCorsOptions(
        { NODE_ENV: "production" },
        { warn: (message) => warnings.push(message), error: () => {} }
    );

    assert.equal(isOriginAllowed(options, "https://vericore.vercel.app"), false);
    assert.equal(isOriginAllowed(options, "http://localhost:5173"), false);
    assert.equal(warnings.length, 1);
});

test("CORS rejects a wildcard CORS_ORIGIN in production", () => {
    const options = getCorsOptions(
        { CORS_ORIGIN: "*", NODE_ENV: "production" },
        silentLogger
    );

    assert.equal(isOriginAllowed(options, "https://evil.example"), false);
});

test("CORS defaults to the local Vite origins outside production", () => {
    const options = getCorsOptions({}, silentLogger);

    for (const origin of DEV_ORIGINS) {
        assert.equal(isOriginAllowed(options, origin), true);
    }

    assert.equal(isOriginAllowed(options, "https://evil.example"), false);
});

test("trust proxy is off by default", () => {
    assert.equal(getTrustProxy({}, silentLogger), false);
    assert.equal(getTrustProxy({ TRUST_PROXY: "" }, silentLogger), false);
    assert.equal(getTrustProxy({ TRUST_PROXY: "0" }, silentLogger), false);
});

test("trust proxy accepts a whole number of proxies", () => {
    assert.equal(getTrustProxy({ TRUST_PROXY: "1" }, silentLogger), 1);
    assert.equal(getTrustProxy({ TRUST_PROXY: " 2 " }, silentLogger), 2);
});

test("trust proxy ignores permissive or invalid values", () => {
    for (const value of ["true", "*", "loopback", "-1", "1.5"]) {
        assert.equal(
            getTrustProxy({ TRUST_PROXY: value }, silentLogger),
            false,
            `"${value}" should not enable trust proxy`
        );
    }
});
