// Keep in sync with MAX_CODE_LENGTH in backend/src/config.js.
export const MAX_CODE_LENGTH = 20000;

// The backend URL comes from VITE_API_URL (see .env.example). Vite reads it at
// build time, so it must be set before `npm run build` on the hosting platform.
// Only the development server falls back to the local backend.
const configuredUrl = import.meta.env.VITE_API_URL;
const fallbackUrl = import.meta.env.DEV ? "http://localhost:3000" : "";

export const API_BASE_URL = (configuredUrl || fallbackUrl).replace(/\/+$/, "");
