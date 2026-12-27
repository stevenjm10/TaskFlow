import { handler, json, requireUser } from '@/lib/http';
import { createRealtimeToken, realtimeUrl } from '@/lib/realtime-token';

// GET /api/realtime/token -> { token, url }
export const GET = handler(async () => {
  const user = await requireUser();
  return json({ token: createRealtimeToken(user.id), url: realtimeUrl() }, { headers: { 'Cache-Control': 'no-store' } });
});
