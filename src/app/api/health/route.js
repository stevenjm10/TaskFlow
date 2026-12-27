// Health check used by Docker, the load balancer and API Gateway.
// Returns 200 when the app and the database answer, and 503 when the database does not.
import { query } from '@/lib/db';

// Always run on each request: a health check must never be cached.
export const dynamic = 'force-dynamic';

const DB_TIMEOUT_MS = 2000;

// Fails if the promise does not finish within `ms` milliseconds.
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

export async function GET() {
  const checkedAt = new Date().toISOString();
  const headers = { 'Cache-Control': 'no-store' };
  try {
    await withTimeout(query('SELECT 1'), DB_TIMEOUT_MS);
    return Response.json({ status: 'ok', database: 'up', checkedAt }, { headers });
  } catch (error) {
    // Log the reason on the server only; the response never exposes internal details.
    console.error('Health check failed:', error.message);
    return Response.json({ status: 'error', database: 'down', checkedAt }, { status: 503, headers });
  }
}