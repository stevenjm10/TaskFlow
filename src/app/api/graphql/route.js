// GraphQL endpoint (POST /api/graphql). Requires an authenticated session.
import { graphql } from 'graphql';
import { handler, json, readJson, requireUser, badRequest } from '@/lib/http';
import { schema, rootValue } from '@/lib/graphql-schema';
import { publish } from '@/lib/events';

export const POST = handler(async (request) => {
  const user = await requireUser();
  const body = await readJson(request);
  if (typeof body?.query !== 'string' || body.query.length > 5000) {
    throw badRequest({ query: 'query must be a string (max 5000 characters)' });
  }
  const result = await graphql({
    schema,
    source: body.query,
    rootValue,
    variableValues: body.variables && typeof body.variables === 'object' ? body.variables : undefined,
    contextValue: { user },
  });
  // Resolver errors are returned with their message only (no stack traces).
  const errors = result.errors?.map((e) => ({ message: e.message, path: e.path }));
  if (result.data?.createTask) {
    publish('task.created', { ...result.data.createTask, by: `${user.name} (GraphQL)` });
  }
  return json(errors ? { data: result.data ?? null, errors } : { data: result.data });
});
