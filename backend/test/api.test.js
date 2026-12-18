process.env.GOOGLE_GEMINI_KEY ||= "test-key-not-used";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../src/app");

let server;
let baseUrl;

test.before(async () => {
    await new Promise((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
    if (!server) return;

    await new Promise((resolve, reject) => {
        server.close((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
});

test("GET / returns the health response", async () => {
    const response = await fetch(`${baseUrl}/`);

    assert.equal(response.status, 200);
    assert.match(
        response.headers.get("content-type") || "",
        /application\/json/
    );

    const body = await response.json();

    assert.deepEqual(body, {
        message: "Vericore API is running"
    });
});

test("POST /ai/get-review rejects invalid code inputs", async () => {
    const invalidInputs = [
        { name: "missing code", body: {} },
        { name: "empty code", body: { code: "" } },
        { name: "whitespace-only code", body: { code: "   " } },
        { name: "numeric code", body: { code: 123 } },
        { name: "object code", body: { code: { value: "test" } } }
    ];

    for (const input of invalidInputs) {
        const response = await fetch(
            `${baseUrl}/ai/get-review`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(input.body)
            }
        );

        assert.equal(
            response.status,
            400,
            `${input.name} should return HTTP 400`
        );

        assert.equal(
            await response.text(),
            "Please provide valid, non-empty code for review.",
            `${input.name} should return the validation message`
        );
    }
});
