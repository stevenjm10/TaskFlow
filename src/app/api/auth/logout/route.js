import { cookies } from 'next/headers';
import { handler, json } from '@/lib/http';
import { destroySession, SESSION_COOKIE } from '@/lib/session';

export const POST = handler(async () => {
  const store = await cookies();
  await destroySession(store.get(SESSION_COOKIE)?.value);
  store.delete(SESSION_COOKIE);
  return json({ ok: true });
});
