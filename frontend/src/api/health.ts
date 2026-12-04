const API_BASE_URL = import.meta.env.VITE_API_URL;

/**
 * Wakes a sleeping backend (DM-3). A plain, unauthenticated request outside the
 * API client, so it never carries a token or signs anyone out; the response and
 * any failure are ignored.
 */
export async function pingHealth(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/health`);
  } catch {
    // Ignored: the ping only shortens the wait for the first real request.
  }
}
