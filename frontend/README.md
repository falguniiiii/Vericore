# Vericore Frontend

React 19 + Vite interface for Vericore. It sends JavaScript code to the backend API and displays Gemini-generated reviews alongside deterministic static-analysis findings.

## Run Locally

```bash
npm ci
npm run dev
```

The development server runs at `http://localhost:5173`.

The frontend connects to `http://localhost:3000` by default. Start the backend first (see the root README).

## Configuration

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL, without a trailing slash. Copy `.env.example` to `.env` to override the default locally. Required for production builds and read at build time. |

**Security:** Vite exposes `VITE_` variables in the client-side bundle. Never store secrets, including the Gemini API key, in frontend environment variables.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run lint` | Run ESLint. |
| `npm run build` | Create the production build in `dist/`. |
| `npm run preview` | Preview the production build locally. |

## Structure

- `src/App.jsx` — Code editor, review requests, and results interface.
- `src/ReviewMarkdown.jsx` — Markdown renderer, loaded lazily when a review is displayed.
- `src/config.js` — API URL and maximum code length. Keep the code-length limit consistent with `backend/src/config.js`.

Deployment instructions for Vercel are available in the root README.