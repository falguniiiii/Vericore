# Vericore

**AI-Assisted Code Review with Deterministic Static Analysis**

Vericore is a JavaScript code review tool that combines Gemini-powered contextual analysis with AST-based static analysis to identify potential bugs, risky code patterns, and areas for improvement.

Rather than relying entirely on AI-generated feedback, Vericore uses deterministic rules to detect specific JavaScript patterns and presents those findings separately alongside the AI review.

## Features

### AI-Powered Code Review
- Reviews submitted JavaScript code using Google's Gemini API.
- Identifies potential logical errors, security concerns, and maintainability issues.
- Provides explanations and recommended fixes.
- Uses structured review instructions to encourage evidence-based feedback and reduce speculative findings.

### Deterministic Static Analysis

Vericore uses Espree to parse JavaScript into an Abstract Syntax Tree (AST) and applies custom rules to identify specific code patterns.

Current rules:

| Rule ID | Description |
|---|---|
| VERI001 | Detects assignment expressions inside supported control-flow conditions. |
| VERI002 | Detects loose equality (`==` and `!=`), excluding comparisons with `null`. |

Each finding includes its rule ID, severity, source location, code evidence, explanation, and suggested correction.

### Combined Review Pipeline
- Runs deterministic static analysis before attempting the AI review.
- Displays AI review and static-analysis findings separately.
- Preserves static-analysis results when Gemini is unavailable.
- Reports JavaScript parsing errors independently of the AI review status.

### Additional Features
- Interactive JavaScript code editor with syntax highlighting.
- Loading indicators and disabled submission during processing.
- API error handling.
- Request validation.
- API rate limiting.
- Responsive interface.
- Automated backend tests.

## How It Works

```text
          JavaScript Source Code
                    |
                    v
               Express API
                    |
                    v
           Deterministic Analysis
                    |
                    v
                 Espree
                    |
                    v
             AST Rule Checks
                    |
                    v
               Gemini API
                    |
                    v
              AI Code Review
                    |
                    v
          Combined Review Result
                    |
                    v
             React Frontend
```

Static analysis and AI review produce separate results. If Gemini is unavailable, the static-analysis findings are still returned. A parsing error is also reported independently.

## Tech Stack

**Frontend**
- React 19
- Vite
- Axios
- Prism.js
- React Markdown
- Highlight.js
- React Simple Code Editor

**Backend**
- Node.js
- Express 5
- Google Gen AI SDK
- Gemini 3.5 Flash Lite
- Espree
- express-rate-limit
- dotenv
- CORS

**Testing**
- Node.js built-in test runner
- Node.js assertions

## Project Structure

```text
Vericore/
│
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   └── ai.controller.js
│   │   ├── routes/
│   │   │   └── ai.routes.js
│   │   ├── services/
│   │   │   ├── ai.service.js
│   │   │   ├── review.service.js
│   │   │   └── static-analysis.service.js
│   │   └── app.js
│   │
│   ├── test/
│   │   ├── api.test.js
│   │   ├── review.service.test.js
│   │   └── static-analysis.test.js
│   │
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   │   └── vite.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22 or later
- npm
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone <YOUR-REPOSITORY-URL>
cd Vericore
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file by copying the example.

**PowerShell:**
```powershell
Copy-Item .env.example .env
```

Add your Gemini API key to the `.env` file:

```env
GOOGLE_GEMINI_KEY=your_api_key_here
```

Start the backend:

```bash
node server.js
```

The backend runs at:

`http://localhost:3000`

### 3. Configure the frontend

Open another terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173`

## API Endpoint

### Generate Code Review

**Endpoint**

`POST /ai/get-review`

**Request Body**

```json
{
  "code": "function add(a, b) { return a - b; }"
}
```

**Response Structure**

```json
{
  "aiReview": {
    "status": "completed",
    "content": "AI-generated review..."
  },
  "staticAnalysis": {
    "status": "completed",
    "findings": [],
    "parseError": null
  }
}
```

**Response behaviour**

- `aiReview.status` can be `completed` or `unavailable`.
- `staticAnalysis.status` can be `completed` or `parse_error`.
- Static-analysis findings are preserved even if Gemini cannot complete the review.
- A parsing error includes the parser's error message and available line and column information.

**HTTP Status Codes**

| Status | Meaning |
|---|---|
| 200 | Review request processed. Individual review results may report unavailable AI analysis or a parsing error. |
| 400 | Invalid or empty code input. |
| 429 | Request rate limit exceeded. |
| 502 | Unexpected review-service failure handled by the API controller. |

The review endpoint allows a maximum of 10 requests per IP within a 15-minute window.

## Running Tests

The backend uses Node.js's built-in test runner.

```bash
cd backend
npm test
```

The test suite covers:
- API input validation and health endpoint behaviour.
- Static-analysis rules and their expected findings.
- JavaScript parsing errors.
- Review-service behaviour.
- Preservation of static-analysis results when Gemini fails.

## Current Limitations

- Static analysis currently supports JavaScript and a limited set of custom deterministic rules.
- AI-generated findings may require developer verification.
- Static analysis does not guarantee that code is free from defects.
- The application currently focuses on submitted code snippets rather than complete repositories.
- AI review quality depends on the availability and output of the Gemini API.

## Project Goal

Vericore explores how deterministic static analysis and AI-powered contextual review can complement each other to make code reviews more useful and consistent.

The project is developed as a practical learning and portfolio project focused on JavaScript, backend development, AST parsing, and AI integration.