// Server-side sessions: a random token goes in an HttpOnly cookie,
// only its SHA-256 hash is stored in the database.
import { randomBytes, createHash } from 'node:crypto';
import { query } from './db.js';

export const SESSION_COOKIE = 'tf_session';

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function ttlHours() {
  const value = Number(process.env.SESSION_TTL_HOURS || 8);
  return Number.isFinite(value) && value > 0 ? value : 8;
}

export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + ttlHours() * 3600 * 1000);
  await query('INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)', [
    hashToken(token),
    userId,
    expiresAt,
  ]);
  return { token, expiresAt };
}

export async function getUserBySessionToken(token) {
  if (!token || typeof token !== 'string' || token.length > 100) return null;
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] || null;
}

export async function destroySession(token) {
  if (!token) return;
  await query('DELETE FROM sessions WHERE id = $1', [hashToken(token)]);
}

export function sessionCookieOptions(expiresAt) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  };
}

// Reads the session token from a raw Cookie header (used by the WebSocket server).
export function readTokenFromCookieHeader(header = '') {
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === SESSION_COOKIE) return decodeURIComponent(rest.join('='));
  }
  return null;
}
