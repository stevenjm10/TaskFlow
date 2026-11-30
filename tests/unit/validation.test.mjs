import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateLogin, validateProject, validateTask, validateUser, parseListQuery } from '../../src/lib/validation.js';

test('login requires a valid e-mail and a password', () => {
  assert.deepEqual(Object.keys(validateLogin({}).errors).sort(), ['email', 'password']);
  assert.equal(validateLogin({ email: 'bad', password: 'x' }).errors.email, 'email is not valid');
  assert.equal(validateLogin({ email: 'A@B.com', password: 'secret' }).data.email, 'a@b.com');
});

test('project name length and status whitelist are enforced', () => {
  assert.ok(validateProject({ name: 'ab' }).errors.name);
  assert.ok(validateProject({ name: 'Valid name', status: 'deleted' }).errors.status);
  assert.ok(validateProject({ name: 'Valid name', due_date: '2026-13-45' }).errors.due_date);
  assert.deepEqual(validateProject({ name: '  Website  ', status: 'active' }).data, { name: 'Website', status: 'active' });
});

test('partial project updates only validate the sent fields', () => {
  assert.deepEqual(validateProject({ status: 'completed' }, { partial: true }).data, { status: 'completed' });
});

test('task requires a project and rejects unknown priorities', () => {
  const { errors } = validateTask({ title: 'Do it', priority: 'urgent' });
  assert.ok(errors.project_id);
  assert.ok(errors.priority);
  assert.equal(validateTask({ title: 'Do it', project_id: '3' }).data.project_id, 3);
});

test('non-object bodies and wrong types are rejected', () => {
  assert.ok(validateTask(null).errors.title);
  assert.ok(validateProject({ name: ['array'] }).errors.name);
});

test('user password policy', () => {
  assert.ok(validateUser({ name: 'Ana Perez', email: 'ana@x.com', role: 'member', password: 'short' }).errors.password);
  assert.ok(validateUser({ name: 'Ana Perez', email: 'ana@x.com', role: 'member', password: 'alllowercase123' }).errors.password);
  assert.ok(validateUser({ name: 'Ana Perez', email: 'ana@x.com', role: 'root', password: 'GoodPass123' }).errors.role);
  assert.equal(validateUser({ name: 'Ana Perez', email: 'ana@x.com', role: 'member', password: 'GoodPass123' }).errors, undefined);
});

test('list query is bounded (page >= 1, pageSize <= 50, q <= 100 chars)', () => {
  const p = parseListQuery(new URLSearchParams({ page: '-4', pageSize: '1000', q: 'x'.repeat(300), status: 'hack' }), { statuses: ['active'] });
  assert.equal(p.page, 1);
  assert.equal(p.pageSize, 50);
  assert.equal(p.q.length, 100);
  assert.equal(p.status, null);
});
