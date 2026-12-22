require("dotenv").config();

const app = require("./src/app");

const PORT = Number(process.env.PORT) || 3000;

if (!process.env.GOOGLE_GEMINI_KEY) {
    console.warn(
        "GOOGLE_GEMINI_KEY is not set. AI reviews will be unavailable; " +
        "static analysis will still work."
    );
}

app.listen(PORT, () => {
    console.log(`Vericore API is running on port ${PORT}`);
});
