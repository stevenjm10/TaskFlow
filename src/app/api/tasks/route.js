import { handler, json, readJson, requireUser, badRequest } from '@/lib/http';
import { parseListQuery, positiveInt, validateTask, TASK_STATUSES, TASK_PRIORITIES } from '@/lib/validation';
import { listTasks, createTask, getProject, userExists } from '@/lib/data';
import { publish } from '@/lib/events';

// GET /api/tasks?projectId=&mine=1&q=&status=&priority=&page=&pageSize=
export const GET = handler(async (request) => {
  const user = await requireUser();
  const sp = request.nextUrl.searchParams;
  const params = parseListQuery(sp, { statuses: TASK_STATUSES, priorities: TASK_PRIORITIES });
  params.projectId = positiveInt(sp.get('projectId'));
  params.assigneeId = sp.get('mine') === '1' ? user.id : null;
  const { items, total } = await listTasks(params);
  return json({ items, total, page: params.page, pageSize: params.pageSize });
});

export const POST = handler(async (request) => {
  const user = await requireUser();
  const { data, errors } = validateTask(await readJson(request));
  if (errors) throw badRequest(errors);
  if (!(await getProject(data.project_id))) throw badRequest({ project_id: 'project does not exist' });
  if (data.assignee_id && !(await userExists(data.assignee_id))) {
    throw badRequest({ assignee_id: 'user does not exist' });
  }
  const task = await createTask(data);
  publish('task.created', { id: task.id, title: task.title, projectId: task.project_id, by: user.name });
  return json(task, { status: 201 });
});
