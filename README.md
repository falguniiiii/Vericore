# Vericore

**AI-Assisted JavaScript Code Review with Deterministic Static Analysis**

Vericore is a JavaScript code review tool that combines AI-powered contextual feedback with rule-based static analysis.

It uses Google's Gemini API to review code for potential logic, security, and maintainability issues, while Espree parses JavaScript into an Abstract Syntax Tree (AST) for deterministic rule checks.

The two analysis results are presented separately so developers can distinguish AI-generated suggestions from fixed rule-based findings.

## Features

- **AI code review:** Contextual feedback on potential bugs, security concerns, and maintainability.
- **Deterministic analysis:** Custom AST-based rules for detecting specific JavaScript patterns.
- **Separate results:** AI feedback and static-analysis findings are displayed independently.
- **Graceful fallback:** Static analysis remains available when the Gemini API is unavailable.
- **Parsing error detection:** Invalid JavaScript is reported separately.
- **Input validation:** Non-empty code and a maximum input length of 20,000 characters.
- **Rate limiting:** Limits review requests to 10 per IP within 15 minutes.
- **Automated tests:** Backend tests for API behaviour, analysis rules, and configuration.

## Analysis Engines

| | AI Review | Static Analysis |
|---|---|---|
| Engine | Google Gemini | Espree |
| Approach | Contextual language-model review | AST-based rule checks |
| Output | Explanations and suggested improvements | Rule-based findings |
| Consistency | Results may vary | Same input produces the same findings |
| API key | Required | Not required |

### Current Static Analysis Rules

| Rule ID | Description |
|---|---|
| VERI001 | Detects assignment expressions inside supported control-flow conditions. |
| VERI002 | Detects loose equality (`==` and `!=`), excluding comparisons with `null`. |

Each finding includes its rule ID, severity, source location, code evidence, explanation, and suggested correction.

AI-generated findings should always be reviewed by a developer before applying suggested changes.

## How It Works

1. The frontend submits JavaScript code to the Express API.
2. The backend validates the request.
3. Espree parses the code and the static-analysis engine checks supported rules.
4. The Gemini API generates a contextual code review.
5. Both results are returned separately to the frontend.

If the AI review is unavailable, deterministic analysis results are still preserved.

## Tech Stack

**Frontend**
- React 19
- Vite
- Axios
- Prism.js
- React Markdown
- Highlight.js

**Backend**
- Node.js 22–24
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
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── app.js
│   │   └── config.js
│   ├── test/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22–24
- npm
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the repository

```bash
git clone https://github.com/falguniiiii/Vericore.git
cd Vericore
```

### 2. Configure the backend

```bash
cd backend
npm ci
```

Create a `.env` file from the example:

**PowerShell**
```powershell
Copy-Item .env.example .env
```

Add your Gemini API key:

```env
GOOGLE_GEMINI_KEY=your_api_key_here
```

Start the backend:

```bash
npm run dev
```

The API runs at `http://localhost:3000`.

### 3. Configure the frontend

Open another terminal from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL displayed by Vite, usually `http://localhost:5173`.

The frontend uses `http://localhost:3000` as its default development API URL.

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| `GOOGLE_GEMINI_KEY` | Gemini API key. Required for AI reviews. |
| `PORT` | Server port. Defaults to `3000`. |
| `NODE_ENV` | Set to `production` in production. |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated. |
| `TRUST_PROXY` | Number of trusted reverse proxies, configured according to the hosting environment. |

### Frontend

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL. Required for production builds. |

**Security:** Keep API keys in backend environment variables. Never expose them through frontend variables or commit `.env` files.

## API

**Endpoint:** `POST /ai/get-review`

Example request:

```json
{
  "code": "function add(a, b) { return a - b; }"
}
```

The response contains two separate results:

- `aiReview` — AI-generated review and its status.
- `staticAnalysis` — deterministic findings, analysis status, and parsing errors where applicable.

The API also exposes `GET /` as a health-check endpoint.

## Running Tests

Backend tests:

```bash
cd backend
npm test
```

Frontend checks:

```bash
cd frontend
npm run lint
npm run build
```

## Deployment

The application is configured for a separate frontend and backend deployment:

- **Frontend:** Vercel
- **Backend:** Render Web Service

The production frontend requires `VITE_API_URL`. The backend requires `GOOGLE_GEMINI_KEY`, `NODE_ENV`, and an appropriate `CORS_ORIGIN` configuration.

The project has deployment configuration, but it has not yet been verified through a live deployment.

## Current Limitations

- Static analysis supports JavaScript and a limited set of custom rules.
- AI-generated findings may be inaccurate and require developer verification.
- The tool reviews submitted code snippets rather than complete repositories.
- AI review availability depends on the Gemini API.
- There is no user authentication, persistent storage, or review history.

---

**Vericore** explores how deterministic static analysis and AI-powered contextual review can complement each other in a practical code-review workflow.