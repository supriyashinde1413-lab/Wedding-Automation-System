const configuredApiBase = (import.meta.env.VITE_API_BASE ?? "").trim().replace(/\/+$/, "");

/**
 * Backend API base URL configured via VITE_API_BASE, with a local development fallback.
 */
export const API_BASE = configuredApiBase || "http://localhost:4000";
