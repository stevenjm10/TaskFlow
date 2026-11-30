import { handler, json, requireUser } from '@/lib/http';

export const GET = handler(async () => {
  const user = await requireUser();
  return json({ user });
});
