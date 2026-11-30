import { handler, json, readJson, requireUser, badRequest, notFound, forbidden } from '@/lib/http';
import { positiveInt, validateProject } from '@/lib/validation';
import { getProject, updateProject, deleteProject } from '@/lib/data';
import { publish } from '@/lib/events';

async function load(context) {
  const id = positiveInt((await context.params).id);
  const project = id ? await getProject(id) : null;
  if (!project) throw notFound('Project');
  return project;
}

export const GET = handler(async (request, context) => {
  await requireUser();
  return json(await load(context));
});

// Members can only edit their own projects; admins can edit any project.
export const PUT = handler(async (request, context) => {
  const user = await requireUser();
  const project = await load(context);
  if (user.role !== 'admin' && project.owner_id !== user.id) throw forbidden();
  const { data, errors } = validateProject(await readJson(request), { partial: true });
  if (errors) throw badRequest(errors);
  const updated = await updateProject(project.id, data);
  publish('project.updated', { id: updated.id, name: updated.name, status: updated.status, by: user.name });
  return json(updated);
});

// Only administrators can delete projects.
export const DELETE = handler(async (request, context) => {
  const user = await requireUser(['admin']);
  const project = await load(context);
  await deleteProject(project.id);
  publish('project.deleted', { id: project.id, name: project.name, by: user.name });
  return json({ ok: true });
});
