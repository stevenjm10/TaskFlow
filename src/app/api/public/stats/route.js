// Public, read-only aggregated statistics consumed by the Jamstack module.
// CORS only allows the configured Jamstack origin (OWASP MON-07).
import { handler, json } from '@/lib/http';
import { getProjectsSummary } from '@/lib/data';

function corsHeaders(request) {
  const origin = request.headers.get('origin');
  const allowed = process.env.JAMSTACK_ORIGIN;
  const headers = { Vary: 'Origin' };
  if (origin && allowed && origin === allowed) {
    headers['Access-Control-Allow-Origin'] = allowed;
    headers['Access-Control-Allow-Methods'] = 'GET';
  }
  return headers;
}

export const GET = handler(async (request) => {
  const projects = await getProjectsSummary();
  const body = {
    generatedAt: new Date().toISOString(),
    projects: projects.map(({ name, status, total_tasks, done_tasks, progress }) => ({
      name,
      status,
      totalTasks: total_tasks,
      doneTasks: done_tasks,
      progress,
    })),
  };
  return json(body, { headers: corsHeaders(request) });
});

export function OPTIONS(request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}
