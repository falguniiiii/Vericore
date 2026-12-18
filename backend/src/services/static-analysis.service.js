const espree = require("espree");

const CONTROL_FLOW_TYPES = new Set([
    "IfStatement",
    "WhileStatement",
    "DoWhileStatement",
    "ForStatement",
    "ConditionalExpression"
]);

const IGNORED_NODE_TYPES = new Set([
    "FunctionDeclaration",
    "FunctionExpression",
    "ArrowFunctionExpression",
    "ClassDeclaration",
    "ClassExpression"
]);

function getChildNodes(node) {
    const children = [];

    for (const value of Object.values(node)) {
        if (Array.isArray(value)) {
            for (const item of value) {
                if (item && typeof item.type === "string") {
                    children.push(item);
                }
            }
        } else if (value && typeof value.type === "string") {
            children.push(value);
        }
    }

    return children;
}

function findAssignments(expression, results = []) {
    if (!expression || typeof expression !== "object") {
        return results;
    }

    if (expression.type === "AssignmentExpression") {
        results.push(expression);
    }

    if (IGNORED_NODE_TYPES.has(expression.type)) {
        return results;
    }

    for (const child of getChildNodes(expression)) {
        findAssignments(child, results);
    }

    return results;
}

function getCondition(node) {
    if (!CONTROL_FLOW_TYPES.has(node.type)) {
        return null;
    }

    return node.test || null;
}

function isNullLiteral(node) {
    return node?.type === "Literal" && node.value === null;
}

function parseJavaScript(code) {
    const options = {
        ecmaVersion: "latest",
        loc: true,
        range: true
    };

    try {
        return {
            ast: espree.parse(code, {
                ...options,
                sourceType: "module"
            }),
            error: null
        };
    } catch (moduleError) {
        try {
            return {
                ast: espree.parse(code, {
                    ...options,
                    sourceType: "commonjs"
                }),
                error: null
            };
        } catch (commonJsError) {
            return {
                ast: null,
                error: {
                    message: commonJsError.message,
                    line: commonJsError.lineNumber || null,
                    column: commonJsError.column || null
                }
            };
        }
    }
}

function analyzeCode(code) {
    if (typeof code !== "string" || !code.trim()) {
        return {
            findings: [],
            parseError: null
        };
    }

    const { ast, error } = parseJavaScript(code);

    if (error) {
        return {
            findings: [],
            parseError: error
        };
    }

    const findings = [];
    const reportedRanges = new Set();

    function visit(node) {
        if (!node || typeof node.type !== "string") {
            return;
        }

        // VERI001: Assignment inside a control-flow condition.
        const condition = getCondition(node);

        if (condition) {
            const assignments = findAssignments(condition);

            for (const assignment of assignments) {
                if (assignment.operator !== "=") {
                    continue;
                }

                const rangeKey = `${assignment.range[0]}-${assignment.range[1]}`;

                if (reportedRanges.has(rangeKey)) {
                    continue;
                }

                reportedRanges.add(rangeKey);

                findings.push({
                    ruleId: "VERI001",
                    severity: "warning",
                    title: "Assignment used in a conditional expression",
                    message:
                        "The '=' operator assigns a value instead of comparing two values. " +
                        "The condition evaluates the assigned value's truthiness. " +
                        "Check whether this assignment is intentional.",
                    evidence: code.slice(
                        assignment.range[0],
                        assignment.range[1]
                    ),
                    location: {
                        line: assignment.loc.start.line,
                        column: assignment.loc.start.column + 1,
                        endLine: assignment.loc.end.line,
                        endColumn: assignment.loc.end.column + 1
                    },
                    suggestion:
                        "If you intended to compare values, use '===' instead of '='."
                });
            }
        }

        // VERI002: Loose equality comparison.
        if (
            node.type === "BinaryExpression" &&
            ["==", "!="].includes(node.operator)
        ) {
            // Preserve intentional JavaScript null checks.
            const isNullCheck =
                isNullLiteral(node.left) ||
                isNullLiteral(node.right);

            if (!isNullCheck) {
                findings.push({
                    ruleId: "VERI002",
                    severity: "warning",
                    title: "Loose equality comparison",
                    message:
                        `The '${node.operator}' operator allows implicit type coercion. ` +
                        "This can produce unexpected comparison results when operands have different types.",
                    evidence: code.slice(
                        node.range[0],
                        node.range[1]
                    ),
                    location: {
                        line: node.loc.start.line,
                        column: node.loc.start.column + 1,
                        endLine: node.loc.end.line,
                        endColumn: node.loc.end.column + 1
                    },
                    suggestion:
                        node.operator === "=="
                            ? "Consider using '===' to enforce strict equality, unless type coercion is intentional."
                            : "Consider using '!==' to enforce strict inequality, unless type coercion is intentional."
                });
            }
        }

        for (const child of getChildNodes(node)) {
            visit(child);
        }
    }

    visit(ast);

    return {
        findings,
        parseError: null
    };
}

module.exports = { analyzeCode };
