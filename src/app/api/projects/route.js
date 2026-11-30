import { handler, json, readJson, requireUser, badRequest } from '@/lib/http';
import { parseListQuery, validateProject, PROJECT_STATUSES } from '@/lib/validation';
import { listProjects, createProject } from '@/lib/data';
import { publish } from '@/lib/events';

// GET /api/projects?q=&status=&page=&pageSize=
export const GET = handler(async (request) => {
  await requireUser();
  const params = parseListQuery(request.nextUrl.searchParams, { statuses: PROJECT_STATUSES });
  const { items, total } = await listProjects(params);
  return json({ items, total, page: params.page, pageSize: params.pageSize });
});

export const POST = handler(async (request) => {
  const user = await requireUser();
  const { data, errors } = validateProject(await readJson(request));
  if (errors) throw badRequest(errors);
  const project = await createProject(data, user.id);
  publish('project.created', { id: project.id, name: project.name, by: user.name });
  return json(project, { status: 201 });
});
