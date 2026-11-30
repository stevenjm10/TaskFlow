// Creates the schema and inserts initial data. Usage: npm run db:init
import { readFile } from 'node:fs/promises';
import { getPool, query } from '../src/lib/db.js';
import { hashPassword } from '../src/lib/password.js';

const required = ['SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD', 'SEED_MEMBER_EMAIL', 'SEED_MEMBER_PASSWORD'];
for (const name of required) {
  if (!process.env[name]) {
    console.error(`Missing environment variable ${name} (see .env.example)`);
    process.exit(1);
  }
}

const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await query(schema);
console.log('Schema applied');

const { rows } = await query('SELECT count(*)::int AS n FROM users');
if (rows[0].n > 0) {
  console.log('Users already exist, seed skipped');
  await getPool().end();
  process.exit(0);
}

async function addUser(name, email, password, role) {
  const hash = await hashPassword(password);
  const r = await query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
    [name, email.toLowerCase(), hash, role],
  );
  return r.rows[0].id;
}

const admin = await addUser('Admin User', process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD, 'admin');
const member = await addUser('Member User', process.env.SEED_MEMBER_EMAIL, process.env.SEED_MEMBER_PASSWORD, 'member');

const projects = [
  ['University website redesign', 'New responsive website for the faculty.', 'active', admin, '2027-01-30'],
  ['Library inventory system', 'Track books, loans and returns.', 'planned', member, '2027-03-15'],
  ['Network monitoring dashboard', 'Dashboard for campus switches and links.', 'on_hold', admin, null],
  ['Student onboarding portal', 'Guides and forms for new students.', 'completed', member, '2026-10-01'],
];

const tasksByProject = [
  [
    ['Define site map', 'done', 'high'],
    ['Build home page', 'in_progress', 'high'],
    ['Accessibility review', 'todo', 'medium'],
    ['Deploy staging server', 'todo', 'low'],
  ],
  [
    ['Gather requirements with librarians', 'todo', 'high'],
    ['Design the data model', 'todo', 'medium'],
  ],
  [['Inventory of switches', 'done', 'medium'], ['Choose metrics', 'todo', 'low']],
  [['Write onboarding guide', 'done', 'medium'], ['Publish forms', 'done', 'low']],
];

for (const [i, p] of projects.entries()) {
  const r = await query(
    'INSERT INTO projects (name, description, status, owner_id, due_date) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    p,
  );
  for (const [title, status, priority] of tasksByProject[i]) {
    await query(
      'INSERT INTO tasks (project_id, title, status, priority, assignee_id) VALUES ($1, $2, $3, $4, $5)',
      [r.rows[0].id, title, status, priority, i % 2 === 0 ? member : admin],
    );
  }
}

console.log('Seed data inserted (2 users, 4 projects, 10 tasks)');
await getPool().end();
