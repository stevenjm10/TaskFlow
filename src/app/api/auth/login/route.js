import { cookies } from 'next/headers';
import { handler, json, readJson, badRequest, ApiError } from '@/lib/http';
import { validateLogin } from '@/lib/validation';
import { findUserByEmail } from '@/lib/data';
import { verifyPassword } from '@/lib/password';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/session';

export const POST = handler(async (request) => {
  const { data, errors } = validateLogin(await readJson(request));
  if (errors) throw badRequest(errors);

  const user = await findUserByEmail(data.email);
  const valid = user ? await verifyPassword(data.password, user.password_hash) : false;
  if (!valid) {
    // Same message for unknown e-mail and wrong password (no user enumeration).
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid e-mail or password');
  }

  const { token, expiresAt } = await createSession(user.id);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
  return json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
