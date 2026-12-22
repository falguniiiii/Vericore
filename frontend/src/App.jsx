import { Suspense, lazy, useState } from "react";
import "prismjs/themes/prism-tomorrow.css";
import Editor from "react-simple-code-editor";
import prism from "prismjs";
import axios from "axios";
import { API_BASE_URL, MAX_CODE_LENGTH } from "./config.js";
import "./App.css";

const ReviewMarkdown = lazy(() => import("./ReviewMarkdown.jsx"));

function App() {
  const [code, setCode] = useState(`function sum() {
  return 1 + 1
}`);

  const [reviewResult, setReviewResult] = useState(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [error, setError] = useState("");

  async function reviewCode() {
    if (isReviewing) return;

    if (!API_BASE_URL) {
      setError(
        "The backend URL is not configured. Set VITE_API_URL and rebuild the frontend."
      );
      return;
    }

    if (code.length > MAX_CODE_LENGTH) {
      setError(
        `Code is too long. Please submit at most ${MAX_CODE_LENGTH.toLocaleString("en-US")} characters.`
      );
      return;
    }

    setIsReviewing(true);
    setError("");

    try {
      const response = await axios.post(
        `${API_BASE_URL}/ai/get-review`,
        { code }
      );

      const result = response.data;

      if (
        !result ||
        typeof result !== "object" ||
        !result.aiReview ||
        !result.staticAnalysis
      ) {
        throw new Error("The server returned an unexpected review format.");
      }

      setReviewResult(result);
    } catch (requestError) {
      console.error("Code review request failed:", requestError);

      const serverMessage = requestError.response?.data;

      if (typeof serverMessage === "string" && serverMessage.trim()) {
        setError(serverMessage);
      } else if (
        requestError.message ===
        "The server returned an unexpected review format."
      ) {
        setError(requestError.message);
      } else if (!requestError.response) {
        setError(
          "Unable to connect to the backend. Check that the Vericore server is running."
        );
      } else {
        setError(
          "Something went wrong while generating the review. Please try again."
        );
      }
    } finally {
      setIsReviewing(false);
    }
  }

  const aiReview = reviewResult?.aiReview;
  const staticAnalysis = reviewResult?.staticAnalysis;

  return (
    <main>
      <section className="left" aria-label="Code editor">
        <div className="code">
          <Editor
            value={code}
            onValueChange={setCode}
            highlight={(value) =>
              prism.highlight(
                value,
                prism.languages.javascript,
                "javascript"
              )
            }
            padding={10}
            style={{
              fontFamily: '"Fira code", "Fira Mono", monospace',
              fontSize: 16,
              border: "1px solid #ddd",
              borderRadius: "5px",
              height: "100%",
              width: "100%"
            }}
          />
        </div>

        <button
          type="button"
          onClick={reviewCode}
          className="review"
          disabled={isReviewing}
        >
          {isReviewing ? (
            <>
              <span className="button-spinner" aria-hidden="true" />
              Reviewing...
            </>
          ) : (
            "Review"
          )}
        </button>
      </section>

      <section
        className="right"
        aria-label="Code review results"
        aria-busy={isReviewing}
      >
        {error && (
          <div className="error-message" role="alert">
            <strong>Review failed</strong>
            <p>{error}</p>
          </div>
        )}

        {isReviewing && (
          <div className="loading-message" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            <span>
              {reviewResult
                ? "Generating an updated review..."
                : "Analyzing your code..."}
            </span>
          </div>
        )}

        {!reviewResult && !isReviewing && !error && (
          <div className="empty-state">
            <h2>Your code review will appear here</h2>
            <p>
              Write or paste your JavaScript code in the editor,
              then click Review.
            </p>
          </div>
        )}

        {reviewResult && (
          <div className="review-results">
            <section className="result-card ai-review-card">
              <div className="result-card-header">
                <div>
                  <span className="section-eyebrow">AI ENGINE</span>
                  <h2>AI Review</h2>
                </div>

                <span
                  className={`status-badge ${
                    aiReview.status === "completed"
                      ? "status-success"
                      : "status-warning"
                  }`}
                >
                  {aiReview.status === "completed"
                    ? "Completed"
                    : "Unavailable"}
                </span>
              </div>

              {aiReview.status === "completed" ? (
                <div className="ai-review-content">
                  <Suspense
                    fallback={
                      <p className="engine-message">
                        Rendering AI review...
                      </p>
                    }
                  >
                    <ReviewMarkdown content={aiReview.content} />
                  </Suspense>
                </div>
              ) : (
                <p className="engine-message">{aiReview.message}</p>
              )}
            </section>

            <section className="result-card static-analysis-card">
              <div className="result-card-header">
                <div>
                  <span className="section-eyebrow">ESPREE AST ENGINE</span>
                  <h2>Static Analysis</h2>
                </div>

                <span className="engine-badge">Deterministic</span>
              </div>

              {staticAnalysis.status === "parse_error" ? (
                <div className="analysis-message analysis-warning">
                  <strong>JavaScript parsing failed</strong>
                  <p>
                    The static-analysis rules could not run because
                    the submitted source could not be parsed.
                  </p>
                  <p>{staticAnalysis.parseError?.message}</p>
                  {staticAnalysis.parseError?.line && (
                    <span className="finding-location">
                      Line {staticAnalysis.parseError.line},
                      column {staticAnalysis.parseError.column}
                    </span>
                  )}
                </div>
              ) : staticAnalysis.findings.length === 0 ? (
                <div className="analysis-message analysis-clean">
                  <span className="clean-indicator">
                    <span aria-hidden="true">&#10003;</span>
                    No rule matches
                  </span>
                  <p>
                    No findings were triggered by the current
                    static-analysis rules.
                  </p>
                  <p className="muted-note">
                    This does not guarantee that the code is defect-free.
                    The engine currently checks a limited set of patterns.
                  </p>
                </div>
              ) : (
                <div className="findings-list">
                  <div className="findings-summary">
                    {staticAnalysis.findings.length}{" "}
                    {staticAnalysis.findings.length === 1
                      ? "finding"
                      : "findings"}{" "}
                    detected
                  </div>

                  {staticAnalysis.findings.map((finding, index) => (
                    <article
                      className="finding-card"
                      key={`${finding.ruleId}-${finding.location.line}-${index}`}
                    >
                      <div className="finding-card-header">
                        <span className="rule-id">{finding.ruleId}</span>
                        <span
                          className={`severity-badge severity-${finding.severity}`}
                        >
                          {finding.severity}
                        </span>
                      </div>

                      <h3>{finding.title}</h3>

                      <span className="finding-location">
                        <span aria-hidden="true">&#8627;</span>
                        Line {finding.location.line},
                        column {finding.location.column}
                      </span>

                      <div className="finding-detail">
                        <span className="detail-label">Evidence</span>
                        <pre className="finding-evidence">
                          <code>{finding.evidence}</code>
                        </pre>
                      </div>

                      <div className="finding-detail">
                        <span className="detail-label">Why it matters</span>
                        <p>{finding.message}</p>
                      </div>

                      <div className="finding-suggestion">
                        <span className="detail-label">
                          Recommended fix
                        </span>
                        <p>{finding.suggestion}</p>
                      </div>

                      <p className="finding-note">
                        Pattern detected by a deterministic rule.
                        Verify whether its use is intentional.
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
