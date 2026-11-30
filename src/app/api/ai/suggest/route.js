import { handler, json, readJson, requireUser, badRequest } from '@/lib/http';
import { suggestPriority } from '@/lib/ai-assistant';

export const POST = handler(async (request) => {
  await requireUser();
  const body = await readJson(request);
  const title = typeof body?.title === 'string' ? body.title.slice(0, 120) : '';
  const description = typeof body?.description === 'string' ? body.description.slice(0, 2000) : '';
  const dueDate = typeof body?.due_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.due_date) ? body.due_date : null;
  if (title.trim().length < 3) throw badRequest({ title: 'write a title first (at least 3 characters)' });
  return json(suggestPriority({ title, description, due_date: dueDate }));
});
