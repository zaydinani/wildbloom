import { execSync } from 'node:child_process';
import path from 'node:path';
import { API_URL, apiEnv } from './env';

const apiDir = path.join(__dirname, '../../../api');

/**
 * Recreates the e2e database (migrations + seed with an owner and a staff
 * account), then waits until the already-started API answers healthy again.
 */
export default async function globalSetup() {
  execSync('npx tsx scripts/resetDatabase.ts', {
    cwd: apiDir,
    env: { ...process.env, ...apiEnv },
    stdio: 'inherit',
  });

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
