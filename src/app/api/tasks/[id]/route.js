import { handler, json, readJson, requireUser, badRequest, notFound, forbidden } from '@/lib/http';
import { positiveInt, validateTask } from '@/lib/validation';
import { getTask, updateTask, deleteTask, userExists } from '@/lib/data';
import { publish } from '@/lib/events';

async function load(context) {
  const id = positiveInt((await context.params).id);
  const task = id ? await getTask(id) : null;
  if (!task) throw notFound('Task');
  return task;
}

export const GET = handler(async (request, context) => {
  await requireUser();
  return json(await load(context));
});

export const PUT = handler(async (request, context) => {
  const user = await requireUser();
  const task = await load(context);
  const { data, errors } = validateTask(await readJson(request), { partial: true });
  if (errors) throw badRequest(errors);
  if (data.assignee_id && !(await userExists(data.assignee_id))) {
    throw badRequest({ assignee_id: 'user does not exist' });
  }
  const updated = await updateTask(task.id, data);
  publish('task.updated', {
    id: updated.id,
    title: updated.title,
    status: updated.status,
    projectId: updated.project_id,
    by: user.name,
  });
  return json(updated);
});

// Tasks can be deleted by an administrator or by the owner of the project.
export const DELETE = handler(async (request, context) => {
  const user = await requireUser();
  const task = await load(context);
  if (user.role !== 'admin' && task.project_owner_id !== user.id) throw forbidden();
  await deleteTask(task.id);
  publish('task.deleted', { id: task.id, title: task.title, projectId: task.project_id, by: user.name });
  return json({ ok: true });
});
