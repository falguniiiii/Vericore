const { test } = require("node:test");
const assert = require("node:assert/strict");

const { analyzeCode } = require("../src/services/static-analysis.service");

test("detects assignment inside an if condition", () => {
    const code = `function canAccessDocument(user, document) {
    if (user.id = document.ownerId) {
        return true;
    }

    return user.role === "admin";
}`;

    const result = analyzeCode(code);

    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].ruleId, "VERI001");
    assert.equal(result.findings[0].severity, "warning");
    assert.equal(
        result.findings[0].evidence,
        "user.id = document.ownerId"
    );
    assert.equal(result.findings[0].location.line, 2);
    assert.equal(result.parseError, null);
});

test("detects assignment inside a while condition", () => {
    const result = analyzeCode(`
let count = 5;

while (count = 0) {
    console.log(count);
}
`);

    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].ruleId, "VERI001");
});

test("does not flag ordinary assignments outside conditions", () => {
    const result = analyzeCode(`
let total;
total = 100;

function calculate() {
    const value = 20;
    return value;
}
`);

    assert.equal(result.findings.length, 0);
});

test("does not flag strict equality comparisons", () => {
    const result = analyzeCode(`
function check(user, document) {
    return user.id === document.ownerId;
}
`);

    assert.equal(result.findings.length, 0);
});

test("does not inspect assignments inside an unexecuted callback body", () => {
    const result = analyzeCode(`
if (true) {
    const callback = () => {
        value = 10;
    };
}
`);

    assert.equal(result.findings.length, 0);
});

test("returns a parse error for invalid JavaScript", () => {
    const result = analyzeCode(`
function broken( {
    return true;
}
`);

    assert.equal(result.findings.length, 0);
    assert.ok(result.parseError);
    assert.ok(result.parseError.message);
});

test("handles empty input without throwing", () => {
    const result = analyzeCode("");

    assert.deepEqual(result, {
        findings: [],
        parseError: null
    });
});

test("detects loose equality comparisons", () => {
    const result = analyzeCode(`
function checkUser(userId, documentId) {
    return userId == documentId;
}
`);

    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].ruleId, "VERI002");
    assert.equal(result.findings[0].evidence, "userId == documentId");
    assert.equal(result.findings[0].location.line, 3);
});

test("detects loose inequality comparisons", () => {
    const result = analyzeCode(`
function checkStatus(status) {
    return status != 200;
}
`);

    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].ruleId, "VERI002");
    assert.equal(result.findings[0].evidence, "status != 200");
});

test("does not flag strict equality or inequality", () => {
    const result = analyzeCode(`
function check(value, expected) {
    return value === expected || value !== null;
}
`);

    assert.equal(result.findings.length, 0);
});

test("does not flag intentional loose null checks", () => {
    const result = analyzeCode(`
function isMissing(value) {
    return value == null;
}
`);

    assert.equal(result.findings.length, 0);
});
