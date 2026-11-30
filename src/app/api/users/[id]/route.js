import { handler, json, readJson, requireUser, badRequest, notFound, ApiError } from '@/lib/http';
import { positiveInt, validateUser } from '@/lib/validation';
import { updateUser, deleteUser, userExists, userOwnsProjects } from '@/lib/data';
import { hashPassword } from '@/lib/password';

async function idFrom(context) {
  const id = positiveInt((await context.params).id);
  if (!id || !(await userExists(id))) throw notFound('User');
  return id;
}

export const PUT = handler(async (request, context) => {
  const admin = await requireUser(['admin']);
  const id = await idFrom(context);
  const { data, errors } = validateUser(await readJson(request), { partial: true });
  if (errors) throw badRequest(errors);
  if (id === admin.id && data.role && data.role !== 'admin') {
    throw new ApiError(409, 'CONFLICT', 'You cannot remove your own administrator role');
  }
  const { password, ...rest } = data;
  if (password) rest.password_hash = await hashPassword(password);
  return json(await updateUser(id, rest));
});

export const DELETE = handler(async (request, context) => {
  const admin = await requireUser(['admin']);
  const id = await idFrom(context);
  if (id === admin.id) throw new ApiError(409, 'CONFLICT', 'You cannot delete your own account');
  if (await userOwnsProjects(id)) {
    throw new ApiError(409, 'CONFLICT', 'The user owns projects; reassign or delete them first');
  }
  await deleteUser(id);
  return json({ ok: true });
});
