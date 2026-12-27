// Helpers shared by all route handlers: errors, authentication, authorization and CSRF.
import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, getUserBySessionToken } from './session.js';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (details) =>
  new ApiError(400, 'VALIDATION_ERROR', 'The submitted data is not valid', details);
export const unauthorized = () => new ApiError(401, 'UNAUTHORIZED', 'You must sign in first');
export const forbidden = () =>
  new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action');
export const notFound = (what = 'Resource') => new ApiError(404, 'NOT_FOUND', `${what} not found`);

export function json(data, init) {
  return NextResponse.json(data, init);
}

// Wraps a route handler: known errors become clean JSON responses and unexpected
// errors are logged on the server only, never sent to the client (OWASP MON-06).
export function handler(fn) {
  return async (request, context) => {
    try {
      const method = request.method;
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) checkOrigin(request);
      return await fn(request, context);
    } catch (error) {
      if (error instanceof ApiError) {
        return json(
          { error: { code: error.code, message: error.message, details: error.details } },
          { status: error.status },
        );
      }
      // PostgreSQL unique violation (e.g. duplicated e-mail)
      if (error?.code === '23505') {
        return json(
          {
            error: {
              code: 'CONFLICT',
              message: 'A record with the same unique value already exists',
              details: uniqueViolationDetails(error),
            },
          },
          { status: 409 },
        );
      }
      const requestId = randomUUID();
      console.error(`[${requestId}]`, error);
      return json(
        { error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error', requestId } },
        { status: 500 },
      );
    }
  };
}

// Names the column that caused a unique violation, so forms can show the error on
// that field. PostgreSQL reports it as "Key (email)=(value) already exists."; only
// the column name is used, the value is never sent back.
export function uniqueViolationDetails(error) {
  const column = /^Key \(([a-z_]+)\)=/.exec(error?.detail || '')?.[1];
  if (!column) return undefined;
  const label = column === 'email' ? 'This e-mail is' : 'This value is';
  return { [column]: `${label} already in use` };
}

// CSRF protection for cookie-authenticated requests: state-changing requests
// must come from the application's own origin (OWASP MON-07).
export function checkOrigin(request) {
  // Server-to-server endpoints do not use cookies: the webhook is verified with an
  // HMAC signature and SOAP with an API key, so the Origin check does not apply.
  const path = new URL(request.url).pathname;
  if (path.startsWith('/api/webhooks/') || path.startsWith('/api/soap/')) return;
  const origin = request.headers.get('origin');
  const allowed = new Set([new URL(request.url).origin]);
  if (process.env.APP_ORIGIN) allowed.add(process.env.APP_ORIGIN);
  if (!origin || !allowed.has(origin)) {
    throw new ApiError(403, 'CSRF_REJECTED', 'Request origin is not allowed');
  }
}

export async function readJson(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 100_000) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Request body must be valid JSON');
  }
}

export async function currentUser() {
  const store = await cookies();
  return getUserBySessionToken(store.get(SESSION_COOKIE)?.value);
}

// Authentication + role-based authorization (OWASP MON-02 / MON-03).
export async function requireUser(roles) {
  const user = await currentUser();
  if (!user) throw unauthorized();
  if (roles && !roles.includes(user.role)) throw forbidden();
  return user;
}
