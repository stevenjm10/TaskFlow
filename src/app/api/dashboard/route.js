import { handler, json, requireUser } from '@/lib/http';
import { getDashboardStats } from '@/lib/data';

export const GET = handler(async () => {
  const user = await requireUser();
  return json(await getDashboardStats(user.id));
});
