/**
 * Centralised API base URL for all fetch calls.
 * Set NEXT_PUBLIC_API_URL in .env.local for local dev,
 * or in your hosting provider's environment settings for production.
 */
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/**
 * Convenience wrapper — builds a full API path.
 * Usage: apiUrl("/api/auth/login")
 */
export const apiUrl = (path: string): string =>
  `${API_BASE}${path}`;
