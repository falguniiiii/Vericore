// Shared limits. The frontend keeps a matching MAX_CODE_LENGTH in
// frontend/src/config.js - update both files together.
const MAX_CODE_LENGTH = 20000; // characters of submitted JavaScript

// Worst case, a 20,000-character string can grow to about 120 KB once it is
// JSON-escaped (for example, control characters become \u00XX), so the body
// limit sits comfortably above that.
const JSON_BODY_LIMIT = "200kb";

// Origins allowed during local development when CORS_ORIGIN is not set.
const DEV_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173"
];

// Turns "https://app.vercel.app/, http://localhost:5173" into a clean list of
// origins. Wildcards and anything that is not an http(s) origin are skipped.
function parseOrigins(value, logger = console) {
    if (typeof value !== "string") return [];

    const origins = [];

    for (const entry of value.split(",")) {
        const trimmed = entry.trim();
        if (!trimmed) continue;

        try {
            const url = new URL(trimmed);

            if (url.protocol !== "http:" && url.protocol !== "https:") {
                throw new Error("unsupported protocol");
            }

            origins.push(url.origin);
        } catch {
            logger.warn(
                `Ignoring invalid CORS_ORIGIN entry "${trimmed}". ` +
                "Use full origins such as https://your-app.vercel.app."
            );
        }
    }

    return origins;
}

function getCorsOptions(env = process.env, logger = console) {
    const configured = parseOrigins(env.CORS_ORIGIN, logger);
    let allowedOrigins;

    if (configured.length > 0) {
        allowedOrigins = configured;
    } else if (env.NODE_ENV === "production") {
        // Fail closed: browsers on other origins are blocked until
        // CORS_ORIGIN is configured.
        allowedOrigins = [];
        logger.warn(
            "CORS_ORIGIN is not set (or has no valid entries). " +
            "Cross-origin browser requests will be blocked."
        );
    } else {
        allowedOrigins = DEV_ORIGINS;
    }

    return {
        // Requests without an Origin header (curl, health checks, server to
        // server calls) are not browser CORS requests and are not affected.
        origin(origin, callback) {
            callback(null, !origin || allowedOrigins.includes(origin));
        },
        methods: ["GET", "POST", "OPTIONS"],
        maxAge: 600
    };
}

// TRUST_PROXY is the number of reverse proxies between the internet and this
// app. Leave it unset when running locally. Only a plain whole number is
// accepted - "true" would trust any X-Forwarded-For header a client sends.
function getTrustProxy(env = process.env, logger = console) {
    const raw = env.TRUST_PROXY;

    if (raw === undefined || raw.trim() === "") return false;

    if (!/^\d+$/.test(raw.trim())) {
        logger.warn(
            `Ignoring invalid TRUST_PROXY value "${raw}". ` +
            "Use the number of proxies in front of the app, for example 1."
        );
        return false;
    }

    const hops = Number(raw.trim());

    return hops > 0 ? hops : false;
}

module.exports = {
    MAX_CODE_LENGTH,
    JSON_BODY_LIMIT,
    DEV_ORIGINS,
    parseOrigins,
    getCorsOptions,
    getTrustProxy
};
