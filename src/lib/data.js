// Data access layer. All SQL lives here and always uses parameterized queries.
import { query } from './db.js';

// ---------- Projects ----------
export async function listProjects({ q, status, offset, pageSize }) {
  const params = [];
  const where = [];
  if (q) {
    params.push(`%${q}%`);
    where.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
  }
  if (status) {
    params.push(status);
    where.push(`p.status = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = await query(`SELECT count(*)::int AS n FROM projects p ${whereSql}`, params);
  params.push(pageSize, offset);
  const { rows } = await query(
    `SELECT p.id, p.name, p.description, p.status, p.due_date, p.owner_id, u.name AS owner_name,
            count(t.id)::int AS task_count,
            count(t.id) FILTER (WHERE t.status = 'done')::int AS done_count
       FROM projects p
       JOIN users u ON u.id = p.owner_id
       LEFT JOIN tasks t ON t.project_id = p.id
       ${whereSql}
      GROUP BY p.id, u.name
      ORDER BY p.updated_at DESC, p.id DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { items: rows, total: total.rows[0].n };
}

export async function getProject(id) {
  const { rows } = await query(
    `SELECT p.*, u.name AS owner_name FROM projects p JOIN users u ON u.id = p.owner_id WHERE p.id = $1`,
    [id],
  );
  return rows[0] || null;
}

export async function createProject(data, ownerId) {
  const { rows } = await query(
    `INSERT INTO projects (name, description, status, due_date, owner_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [data.name, data.description ?? '', data.status ?? 'planned', data.due_date ?? null, ownerId],
  );
  return rows[0];
}

const PROJECT_FIELDS = ['name', 'description', 'status', 'due_date'];
const TASK_FIELDS = ['title', 'description', 'status', 'priority', 'assignee_id', 'due_date'];
const USER_FIELDS = ['name', 'email', 'role', 'password_hash'];

// Builds "SET col = $n" only from a whitelist of column names.
function buildUpdate(table, allowed, id, data) {
  const sets = [];
  const params = [];
  for (const field of allowed) {
    if (data[field] !== undefined) {
      params.push(data[field]);
      sets.push(`${field} = $${params.length}`);
    }
  }
  if (!sets.length) return null;
  if (table !== 'users') sets.push('updated_at = now()');
  params.push(id);
  return { sql: `UPDATE ${table} SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING *`, params };
}

export async function updateProject(id, data) {
  const update = buildUpdate('projects', PROJECT_FIELDS, id, data);
  if (!update) return getProject(id);
  const { rows } = await query(update.sql, update.params);
  return rows[0] || null;
}

export async function deleteProject(id) {
  const { rowCount } = await query('DELETE FROM projects WHERE id = $1', [id]);
  return rowCount > 0;
}

// ---------- Tasks ----------
export async function listTasks({ q, status, priority, projectId, assigneeId, offset, pageSize }) {
  const params = [];
  const where = [];
  if (projectId) {
    params.push(projectId);
    where.push(`t.project_id = $${params.length}`);
  }
  if (assigneeId) {
    params.push(assigneeId);
    where.push(`t.assignee_id = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    where.push(`(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
  }
  if (status) {
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }
  if (priority) {
    params.push(priority);
    where.push(`t.priority = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = await query(`SELECT count(*)::int AS n FROM tasks t ${whereSql}`, params);
  params.push(pageSize, offset);
  const { rows } = await query(
    `SELECT t.*, p.name AS project_name, u.name AS assignee_name
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assignee_id
       ${whereSql}
      ORDER BY CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, t.id DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { items: rows, total: total.rows[0].n };
}

export async function getTask(id) {
  const { rows } = await query(
    `SELECT t.*, p.name AS project_name, p.owner_id AS project_owner_id, u.name AS assignee_name
       FROM tasks t JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assignee_id WHERE t.id = $1`,
    [id],
  );
  return rows[0] || null;
}

export async function createTask(data) {
  const { rows } = await query(
    `INSERT INTO tasks (project_id, title, description, status, priority, assignee_id, due_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [
      data.project_id,
      data.title,
      data.description ?? '',
      data.status ?? 'todo',
      data.priority ?? 'medium',
      data.assignee_id ?? null,
      data.due_date ?? null,
    ],
  );
  return rows[0];
}

export async function updateTask(id, data) {
  const update = buildUpdate('tasks', TASK_FIELDS, id, data);
  if (!update) return getTask(id);
  const { rows } = await query(update.sql, update.params);
  return rows[0] || null;
}

export async function deleteTask(id) {
  const { rowCount } = await query('DELETE FROM tasks WHERE id = $1', [id]);
  return rowCount > 0;
}

// ---------- Users ----------
export async function listUsers({ q = '', offset = 0, pageSize = 50 } = {}) {
  const params = [`%${q}%`];
  const total = await query(
    'SELECT count(*)::int AS n FROM users WHERE name ILIKE $1 OR email ILIKE $1',
    params,
  );
  const { rows } = await query(
    `SELECT id, name, email, role, created_at FROM users
      WHERE name ILIKE $1 OR email ILIKE $1 ORDER BY id LIMIT $2 OFFSET $3`,
    [...params, pageSize, offset],
  );
  return { items: rows, total: total.rows[0].n };
}

export async function findUserByEmail(email) {
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

export async function userExists(id) {
  const { rows } = await query('SELECT 1 FROM users WHERE id = $1', [id]);
  return rows.length > 0;
}

export async function createUser({ name, email, role, password_hash }) {
  const { rows } = await query(
    `INSERT INTO users (name, email, role, password_hash) VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email, role, password_hash],
  );
  return rows[0];
}

export async function updateUser(id, data) {
  const update = buildUpdate('users', USER_FIELDS, id, data);
  if (!update) return null;
  const { rows } = await query(update.sql.replace('RETURNING *', 'RETURNING id, name, email, role, created_at'), update.params);
  return rows[0] || null;
}

export async function deleteUser(id) {
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id]);
  return rowCount > 0;
}

export async function userOwnsProjects(id) {
  const { rows } = await query('SELECT count(*)::int AS n FROM projects WHERE owner_id = $1', [id]);
  return rows[0].n > 0;
}

// ---------- Statistics (dashboard, reports, GraphQL, gRPC, SOAP) ----------
export async function getDashboardStats(userId) {
  const { rows } = await query(
    `SELECT
       (SELECT count(*)::int FROM projects) AS total_projects,
       (SELECT count(*)::int FROM projects WHERE status = 'active') AS active_projects,
       (SELECT count(*)::int FROM tasks) AS total_tasks,
       (SELECT count(*)::int FROM tasks WHERE status = 'todo') AS todo_tasks,
       (SELECT count(*)::int FROM tasks WHERE status = 'in_progress') AS in_progress_tasks,
       (SELECT count(*)::int FROM tasks WHERE status = 'done') AS done_tasks,
       (SELECT count(*)::int FROM tasks WHERE status <> 'done' AND due_date < CURRENT_DATE) AS overdue_tasks,
       (SELECT count(*)::int FROM tasks WHERE status <> 'done' AND assignee_id = $1) AS my_open_tasks`,
    [userId],
  );
  return rows[0];
}

export async function getProjectsSummary() {
  const { rows } = await query(
    `SELECT p.id, p.name, p.status,
            count(t.id)::int AS total_tasks,
            count(t.id) FILTER (WHERE t.status = 'done')::int AS done_tasks
       FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
      GROUP BY p.id ORDER BY p.id`,
  );
  return rows.map((r) => ({
    ...r,
    progress: r.total_tasks ? Math.round((r.done_tasks / r.total_tasks) * 100) : 0,
  }));
}

export async function getProjectStatus(id) {
  const { rows } = await query(
    `SELECT p.id, p.name, p.status,
            count(t.id)::int AS total_tasks,
            count(t.id) FILTER (WHERE t.status = 'done')::int AS done_tasks
       FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
      WHERE p.id = $1 GROUP BY p.id`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  return { ...r, progress: r.total_tasks ? Math.round((r.done_tasks / r.total_tasks) * 100) : 0 };
}
