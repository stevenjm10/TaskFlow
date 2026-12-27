// Short-lived tokens for the WebSocket connection.
// Behind AWS API Gateway the browser talks to the API Gateway domain, while the
// WebSocket connects to the load balancer domain, so the session cookie is not sent.
// The client asks the API for a token (60 s) and sends it in the WebSocket URL.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { query } from './db.js';

const TTL_SECONDS = 60;

function secret() {
  const value = process.env.REALTIME_TOKEN_SECRET || process.env.WEBHOOK_SECRET;
  if (!value) throw new Error('REALTIME_TOKEN_SECRET is not defined');
  return value;
}

function signature(payload) {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function createRealtimeToken(userId) {
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + TTL_SECONDS}`;
  return `${payload}.${signature(payload)}`;
}

export async function getUserByRealtimeToken(token) {
  if (typeof token !== 'string' || token.length > 200) return null;
  const [userId, expires, sig] = token.split('.');
  if (!userId || !expires || !sig) return null;
  const expected = Buffer.from(signature(`${userId}.${expires}`));
  const received = Buffer.from(sig);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  if (Number(expires) < Date.now() / 1000) return null;
  const { rows } = await query('SELECT id, name, email, role FROM users WHERE id = $1', [Number(userId)]);
  return rows[0] || null;
}

// Public WebSocket URL. Empty means "same host as the page".
export function realtimeUrl() {
  return process.env.WS_PUBLIC_URL || '';
}
