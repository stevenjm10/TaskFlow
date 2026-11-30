// Server-side input validation (OWASP MON-01).
// The same rules are mirrored in the React forms, but the server never trusts the client.

export const PROJECT_STATUSES = ['planned', 'active', 'on_hold', 'completed'];
export const TASK_STATUSES = ['todo', 'in_progress', 'done'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];
export const ROLES = ['admin', 'member'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function text(value, { field, min = 0, max, required = false }, errors) {
  if (value === undefined || value === null) {
    if (required) errors[field] = `${field} is required`;
    return undefined;
  }
  if (typeof value !== 'string') {
    errors[field] = `${field} must be text`;
    return undefined;
  }
  const trimmed = value.trim();
  if (required && trimmed.length === 0) errors[field] = `${field} is required`;
  else if (trimmed.length < min) errors[field] = `${field} must have at least ${min} characters`;
  else if (max && trimmed.length > max) errors[field] = `${field} must have at most ${max} characters`;
  return trimmed;
}

function oneOf(value, options, field, errors, required = false) {
  if (value === undefined || value === null || value === '') {
    if (required) errors[field] = `${field} is required`;
    return undefined;
  }
  if (!options.includes(value)) errors[field] = `${field} must be one of: ${options.join(', ')}`;
  return value;
}

function date(value, field, errors) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !DATE_RE.test(value) || Number.isNaN(Date.parse(value))) {
    errors[field] = `${field} must be a valid date (YYYY-MM-DD)`;
    return undefined;
  }
  return value;
}

export function positiveInt(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

function optionalId(value, field, errors) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const id = positiveInt(value);
  if (!id) errors[field] = `${field} must be a valid id`;
  return id ?? undefined;
}

function clean(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function result(data, errors) {
  return Object.keys(errors).length ? { errors } : { data: clean(data) };
}

function ensureObject(input) {
  return input && typeof input === 'object' && !Array.isArray(input) ? input : {};
}

export function validateLogin(input) {
  const body = ensureObject(input);
  const errors = {};
  const email = text(body.email, { field: 'email', required: true, max: 120 }, errors);
  if (email && !EMAIL_RE.test(email)) errors.email = 'email is not valid';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) errors.password = 'password is required';
  else if (password.length > 128) errors.password = 'password is too long';
  return result({ email: email?.toLowerCase(), password }, errors);
}

export function validateProject(input, { partial = false } = {}) {
  const body = ensureObject(input);
  const errors = {};
  const data = {
    name: text(body.name, { field: 'name', required: !partial, min: 3, max: 100 }, errors),
    description: text(body.description, { field: 'description', max: 1000 }, errors),
    status: oneOf(body.status, PROJECT_STATUSES, 'status', errors),
    due_date: date(body.due_date, 'due_date', errors),
  };
  return result(data, errors);
}

export function validateTask(input, { partial = false } = {}) {
  const body = ensureObject(input);
  const errors = {};
  const data = {
    title: text(body.title, { field: 'title', required: !partial, min: 3, max: 120 }, errors),
    description: text(body.description, { field: 'description', max: 2000 }, errors),
    status: oneOf(body.status, TASK_STATUSES, 'status', errors),
    priority: oneOf(body.priority, TASK_PRIORITIES, 'priority', errors),
    assignee_id: optionalId(body.assignee_id, 'assignee_id', errors),
    due_date: date(body.due_date, 'due_date', errors),
  };
  if (!partial) {
    const projectId = positiveInt(body.project_id);
    if (!projectId) errors.project_id = 'project_id is required';
    data.project_id = projectId ?? undefined;
  }
  return result(data, errors);
}

export function validateUser(input, { partial = false } = {}) {
  const body = ensureObject(input);
  const errors = {};
  const name = text(body.name, { field: 'name', required: !partial, min: 3, max: 80 }, errors);
  const email = text(body.email, { field: 'email', required: !partial, max: 120 }, errors);
  if (email && !EMAIL_RE.test(email)) errors.email = 'email is not valid';
  const role = oneOf(body.role, ROLES, 'role', errors, !partial);
  let password;
  if (body.password !== undefined && body.password !== '') {
    password = body.password;
    if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
      errors.password = 'password must have between 10 and 128 characters';
    } else if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      errors.password = 'password must include upper case, lower case and a number';
    }
  } else if (!partial) {
    errors.password = 'password is required';
  }
  return result({ name, email: email?.toLowerCase(), role, password }, errors);
}

// Search, filter and pagination parameters coming from the query string.
export function parseListQuery(searchParams, { statuses = [], priorities = [] } = {}) {
  const q = (searchParams.get('q') || '').trim().slice(0, 100);
  const status = statuses.includes(searchParams.get('status')) ? searchParams.get('status') : null;
  const priority = priorities.includes(searchParams.get('priority')) ? searchParams.get('priority') : null;
  const page = Math.max(1, positiveInt(searchParams.get('page')) || 1);
  const pageSize = Math.min(50, Math.max(1, positiveInt(searchParams.get('pageSize')) || 10));
  return { q, status, priority, page, pageSize, offset: (page - 1) * pageSize };
}
