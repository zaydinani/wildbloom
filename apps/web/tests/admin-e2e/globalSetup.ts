import { API_URL } from './env';

/**
 * Runs once the servers are up (the API recreated the e2e database before
 * starting, see playwright.admin.config.ts): makes sure the API is healthy.
 */
export default async function globalSetup() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const ok = await fetch(`${API_URL}/api/health`)
      .then((response) => response.ok)
      .catch(() => false);
    if (ok) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('The e2e API did not report a healthy database in time.');
}
