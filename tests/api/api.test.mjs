// Integration tests against a running instance (npm start) with a seeded database.
// Run: npm run test:api
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import WebSocket from 'ws';
import { sign } from '../../src/lib/webhook.js';

const BASE = process.env.APP_ORIGIN || 'http://localhost:3000';
const ORIGIN = { Origin: BASE };
const created = { projects: [], users: [] };
let admin;
let member;

async function login(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...ORIGIN },
    body: JSON.stringify({ email, password }),
  });
  const cookie = res.headers.get('set-cookie');
  return { res, cookie, token: cookie?.split(';')[0] };
}

function call(session, path, { method = 'GET', body, headers = {} } = {}) {
  return fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(method !== 'GET' ? ORIGIN : {}),
      ...(session ? { Cookie: session.token } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}

before(async () => {
  admin = await login(process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD);
  member = await login(process.env.SEED_MEMBER_EMAIL, process.env.SEED_MEMBER_PASSWORD);
  assert.equal(admin.res.status, 200, 'admin login (is the server running and seeded?)');
  assert.equal(member.res.status, 200, 'member login');
});

after(async () => {
  for (const id of created.projects) await call(admin, `/api/projects/${id}`, { method: 'DELETE' });
  for (const id of created.users) await call(admin, `/api/users/${id}`, { method: 'DELETE' });
});

// ---------- Authentication (RF-01, MON-02) ----------
test('session cookie is HttpOnly, SameSite=Lax and has an expiry', () => {
  assert.match(admin.cookie, /HttpOnly/i);
  assert.match(admin.cookie, /SameSite=lax/i);
  assert.match(admin.cookie, /Expires=/i);
});

test('wrong password and unknown e-mail return the same generic 401', async () => {
  const a = await login(process.env.SEED_ADMIN_EMAIL, 'WrongPassword1');
  const b = await login('nobody@taskflow.local', 'WrongPassword1');
  assert.equal(a.res.status, 401);
  assert.equal(b.res.status, 401);
  assert.deepEqual(await a.res.json(), await b.res.json());
});

test('protected endpoints reject anonymous requests', async () => {
  for (const path of ['/api/projects', '/api/tasks', '/api/users', '/api/dashboard', '/api/auth/me']) {
    assert.equal((await call(null, path)).status, 401, path);
  }
});

test('logout destroys the session on the server', async () => {
  const s = await login(process.env.SEED_MEMBER_EMAIL, process.env.SEED_MEMBER_PASSWORD);
  assert.equal((await call(s, '/api/auth/me')).status, 200);
  assert.equal((await call(s, '/api/auth/logout', { method: 'POST' })).status, 200);
  assert.equal((await call(s, '/api/auth/me')).status, 401);
});

// ---------- CRUD of three related entities (RF-03, RF-09) ----------
test('project -> task -> user CRUD cycle with persistence', async () => {
  let res = await call(admin, '/api/projects', { method: 'POST', body: { name: 'API test project', status: 'active' } });
  assert.equal(res.status, 201);
  const project = await res.json();
  created.projects.push(project.id);

  res = await call(admin, '/api/users', {
    method: 'POST',
    body: { name: 'Test Person', email: `test-${Date.now()}@taskflow.local`, role: 'member', password: 'TestPass1234' },
  });
  assert.equal(res.status, 201);
  const user = await res.json();
  created.users.push(user.id);
  assert.equal(user.password_hash, undefined, 'password hash is never returned');

  res = await call(admin, '/api/tasks', {
    method: 'POST',
    body: { project_id: project.id, title: 'API test task', priority: 'high', assignee_id: user.id },
  });
  assert.equal(res.status, 201);
  const task = await res.json();

  res = await call(admin, `/api/tasks/${task.id}`, { method: 'PUT', body: { status: 'done' } });
  assert.equal((await res.json()).status, 'done');
  res = await call(admin, `/api/tasks?projectId=${project.id}`);
  assert.equal((await res.json()).total, 1);

  assert.equal((await call(admin, `/api/tasks/${task.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await call(admin, `/api/tasks/${task.id}`)).status, 404);
  res = await call(admin, `/api/users/${user.id}`, { method: 'PUT', body: { role: 'admin' } });
  assert.equal((await res.json()).role, 'admin');
});

// ---------- Search, filters and pagination (RF-05) ----------
test('search, filter and pagination', async () => {
  const res = await call(admin, '/api/projects?status=completed&page=1&pageSize=1');
  const body = await res.json();
  assert.equal(body.pageSize, 1);
  assert.ok(body.items.length <= 1);
  assert.ok(body.items.every((p) => p.status === 'completed'));
  const search = await (await call(admin, '/api/projects?q=library')).json();
  assert.ok(search.items.every((p) => /library/i.test(p.name + p.description)));
});

// ---------- Authorization (RF-02, MON-03) ----------
test('member cannot delete projects nor manage users', async () => {
  const res = await call(admin, '/api/projects', { method: 'POST', body: { name: 'Owned by admin' } });
  const project = await res.json();
  created.projects.push(project.id);
  assert.equal((await call(member, `/api/projects/${project.id}`, { method: 'DELETE' })).status, 403);
  assert.equal((await call(member, `/api/projects/${project.id}`, { method: 'PUT', body: { name: 'Hijacked' } })).status, 403);
  assert.equal(
    (await call(member, '/api/users', { method: 'POST', body: { name: 'X Y Z', email: 'x@y.com', role: 'admin', password: 'Aa1234567890' } })).status,
    403,
  );
  assert.equal((await call(member, '/api/users/1', { method: 'DELETE' })).status, 403);
});

test('members only see id and name of other users (data minimization)', async () => {
  const { items } = await (await call(member, '/api/users')).json();
  assert.ok(items.length > 0);
  assert.deepEqual(Object.keys(items[0]).sort(), ['id', 'name']);
});

// ---------- Server-side validation and errors (RF-04, RF-10, MON-01, MON-06) ----------
test('invalid input is rejected by the server with field details', async () => {
  const res = await call(admin, '/api/projects', { method: 'POST', body: { name: '', status: 'nope' } });
  assert.equal(res.status, 400);
  const { error } = await res.json();
  assert.equal(error.code, 'VALIDATION_ERROR');
  assert.ok(error.details.name && error.details.status);
});

test('a duplicated e-mail returns 409 with the error on the email field', async () => {
  const email = process.env.SEED_MEMBER_EMAIL;
  const res = await call(admin, '/api/users', {
    method: 'POST',
    body: { name: 'Duplicated Person', email, role: 'member', password: 'TestPass1234' },
  });
  assert.equal(res.status, 409);
  const text = await res.text();
  const { error } = JSON.parse(text);
  assert.equal(error.code, 'CONFLICT');
  assert.ok(error.details?.email, 'details.email lets the form show the error on the field');
  assert.ok(!text.includes(email), 'the duplicated value is not sent back');
});

test('malformed JSON and unknown ids return controlled errors without stack traces', async () => {
  const res = await call(admin, '/api/projects', { method: 'POST', body: '{"name": ' });
  const text = await res.text();
  assert.equal(res.status, 400);
  assert.doesNotMatch(text, /at |stack|node_modules|SELECT/i);
  assert.equal((await call(admin, '/api/projects/999999')).status, 404);
  assert.equal((await call(admin, '/api/projects/abc')).status, 404);
});

// ---------- Injection (MON-04) ----------
test('SQL injection payloads are treated as plain data', async () => {
  const payload = encodeURIComponent("' OR 1=1; DROP TABLE projects; --");
  const res = await call(admin, `/api/projects?q=${payload}`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).total, 0);
  assert.equal((await call(admin, `/api/projects/1%20OR%201=1`)).status, 404);
  assert.equal((await call(admin, '/api/projects')).status, 200, 'table still exists');
});

// ---------- CSRF / CORS / headers (MON-07) ----------
test('state-changing requests from another origin are rejected (CSRF)', async () => {
  const evil = await call(admin, '/api/projects', { method: 'POST', body: { name: 'CSRF attempt' }, headers: { Origin: 'http://evil.example' } });
  assert.equal(evil.status, 403);
  assert.equal((await evil.json()).error.code, 'CSRF_REJECTED');
});

test('CORS only allows the Jamstack origin on the public API', async () => {
  const ok = await fetch(`${BASE}/api/public/stats`, { headers: { Origin: process.env.JAMSTACK_ORIGIN } });
  assert.equal(ok.headers.get('access-control-allow-origin'), process.env.JAMSTACK_ORIGIN);
  const bad = await fetch(`${BASE}/api/public/stats`, { headers: { Origin: 'http://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
  assert.equal((await fetch(`${BASE}/api/projects`, { headers: { Origin: process.env.JAMSTACK_ORIGIN } })).headers.get('access-control-allow-origin'), null);
});

test('security headers are sent', async () => {
  const res = await fetch(`${BASE}/login`);
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-powered-by'), null);
});

// ---------- Webhook ----------
test('webhook: rejects bad signatures, closes referenced task, ignores replays', async () => {
  const p = await (await call(admin, '/api/projects', { method: 'POST', body: { name: 'Webhook project' } })).json();
  created.projects.push(p.id);
  const task = await (await call(admin, '/api/tasks', { method: 'POST', body: { project_id: p.id, title: 'Close me by commit' } })).json();
  const body = JSON.stringify({ commits: [{ message: `Implement feature, closes #${task.id}` }] });
  const delivery = randomUUID();
  const send = (signature) =>
    fetch(`${BASE}/api/webhooks/git`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Webhook-Event': 'push', 'X-Webhook-Delivery': delivery, 'X-Webhook-Signature-256': signature },
      body,
    });

  assert.equal((await send('sha256=deadbeef')).status, 401);
  const ok = await send(sign(body, process.env.WEBHOOK_SECRET));
  assert.deepEqual((await ok.json()).closed, [task.id]);
  assert.equal((await (await call(admin, `/api/tasks/${task.id}`)).json()).status, 'done');
  assert.equal((await (await send(sign(body, process.env.WEBHOOK_SECRET))).json()).duplicate, true);
});

// ---------- GraphQL ----------
test('GraphQL query and mutation (authenticated)', async () => {
  assert.equal((await call(null, '/api/graphql', { method: 'POST', body: { query: '{ projects { name } }' } })).status, 401);
  const q = await (await call(admin, '/api/graphql', { method: 'POST', body: { query: '{ projects(status: "completed") { name progress } }' } })).json();
  assert.ok(Array.isArray(q.data.projects));
  const p = await (await call(admin, '/api/projects', { method: 'POST', body: { name: 'GraphQL project' } })).json();
  created.projects.push(p.id);
  const m = await (
    await call(admin, '/api/graphql', {
      method: 'POST',
      body: { query: 'mutation($p: ID!) { createTask(projectId: $p, title: "From GraphQL") { id title status } }', variables: { p: String(p.id) } },
    })
  ).json();
  assert.equal(m.data.createTask.title, 'From GraphQL');
  const bad = await (await call(admin, '/api/graphql', { method: 'POST', body: { query: 'mutation { createTask(projectId: 1, title: "x") { id } }' } })).json();
  assert.ok(bad.errors[0].message.includes('title'));
});

// ---------- SOAP ----------
test('SOAP: WSDL, API key and GetProjectStatus', async () => {
  const wsdl = await (await fetch(`${BASE}/api/soap/project-status?wsdl`)).text();
  assert.match(wsdl, /<operation name="GetProjectStatus">/);
  const envelope = '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><GetProjectStatusRequest><projectId>1</projectId></GetProjectStatusRequest></soap:Body></soap:Envelope>';
  const noKey = await fetch(`${BASE}/api/soap/project-status`, { method: 'POST', body: envelope });
  assert.equal(noKey.status, 401);
  const ok = await fetch(`${BASE}/api/soap/project-status`, { method: 'POST', headers: { 'X-API-Key': process.env.SOAP_API_KEY }, body: envelope });
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /<tns:progress>\d+<\/tns:progress>/);
});

// ---------- WebSocket (RF-07) ----------
test('WebSocket rejects anonymous clients and notifies authenticated ones', async () => {
  const wsUrl = BASE.replace('http', 'ws') + '/ws';
  const rejected = await new Promise((resolve) => {
    const ws = new WebSocket(wsUrl, { headers: { Origin: BASE } });
    ws.on('unexpected-response', (_req, res) => resolve(res.statusCode));
    ws.on('open', () => resolve('open'));
  });
  assert.equal(rejected, 401);

  const ws = new WebSocket(wsUrl, { headers: { Origin: BASE, Cookie: admin.token } });
  const event = new Promise((resolve) => {
    ws.on('message', (m) => {
      const e = JSON.parse(m.toString());
      if (e.type === 'project.created') resolve(e);
    });
  });
  await new Promise((r) => ws.on('open', r));
  const p = await (await call(admin, '/api/projects', { method: 'POST', body: { name: 'Realtime project' } })).json();
  created.projects.push(p.id);
  assert.equal((await event).payload.name, 'Realtime project');
  ws.close();
});

test('WebSocket accepts a short-lived token from /api/realtime/token', async () => {
  const res = await call(admin, '/api/realtime/token');
  assert.equal(res.status, 200);
  const { token } = await res.json();
  const wsUrl = BASE.replace('http', 'ws') + '/ws';
  const opened = await new Promise((resolve) => {
    const ws = new WebSocket(`${wsUrl}?token=${encodeURIComponent(token)}`, { headers: { Origin: BASE } });
    ws.on('open', () => { ws.close(); resolve(true); });
    ws.on('unexpected-response', () => resolve(false));
  });
  assert.equal(opened, true);
  const forged = await new Promise((resolve) => {
    const ws = new WebSocket(`${wsUrl}?token=1.9999999999.forged`, { headers: { Origin: BASE } });
    ws.on('unexpected-response', (_req, r) => resolve(r.statusCode));
    ws.on('open', () => { ws.close(); resolve('open'); });
  });
  assert.equal(forged, 401);
});
