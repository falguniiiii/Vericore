const express = require("express");
const cors = require("cors");
const aiRoutes = require("./routes/ai.routes");
const {
    JSON_BODY_LIMIT,
    getCorsOptions,
    getTrustProxy
} = require("./config");

function createApp(env = process.env, logger = console) {
    const app = express();

    app.disable("x-powered-by");

    // Needed so the rate limiter sees the real client IP behind the hosting
    // provider's reverse proxy. See the README for how to choose the value.
    app.set("trust proxy", getTrustProxy(env, logger));

    app.use(cors(getCorsOptions(env, logger)));
    app.use(express.json({ limit: JSON_BODY_LIMIT }));

    app.get("/", (req, res) => {
        res.status(200).json({
            message: "Vericore API is running"
        });
    });

    app.use("/ai", aiRoutes);

    // Turns body-parser failures into short plain-text responses instead of
    // Express's default HTML error page.
    // eslint-disable-next-line no-unused-vars
    app.use((error, req, res, next) => {
        if (error.type === "entity.too.large") {
            return res.status(413).type("text/plain").send(
                "The request body is too large. Please submit less code."
            );
        }

        if (error.type === "entity.parse.failed") {
            return res.status(400).type("text/plain").send(
                "The request body must be valid JSON."
            );
        }

        if (error.status >= 400 && error.status < 500) {
            return res.status(error.status).type("text/plain").send(
                "Invalid request."
            );
        }

        logger.error("Unexpected server error:", error);

        return res.status(500).type("text/plain").send(
            "Something went wrong on the server. Please try again."
        );
    });

    return app;
}

const app = createApp();

module.exports = app;
module.exports.createApp = createApp;
