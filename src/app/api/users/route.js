import { handler, json, readJson, requireUser, badRequest } from '@/lib/http';
import { parseListQuery, validateUser } from '@/lib/validation';
import { listUsers, createUser } from '@/lib/data';
import { hashPassword } from '@/lib/password';

// Admins get the full list; members only get id and name (needed to assign tasks).
export const GET = handler(async (request) => {
  const user = await requireUser();
  const params = parseListQuery(request.nextUrl.searchParams);
  const { items, total } = await listUsers(params);
  const visible = user.role === 'admin' ? items : items.map(({ id, name }) => ({ id, name }));
  return json({ items: visible, total, page: params.page, pageSize: params.pageSize });
});

export const POST = handler(async (request) => {
  await requireUser(['admin']);
  const { data, errors } = validateUser(await readJson(request));
  if (errors) throw badRequest(errors);
  const created = await createUser({
    name: data.name,
    email: data.email,
    role: data.role,
    password_hash: await hashPassword(data.password),
  });
  return json(created, { status: 201 });
});
